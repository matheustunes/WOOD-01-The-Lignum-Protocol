import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';

// Robô e drone compartilham vida e patrulha; não há comportamento de chefe.
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, data) {
    super(scene, data.x, data.y, data.type);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.patrolData=data;this.hp=data.type==='drone'?20:40;this.direction=1;this.dead=false;this.hitUntil=0;this.setDepth(2);
    this.body.setAllowGravity(data.type!=='drone');this.setMaxVelocity(95,700);
    this.play(data.type==='drone'?'drone-fly':'robot-walk');this.attackPoseUntil=0;
    if(data.type==='robot')scene.physics.add.collider(this,scene.levelManager.platforms);
  }
  update(player,delta) {
    if(this.dead)return;
    const relevant=Math.abs(player.x-this.x)<900&&Math.abs(player.y-this.y)<650;
    if(!relevant){this.setVelocity(0);return;}
    const detected=Math.abs(player.x-this.x)<240&&Math.abs(player.y-this.y)<180;
    if(detected)this.direction=Math.sign(player.x-this.x)||this.direction;
    if(this.x>=this.patrolData.max)this.direction=-1;
    if(this.x<=this.patrolData.min)this.direction=1;
    const vx=this.direction*(detected?85:45);
    this.setVelocityX(vx).setFlipX(vx<0);
    if(this.patrolData.type==='drone')this.setVelocityY(detected?Phaser.Math.Clamp(player.y-this.y,-65,65):Math.sin(player.now/700)*22);
    if(this.y<this.patrolData.y-100)this.setVelocityY(35);
    if(this.patrolData.type==='drone'&&this.y>this.patrolData.y+130)this.setVelocityY(-35);
    if(this.scene.player.now>=this.hitUntil)this.clearTint();
    if(this.patrolData.type==='robot'){
      const animation=player.now<this.attackPoseUntil?'robot-attack':'robot-walk';
      if(this.anims.currentAnim?.key!==animation)this.play(animation);
    }
  }
  takeDamage(amount) {
    if(this.dead||!Number.isFinite(amount)||amount<=0)return;
    soundEvent(this.scene,'impact',{volume:.6,interval:100});this.hp=Math.max(0,this.hp-amount);this.hitUntil=this.scene.player.now+120;this.setTintFill(0xa2efff);
    if(!this.hp){
      soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;this.scene.score+=this.patrolData.type==='drone'?150:100;
      this.scene.missions.updateProgress('machines',this.patrolData.id);this.scene.effects.emitParticleAt(this.x,this.y,12);
      this.scene.tweens.add({targets:this,alpha:0,angle:20,duration:220,onComplete:()=>this.destroy()});
    }
  }
}

