import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';
import {ARCADE_LEVEL} from '../levels/arcadeLevel.js';
import {ENEMY_MOTION} from '../config/enemyMotion.js';
import {shatterEnemy} from './EnemyDamageVisual.js';

// Presentation follows the existing AI phases; physics and attack timing remain unchanged.
export function syncEnemyArt(enemy,flip){
  const art=enemy.presentation;if(!art)return;
  const moving=Math.abs(enemy.body?.velocity.x??0)>20,now=enemy.scene.time.now;
  if(enemy.motionType===undefined){const stage=enemy.scene.sys.settings.key;enemy.motionType=stage==='CampaignForestScene'?`forest_${enemy.kind}`:stage==='CoreScene'?enemy.coreType:stage==='SawmillScene'?enemy.millType:null;}
  const motion=ENEMY_MOTION[enemy.motionType];
  if(!motion||!enemy.scene.textures.exists(motion.key)){
    const bob=moving&&enemy.kind!=='drone'?Math.sin(now/95+enemy.x/90)*2:0,angle=enemy.phase==='windup'?-3:enemy.phase==='strike'?4:0;
    art.setPosition(enemy.x,enemy.y-5+bob).setAlpha(enemy.alpha).setFlipX(flip).setAngle(flip?-angle:angle).setTint(enemy.tintTopLeft);return;
  }
  if(art.texture.key!==motion.key)art.setTexture(motion.key,0).setScale(motion.scale).setOrigin(.5,motion.foot/724);
  let frame=0;
  if(now<(enemy.visualHurtUntil||0))frame=[2,1,0][Math.min(2,Math.floor((now-enemy.visualHurtAt)/80))];
  else if(enemy.phase==='windup')frame=enemy.until-now>250?1:2;
  else if(enemy.phase==='strike')frame=enemy.until-now>150?3:2;
  else if(motion.jumper&&!enemy.body.blocked.down)frame=2;
  else if(motion.air||moving){const step=Math.floor(now/140)%4;frame=motion.jumper?(step===2?3:step):step;}
  art.setPosition(enemy.x,motion.air?enemy.y-5:enemy.body.bottom).setAlpha(enemy.alpha).setFlipX(flip).setAngle(0).setTint(enemy.tintTopLeft).setFrame(frame);
}

export class ArcadeEnemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene,type,x,y){
    super(scene,x,y,type==='drone'?'drone':'robot');scene.add.existing(this);scene.physics.add.existing(this);
    this.kind=type;this.hp=type==='armored'?110:type==='drone'?36:45;this.dead=false;this.phase='alert';this.until=scene.time.now+450;this.nextJump=0;this.flashUntil=0;this.staggerUntil=0;
    this.body.setAllowGravity(type!=='drone');this.setCollideWorldBounds(true);this.setDepth(3);this.setTint(({chaser:0xf29c53,jumper:0xc4e486,drone:0x9beeff,shooter:0xe0a6db,armored:0x9aa9ba})[type]);
    this.play(type==='drone'?'drone-fly':'robot-walk');if(type!=='drone')scene.physics.add.collider(this,scene.ground);
    if(scene.sys.settings.key==='CampaignForestScene'&&scene.textures.exists('forest-machines-v1')){
      this.setVisible(false);this.presentation=scene.add.image(x,y,'forest-machines-v1',({chaser:0,jumper:1,drone:2,shooter:3,armored:4})[type]).setDisplaySize(96,96).setDepth(3);
      this.once('destroy',()=>this.presentation?.destroy());
    }
  }
  syncPresentation(){syncEnemyArt(this,this.kind==='shooter'?!this.flipX:this.flipX);}
  takeDamage(damage){
    if(this.dead)return;
    // Armored units expose their core during attack recovery.
    this.hp-=this.kind==='armored'&&this.phase!=='recover'?damage*.3:damage;
    const now=this.scene.time.now;this.flashUntil=now+100;this.staggerUntil=now+90;this.visualHurtAt=now;this.visualHurtUntil=now+240;
    if(this.kind!=='armored')this.setVelocityX(Math.sign(this.x-this.scene.player.x||1)*95);
    this.scene.combatEffects.sparks(this.x,this.y);
    soundEvent(this.scene,'impact',{volume:.6,interval:100});
    if(this.hp<=0){soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;if(this.motionType===undefined)this.syncPresentation();shatterEnemy(this,ENEMY_MOTION[this.motionType]);this.scene.combatEffects.destruction(this.x,this.y);this.scene.effects.emitParticleAt(this.x,this.y,10);if(this.kind==='armored')this.scene.combatEffects.impact(this.x,this.y,true);this.destroy();}
  }
  updateEnemy(now){
    if(this.dead)return;const p=this.scene.player,dx=p.x-this.x,dy=p.y-this.y,dir=Math.sign(dx)||1;
    this.setFlipX(dir<0);this.setAlpha(now<this.flashUntil ? 0.55 : 1);
    if(now<this.staggerUntil)return;
    if(this.phase==='alert'){this.setVelocityX(0);if(now>=this.until)this.phase='chase';return;}
    if(this.phase==='windup'){
      this.setVelocityX(0);this.setTint(0xffd05f);
      if(now>=this.until){
        if(this.kind==='drone'||this.kind==='shooter')this.scene.plasma.enemyShot(this.x,this.y,dx,dy,230);
        else {this.setVelocityX(dir*(this.kind==='armored'?180:210));this.phase='strike';this.until=now+300;return;}
        this.phase='recover';this.until=now+800;this.setTint(0xffffff);
      }return;
    }
    if(this.phase==='strike'){if(now>=this.until){this.phase='recover';this.until=now+(this.kind==='armored'?1100:700);this.setVelocityX(0);this.setTint(this.kind==='armored'?0x79efa7:0xffffff);}return;}
    if(this.phase==='recover'){if(now>=this.until){this.phase='chase';this.until=now+700;this.clearTint();}return;}
    if(this.kind==='drone'){
      this.body.setAllowGravity(false);this.setVelocity(Phaser.Math.Clamp(dx*.35,-85,85),Phaser.Math.Clamp((p.y-140)-this.y,-70,70));
    }else if(this.kind==='shooter')this.setVelocityX(Math.abs(dx)<230?-dir*55:Math.abs(dx)>360?dir*65:0);
    else this.setVelocityX(dir*(this.kind==='chaser'?120:this.kind==='jumper'?100:65));
    const blocked=this.body.blocked.left||this.body.blocked.right;
    if(this.kind!=='drone'&&this.body.blocked.down&&now>this.nextJump&&(blocked||(this.kind==='jumper'&&Math.abs(dx)<460))){this.setVelocityY(-420);this.nextJump=now+2100;}
    const ranged=this.kind==='drone'||this.kind==='shooter',reach=ranged||this.kind==='armored'?500:85;
    if(Math.abs(dx)<reach&&Math.abs(dy)<(ranged?500:125)&&now>this.until&&this.scene.director.reserveAttack(now)){
      this.phase='windup';this.until=now+(ranged?700:500);
    }
  }
}

