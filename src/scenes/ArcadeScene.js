import Phaser from 'phaser';
import Player from '../entities/Player.js';
import CombatEffects from '../systems/CombatEffects.js';
import ArcadeProjectiles from '../systems/ArcadeProjectiles.js';
import EncounterDirector from '../systems/EncounterDirector.js';
import ArcadeMiniboss from '../entities/ArcadeMiniboss.js';
import DestructibleLog from '../entities/DestructibleLog.js';
import {ARCADE_LEVEL as LEVEL} from '../levels/arcadeLevel.js';
import ContextualTips from '../systems/ContextualTips.js';
import {drawInterfaceFrame} from '../systems/InterfaceSkin.js';
import {inputDevice} from '../systems/WoodInput.js';

export default class ArcadeScene extends Phaser.Scene {
  constructor(key='ArcadeScene'){super(key);}
  getLevel(){return LEVEL;}
  create(){
    const LEVEL=this.getLevel();
    this.finished=false;this.weapon={spread:false,double:false,rapidUntil:0};this.recoilUntil=0;this.boss=null;this.lastHud='';this.wasDashing=false;
    this.level=LEVEL;this.metrics={elapsed:0,combat:0,travel:0,idle:0,boss:0};
    this.physics.world.setBounds(0,0,LEVEL.width,LEVEL.height);this.cameras.main.setBounds(0,0,LEVEL.width,LEVEL.height);this.cameras.main.setBackgroundColor(0x102b30);
    const bg=this.add.graphics().setDepth(-2),colors=[0x21363b,0x173b37,0x3a302b,0x233b3d,0x203335,0x38332b,0x173b37,0x303b32];
    LEVEL.sections.slice(0,-1).forEach((left,i)=>bg.fillStyle(colors[i]).fillRect(left,0,LEVEL.sections[i+1]-left,720));
    for(let x=0;x<LEVEL.width;x+=250){bg.fillStyle(x%500?0x1a4644:0x204b43,.65).fillRect(x+30,190,36,430);bg.fillStyle(0x284d3f,.7).fillTriangle(x-60,260,x+50,50,x+160,260);bg.lineStyle(3,0x478c8b,.35).lineBetween(x,460,x+230,420);}
    for(let x=220;x<LEVEL.width;x+=650){bg.fillStyle(0x425454,.55).fillRect(x,400,110,220);bg.lineStyle(3,0x91734e,.5).strokeRect(x+8,420,94,105);}
    this.ground=this.physics.add.staticGroup();
    const surface=(x,y,w,h,key='forest-ground',visualKey=key)=>{this.add.tileSprite(x,y,w,h,visualKey).setOrigin(0).setDepth(0);this.ground.create(x+w/2,y+h/2,key).setVisible(false).setDisplaySize(w,h).refreshBody();};
    for(let x=0;x<LEVEL.width;x+=1400)surface(x,620,Math.min(1400,LEVEL.width-x),100);
    for(const p of LEVEL.platforms){const key=p.x>=2200&&p.x<4500?'forest-wood':'forest-ground';const visual=['CampaignForestScene','SawmillScene','CoreScene'].includes(this.sys.settings.key)&&this.textures.exists('forest-platform-v1')?'forest-platform-v1':key;surface(p.x,p.y,p.w,22,key,visual);}
    for(const c of LEVEL.covers)surface(c.x,620-c.h,c.w,c.h);
    this.player=new Player(this,140,570);this.physics.add.collider(this.player,this.ground);this.aimKey=this.input.keyboard.addKey('I');this.openKey=this.input.keyboard.addKey('E');
    this.combatEffects=new CombatEffects(this);this.effects=this.add.particles(0,0,'debris',{emitting:false,lifespan:550,speed:{min:40,max:180},gravityY:180,scale:{start:.9,end:0},tint:[0x9ce7ff,0xa97643,0xb8c7c9],maxAliveParticles:100}).setDepth(4);
    this.logs=LEVEL.logs.map(data=>new DestructibleLog(this,data));
    this.saws=LEVEL.saws.map(data=>{
      const saw=this.physics.add.sprite(data.x,data.y,'hazard-saw').setDepth(2).setImmovable(true);saw.body.setAllowGravity(false);saw.body.setCircle(24);saw.play('saw-spin');return saw;
    });
    if(['CampaignForestScene','SawmillScene','CoreScene'].includes(this.sys.settings.key)&&this.textures.exists('hazard-saw-art-v1')){
      for(const saw of this.saws){saw.setVisible(false);saw.hazardArt=this.add.image(saw.x,saw.y,'hazard-saw-art-v1').setDisplaySize(54,54).setDepth(2);}
      const syncSawArt=()=>{for(const saw of this.saws)if(saw.active)saw.hazardArt.setPosition(saw.x,saw.y).setRotation(this.time.now/170);};
      this.events.on('postupdate',syncSawArt);this.events.once('shutdown',()=>this.events.off('postupdate',syncSawArt));
    }
    this.director=new EncounterDirector(this);this.plasma=new ArcadeProjectiles(this);this.gun=this.add.graphics().setDepth(5);
    for(const log of this.logs)for(const group of [this.plasma.friendly,this.plasma.hostile])this.physics.add.collider(group,log,(a,b)=>this.plasma.hitTerrain(group.contains(a)?a:b));
    this.cameras.main.startFollow(this.player,true,.12,.12);this.cameras.main.setDeadzone(180,120);
    this.hudFrame=this.add.graphics().setPosition(20,18).setScrollFactor(0).setDepth(11);drawInterfaceFrame(this.hudFrame,330,53,'wood');
    this.hud=this.add.text(36,28,'',{fontFamily:'Georgia, serif',fontSize:'18px',color:'#e8edda'}).setScrollFactor(0).setDepth(12);
    this.hudBar=this.add.graphics().setScrollFactor(0).setDepth(12);
    this.hintFrame=this.add.graphics().setPosition(1110,640).setScrollFactor(0).setDepth(11).setVisible(false);drawInterfaceFrame(this.hintFrame,145,44,'system');
    this.hint=this.add.text(1238,662,'[ E ]  Abrir',{fontFamily:'Georgia, serif',fontSize:'16px',color:'#dcfff1'}).setOrigin(1,.5).setScrollFactor(0).setDepth(12).setVisible(false);
    this.interfaceTips=new ContextualTips(this);
    this.chests=LEVEL.chests.map(data=>{
      const y=data.y??620;const base=this.add.rectangle(data.x,y-19,52,38,0x956238).setStrokeStyle(3,0x50717a).setDepth(2);
      const lock=this.add.rectangle(data.x,y-24,8,12,0x80e9fb).setDepth(3);
      const art=['CampaignForestScene','SawmillScene','CoreScene'].includes(this.sys.settings.key)&&this.textures.exists('forest-chest-v1')?this.add.image(data.x,y-19,'forest-chest-v1').setDisplaySize(52,38).setDepth(3):null;
      if(art){base.setVisible(false);lock.setVisible(false);}return {...data,y,base,lock,art,opened:false};
    });
    const onEscape=event=>{if(!event.repeat&&!this.finished)this.handleEscape();};
    this.input.keyboard.on('keydown-ESC',onEscape);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off('keydown-ESC',onEscape));
  }
  handleEscape(){this.scene.start('MenuScene');}
  openChest(){
    const c=this.chests.find(item=>!item.opened&&Math.abs(this.player.x-item.x)<65&&Math.abs(this.player.body.bottom-item.y)<65);
    this.hint.setText(inputDevice.current==='xbox'?'[ B ]  Abrir':'[ E ]  Abrir');this.hint.setVisible(Boolean(c));this.hintFrame.setVisible(Boolean(c));if(!c||!(Phaser.Input.Keyboard.JustDown(this.openKey)||this.player.inputActions.just('interact')))return;
    c.opened=true;c.base.setFillStyle(0x455b4d);c.lock.setFillStyle(0x92e8a8);c.art?.setTint(0x789381).setAlpha(.7);this.effects.emitParticleAt(c.x,c.y-30,8);
    if(c.reward==='heal')this.player.heal(40);else if(c.reward==='shield')this.player.powerUps.apply('shield');else if(c.reward==='rapid')this.weapon.rapidUntil=this.player.now+15000;else this.weapon[c.reward]=true;
    if(c.reward==='double')this.player.powerUps.unlock('doubleCut');
    if(c.reward==='spread')this.player.powerUps.unlock('overcharge');
  }
  finish(title){
    if(this.finished)return;this.finished=true;this.physics.pause();
    this.interfaceTips.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);
    this.add.rectangle(640,350,560,240,0x08191d,.94).setScrollFactor(0).setDepth(30).setStrokeStyle(2,0x74d4ca);
    this.add.text(640,300,title,{fontFamily:'monospace',fontSize:'35px',color:'#b7f5dc'}).setOrigin(.5).setScrollFactor(0).setDepth(31);
    const action=(y,label,fn)=>this.add.text(640,y,label,{fontFamily:'monospace',fontSize:'22px',color:'#c9f6ff',backgroundColor:'#25494d',padding:{x:15,y:8}}).setOrigin(.5).setScrollFactor(0).setDepth(31).setInteractive({useHandCursor:true}).on('pointerdown',fn);
    action(365,'TENTAR NOVAMENTE',()=>this.scene.restart());action(425,'VOLTAR AO MENU',()=>this.scene.start('MenuScene'));
  }
  win(){this.finish('ÁREA LIBERADA');}
  tuneMovement(){
    const p=this.player,m=p.motor,b=p.body;
    if(m.dashing&&!this.wasDashing){m.dashUntil+=15;m.dashReadyAt-=100;}
    this.wasDashing=m.dashing;
    if(!m.dashing&&!m.sliding&&!p.isDead()&&p.now>=p.hurtUntil&&p.now>=m.wallJumpUntil){
      p.setMaxVelocity(330,850).setDragX(3000);
      const reversing=m.direction&&Math.sign(b.velocity.x)===-m.direction&&Math.abs(b.velocity.x)>50;
      p.setAccelerationX(m.direction*(reversing?5200:3100)*(p.combo.active ? 0.8 : 1));
    }
  }
  drawSlash(){
    const p=this.player;if(!p.attackBox.body.enable)return;
    const reach=p.combo.step.reach,x=p.body.center.x+p.attackFacing*28,y=p.body.center.y+3;
    const start=p.attackFacing>0?-1.2:1.9,end=p.attackFacing>0?1.2:4.4;
    p.slash.clear().lineStyle(p.overchargedAttack?16:12,p.overchargedAttack?0xffa432:0x25aaff,.45).beginPath().arc(x,y,reach-10,start,end).strokePath();
    p.slash.lineStyle(4,p.overchargedAttack?0xffe7a2:0xd2f9ff,.9).beginPath().arc(x,y,reach-10,start,end).strokePath();
  }
  update(time,delta){
    const LEVEL=this.level;
    if(this.finished)return;
    this.player.update(delta);this.tuneMovement();this.player.syncAttack();this.drawSlash();this.combatEffects.update(this.player);
    this.metrics.elapsed+=delta;
    if(this.boss?.active)this.metrics.boss+=delta;
    if(this.director.wave||this.director.pending||this.director.enemies.length||this.boss?.active)this.metrics.combat+=delta;
    else if(Math.abs(this.player.body.velocity.x)>20||!this.player.body.blocked.down)this.metrics.travel+=delta;
    else this.metrics.idle+=delta;
    for(const log of this.logs)if(log.active&&this.player.attackBox.body.enable)this.physics.overlap(this.player.attackBox,log,()=>this.player.hit(log));
    for(const saw of this.saws)if(Math.abs(saw.x-this.player.x)<100&&this.physics.overlap(this.player,saw))this.player.takeDamage(10,Math.sign(this.player.x-saw.x)||-1);
    if(this.player.state==='LAND'){
      const sprite=this.player.visual.sprite,t=Math.max(0,(this.player.motor.landUntil-this.player.now)/160);
      sprite.setScale(sprite.scaleX*(1+0.05*t),sprite.scaleY*(1-0.06*t));sprite.y+=38*0.06*t;
    }
    if(this.player.isDead()){
      if(this.player.visual.controller.isComplete('DEATH'))this.finish('CONEXÃO PERDIDA');return;
    }
    if(this.player.keys.fire.isDown||this.player.inputActions.down('fire'))this.plasma.fire();this.plasma.update();this.director.update(time);this.openChest();this.interfaceTips.update();
    if(this.player.inputActions.just('pause')){this.handleEscape();return;}
    if(!this.boss&&this.director.complete&&this.player.x>LEVEL.bossTrigger)this.boss=new ArcadeMiniboss(this,LEVEL.bossX,545);
    this.boss?.updateBoss(time);
    const p=this.player,up=this.aimKey.isDown||p.inputActions.down('aim'),dx=(p.keys.right.isDown||p.arrows.right.isDown||p.inputActions.down('right')?1:0)-(p.keys.left.isDown||p.arrows.left.isDown||p.inputActions.down('left')?1:0),factor=up&&dx?Math.SQRT1_2:1,aimX=up?dx*factor:p.facing,aimY=up?-factor:0,recoil=p.now<this.recoilUntil?7:0;
    this.gun.clear();
    // The muzzle indicator is transient and starts outside WOOD's silhouette.
    if(up||p.keys.fire.isDown||p.inputActions.down('fire'))this.gun.lineStyle(3,0x7bdff4,.8).lineBetween(p.body.center.x+aimX*(19-recoil),p.body.center.y+aimY*(19-recoil),p.body.center.x+aimX*(28-recoil),p.body.center.y+aimY*(28-recoil));
    const status=(this.weapon.double?'DUPLO ':'')+(this.weapon.spread?'ESPALHADO ':'')+(p.now<this.weapon.rapidUntil?'RÁPIDO ':'')+(p.powerUps.has('overcharge')?'U':'');
    const hud=`HP ${p.hp}/100  ${status}`;if(hud!==this.lastHud){this.lastHud=hud;this.hud.setText(hud);this.hudBar.clear().fillStyle(0x28433b).fillRect(37,56,294,4).fillStyle(0x7adad3).fillRect(37,56,294*p.hp/p.maxHP,4);}
  }
}
