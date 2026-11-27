import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';
const FAN=[-.35,0,.35],WIDE_FAN=[-.6,-.3,0,.3,.6],LANES=[465,545,600];

export default class ArcadeMiniboss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene,x,y){
    super(scene,x,y,'hazard-saw');scene.add.existing(this);scene.physics.add.existing(this);
    this.setDisplaySize(144,144).setImmovable(true).setDepth(3);this.body.setAllowGravity(false);this.body.setSize(48,48);
    this.hp=this.maxHP=270;this.phase='windup';this.until=scene.time.now+1400;this.pattern=0;this.dead=false;this.flashUntil=0;
    this.housing=scene.sys.settings.key==='CampaignForestScene'&&scene.textures.exists('forest-boss-housing-v1')
      ?scene.add.image(x,y+15,'forest-boss-housing-v1').setDisplaySize(220,170).setDepth(2)
      :scene.add.rectangle(x,y+15,220,170,0x43555b).setStrokeStyle(8,0xa57442).setDepth(2);
    if(scene.sys.settings.key==='CampaignForestScene'&&scene.textures.exists('forest-saw-anim-v1'))this.housing.setTexture('forest-saw-anim-v1',0).setDisplaySize(240,490);
    this.play('saw-spin');this.core=scene.add.circle(x,y,17,0xffaf53).setStrokeStyle(3,0xf3e6ab).setDepth(4);
    this.bar=scene.add.graphics().setScrollFactor(0).setDepth(15);this.telegraph=scene.add.graphics().setDepth(1);this.drawBar();
  }
  drawBar(){this.bar.clear().fillStyle(0x101f25,.9).fillRect(465,20,350,12).fillStyle(0xf29b50).fillRect(467,22,346*this.hp/this.maxHP,8);}
  takeDamage(amount){
    if(this.dead||this.phase!=='recover')return;
    soundEvent(this.scene,'boss',{interval:120,volume:.7});const threshold=this.maxHP/2;
    const enteringSecondPhase=this.hp>threshold&&this.hp-amount<=threshold;
    this.hp=enteringSecondPhase?threshold:Math.max(0,this.hp-amount);this.flashUntil=this.scene.time.now+90;this.drawBar();
    if(enteringSecondPhase){soundEvent(this.scene,'transform');this.phase='windup';this.pattern=2;this.until=this.scene.time.now+1200;this.core.setFillStyle(0xffb44f);return;}
    if(!this.hp){
      soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;this.core.destroy();this.telegraph.destroy();this.scene.combatEffects.impact(this.x,this.y,true);this.scene.combatEffects.destruction(this.x,this.y);this.scene.tweens.add({targets:this.housing,alpha:0,angle:-8,duration:800,onComplete:()=>this.housing.destroy()});
      const scene=this.scene,x=this.x,y=this.y;scene.effects.emitParticleAt(x,y,30);
      scene.time.delayedCall(250,()=>{scene.effects.emitParticleAt(x-45,y-25,12);scene.combatEffects.sparks(x-45,y-25);});
      scene.time.delayedCall(550,()=>{scene.effects.emitParticleAt(x+35,y+25,12);scene.combatEffects.wood(x+35,y+25);});
      scene.tweens.add({targets:this,alpha:0,angle:40,scaleX:0.5,scaleY:0.5,duration:900,onComplete:()=>{this.bar.destroy();this.destroy();scene.win();}});
    }
  }
  updateBoss(now){
    if(this.dead)return;const s=this.scene,p=s.player;this.core.setPosition(this.x,this.y).setScale(this.phase==='windup'?1+.10*(.5+.5*Math.sin(now/110)):1);if(this.housing.texture?.key==='forest-saw-anim-v1')this.housing.setFrame(this.phase==='windup'?Math.floor(now/(this.hp<=this.maxHP/2?120:180))%4:0);this.housing.setAngle(this.phase==='windup'?Math.sin(now/160)*1.5:0);
    const low=this.hp<=this.maxHP/2;this.telegraph.clear();
    if(this.phase==='windup'){
      this.core.setFillStyle(0xffb44f);this.setTint(0xffb05a);this.telegraph.lineStyle(2,0xffbd6b,.38);
      if(this.pattern===1){for(const y of LANES)this.telegraph.lineBetween(this.x-65,y,this.x-1000,y);}
      else {const spread=this.pattern===2?WIDE_FAN:FAN;for(const dy of spread)this.telegraph.lineBetween(this.x-65,this.y,this.x-1000,this.y+935*dy);}
      if(now>=this.until){
        if(this.pattern===0){for(const dy of FAN)s.plasma.enemyShot(this.x-65,this.y,-1,dy,250);}
        else if(this.pattern===1){for(const y of LANES)s.plasma.enemyShot(this.x-60,y,-1,0,320);}
        else {for(const dy of WIDE_FAN)s.plasma.enemyShot(this.x-65,this.y,-1,dy,270);}
        this.telegraph.clear();this.phase='recover';this.until=now+2100;this.pattern=(this.pattern+1)%(low?3:2);this.clearTint();this.core.setFillStyle(0x82f7b4);
      }
    }else if(now>=this.until){this.phase='windup';this.until=now+(low?1050:1300);}
    else if(now<this.flashUntil)this.setTintFill(0xffffff);else this.clearTint();
    if(s.physics.overlap(p,this))p.takeDamage(14,Math.sign(p.x-this.x)||-1);
    if(p.attackBox.body.enable&&s.physics.overlap(p.attackBox,this))p.hit(this);
  }
}