export default class EncounterDirector {
  constructor(scene){
    this.scene=scene;this.level=scene.level||ARCADE_LEVEL;this.enemies=[];this.index=0;this.wave=null;this.spawned=0;this.nextAt=0;this.pending=0;this.nextAttackAt=0;
    this.barrier=scene.add.rectangle(0,310,18,620,0x69d3df,.22).setStrokeStyle(2,0x80d7dd,.7).setDepth(2).setVisible(false);
    scene.physics.add.existing(this.barrier,true);this.barrier.body.enable=false;scene.physics.add.collider(scene.player,this.barrier);
  }
  reserveAttack(now){if(now<this.nextAttackAt)return false;this.nextAttackAt=now+1000;return true;}
  update(now){
    const s=this.scene,p=s.player;for(let i=this.enemies.length-1;i>=0;i--)if(!this.enemies[i].active)this.enemies.splice(i,1);
    if(!this.wave&&this.index<this.level.waves.length&&p.x>=this.level.waves[this.index].at&&now>=this.nextAt){
      this.wave=this.level.waves[this.index];this.spawned=0;this.nextAt=now+500;
      this.barrier.setPosition(Math.min(this.level.width-90,Math.max(this.wave.at+1500,p.x+900)),310).setVisible(true);this.barrier.body.enable=true;this.barrier.body.updateFromGameObject();
    }
    if(this.wave&&this.spawned<this.wave.types.length&&this.enemies.length+this.pending<this.wave.max&&now>=this.nextAt){
      const type=this.wave.types[this.spawned++];this.pending++;this.nextAt=now+this.wave.interval;
      let x=Phaser.Math.Clamp(p.x+500,100,this.level.width-150);if(Math.abs(x-p.x)<350)x=Phaser.Math.Clamp(p.x-500,100,this.level.width-150);
      const y=(type==='drone'||type==='mill_drone'||type==='core_watcher')?390:560;
      const warning=s.add.circle(x,y,18,0xffb65c,.35).setStrokeStyle(3,0xffc36e).setDepth(4);
      s.tweens.add({targets:warning,alpha:.15,scale:1.6,duration:180,yoyo:true,repeat:2});
      s.time.delayedCall(650,()=>{warning.destroy();this.pending--;if(!p.isDead()&&!s.finished)this.enemies.push(s.createEncounterEnemy?.(type,x,y)??new ArcadeEnemy(s,type,x,y));});
    }
    if(this.wave&&this.spawned===this.wave.types.length&&!this.enemies.length&&!this.pending){this.index++;this.wave=null;this.nextAt=now+1200;this.barrier.body.enable=false;this.barrier.setVisible(false);}
    for(const e of this.enemies){e.updateEnemy(now);e.syncPresentation();const canContact=e.kind==='drone'||e.kind==='shooter'||e.phase==='strike';if(canContact&&s.physics.overlap(p,e))p.takeDamage(10,Math.sign(p.x-e.x)||-1);if(p.attackBox.body.enable&&s.physics.overlap(p.attackBox,e))p.hit(e);}
  }
  get complete(){return this.index===this.level.waves.length&&!this.wave;}
}
