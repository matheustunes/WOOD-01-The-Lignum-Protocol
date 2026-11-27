import Phaser from 'phaser';
import {PLAYER} from '../config/gameConfig.js';
import {MOVEMENT} from '../config/characterConfig.js';
import PlayerVisual from '../systems/PlayerVisual.js';
import PowerUpManager from '../systems/PowerUpManager.js';
import CharacterMotor from '../systems/CharacterMotor.js';
import ComboController from '../systems/ComboController.js';
import PlayerStateMachine from '../systems/PlayerStateMachine.js';
import WoodInput from '../systems/WoodInput.js';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene,x,y) {
    super(scene,x,y,'wood-idle');scene.add.existing(this);scene.physics.add.existing(this);
    this.setVisible(false).setCollideWorldBounds(true);this.body.setSize(36,76).setOffset(14,4);
    this.setMaxVelocity(PLAYER.speed,MOVEMENT.maxFall).setDragX(MOVEMENT.drag);
    this.keys=scene.input.keyboard.addKeys({left:'A',right:'D',jump:'SPACE',up:'W',attack:'J',fire:'L',charge:'U',dash:'K',shift:'SHIFT',slide:'S'});
    this.arrows=scene.input.keyboard.createCursorKeys();
    this.inputActions=new WoodInput(scene);
    this.hp=this.maxHP=PLAYER.maxHP;this.facing=1;this.state='IDLE';this.jumps=0;this.now=0;
    this.hurtUntil=this.invulnerableUntil=0;this.hitTargets=new Set();this.secondHitTargets=new Set();this.powerUps=new PowerUpManager(this);
    this.chargeStarted=null;this.overchargeReadyAt=0;this.overchargedAttack=false;
    this.visual=new PlayerVisual(scene);this.motor=new CharacterMotor(this);this.combo=new ComboController(this);
    this.attackBox=scene.add.zone(0,0,56,48);scene.physics.add.existing(this.attackBox);
    this.attackBox.body.setAllowGravity(false).setImmovable(true);this.attackBox.body.enable=false;
    this.slash=scene.add.graphics().setDepth(4);
  }
  get attackUntil() { return this.combo.active?this.combo.endsAt:0; }
  isDead() { return this.hp<=0; }
  heal(amount) {
    if(!Number.isFinite(amount)||amount<=0||this.isDead())return 0;
    const before=this.hp;this.hp=Math.min(this.maxHP,this.hp+amount);return this.hp-before;
  }
  takeDamage(amount,direction=-this.facing,ignoreInvulnerability=false) {
    if(!this.scene.scene.isActive()||!Number.isFinite(amount)||amount<=0||this.isDead()||this.powerUps.shield||(!ignoreInvulnerability&&this.now<this.invulnerableUntil))return false;
    this.hp=Math.max(0,this.hp-amount);this.invulnerableUntil=this.now+PLAYER.invulnerability;this.hurtUntil=this.now+PLAYER.hurtDuration;
    this.chargeStarted=null;this.cancelAttack();this.motor.cancel();
    this.setAccelerationX(0).setVelocity(Math.sign(direction)*PLAYER.knockback,Math.min(this.body.velocity.y,-180));
    this.state=this.isDead()?'DEATH':'HURT';
    if(this.isDead()){this.setVelocity(0).setAccelerationX(0);this.body.enable=false;}
    this.scene.combatEffects?.impact(this.x,this.y,amount>=18);return true;
  }
  startAttack() { return this.combo.press(); }
  disableAttackBox() { this.attackBox.body.enable=false;this.slash.clear(); }
  cancelAttack() { this.combo.cancel(); }
  startInteraction() { this.motor.interactUntil=this.now+220; }
  hit(target) {
    if(!this.attackBox.body.enable||!this.combo.hitActive||this.isDead())return;
    const already=this.hitTargets.has(target);
    if(already&&(!this.powerUps.has('doubleCut')||this.overchargedAttack||this.combo.hitFrame<3||this.secondHitTargets.has(target)))return;
    if(already)this.secondHitTargets.add(target);else this.hitTargets.add(target);
    const damage=(this.overchargedAttack?60:this.combo.step.damage*(already ? 0.4 : 1))*(this.powerUps.attack?1.5:1);target.takeDamage(damage);
    if(target.isWood||target.texture?.key==='dummy')this.scene.combatEffects?.wood(target.x,target.y);
    else this.scene.combatEffects?.sparks(target.x,target.y);
    if(this.combo.index===3)this.scene.combatEffects?.impact(target.x,target.y,true);
  }
  respawn(point) {
    this.motor.reset();this.body.reset(point.x,point.y-38);this.setVelocity(0).setAccelerationX(0);this.jumps=0;
    // Checkpoints são espaços seguros e permitem restaurar a altura em pé.
    this.motor.setSliding(false);this.body.setSize(36,76,false).setOffset(14,4);this.body.updateFromGameObject();
    this.body.prev.copy(this.body.position);this.body.prevFrame.copy(this.body.position);this.body.autoFrame.copy(this.body.position);
    this.hurtUntil=0;this.invulnerableUntil=this.now+1000;this.cancelAttack();this.state='IDLE';this.visual.update(this,this.now);
  }
  update(delta) {
    this.now+=delta;this.combo.update();this.motor.update();
    if(Phaser.Input.Keyboard.JustDown(this.keys.attack)||this.inputActions.just('cut'))this.startAttack();
    if(Phaser.Input.Keyboard.JustDown(this.keys.fire)||this.inputActions.just('fire'))this.scene.plasma?.fire();
    if((Phaser.Input.Keyboard.JustDown(this.keys.charge)||this.inputActions.just('charge'))&&this.powerUps.has('overcharge')&&!this.isDead()&&this.now>=this.overchargeReadyAt)this.chargeStarted=this.now;
    if(Phaser.Input.Keyboard.JustUp(this.keys.charge)||this.inputActions.up('charge')){
      if(this.chargeStarted!==null&&this.now-this.chargeStarted>=700&&this.now>=this.overchargeReadyAt&&!this.combo.active&&this.startAttack()){
        this.overchargedAttack=true;this.overchargeReadyAt=this.now+3500;
      }
      this.chargeStarted=null;
    }
    this.state=PlayerStateMachine.resolve(this);this.visual.update(this,this.now);
  }
  syncAttack() {
    const active=this.combo.hitActive&&!this.isDead()&&this.now>=this.hurtUntil;
    if(!active){if(this.attackBox.body.enable)this.disableAttackBox();return;}
    if(!this.attackBox.body.enable)this.scene.combatEffects?.sparks(this.x+this.attackFacing*40,this.y);
    this.attackBox.body.enable=true;
    const reach=this.combo.step.reach,x=this.body.center.x+this.attackFacing*(18+reach/2),y=this.body.center.y+3;
    this.attackBox.setSize(reach,48);this.attackBox.body.setSize(reach,48,false);this.attackBox.body.reset(x,y);
    this.slash.clear().lineStyle(this.overchargedAttack?14:this.powerUps.attack?10:5,this.overchargedAttack?0xffb24b:this.combo.index===3?0xaff8ff:0x36bbff,.7);
    this.slash.beginPath().arc(this.body.center.x+this.attackFacing*28,y,reach-10,this.attackFacing>0?-1.2:1.9,this.attackFacing>0?1.2:4.4).strokePath();
  }
  destroy(fromScene) {
    this.visual?.destroy();this.attackBox?.destroy();this.slash?.destroy();super.destroy(fromScene);
  }
}
