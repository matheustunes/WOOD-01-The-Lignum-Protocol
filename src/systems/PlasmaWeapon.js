import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';

export const PLASMA = Object.freeze({speed:650,range:520,damage:15,cooldown:360,maxActive:12});
export default class PlasmaWeapon {
  constructor(scene,player) {
    this.scene=scene;this.player=player;this.readyAt=0;
    this.group=scene.physics.add.group({allowGravity:false,maxSize:PLASMA.maxActive});
    scene.physics.add.collider(this.group,scene.levelManager.platforms,shot=>this.impact(shot));
    scene.moving.forEach(surface=>scene.physics.add.collider(this.group,surface,shot=>this.impact(shot)));
  }
  fire() {
    const p=this.player;
    if(p.isDead()||p.now<p.hurtUntil||p.motor.dashing||p.motor.sliding||p.now<this.readyAt)return false;
    const count=p.powerUps.has('doubleShot')?2:1;
    if(this.group.countActive(true)+count>PLASMA.maxActive)return false;
    this.readyAt=p.now+PLASMA.cooldown;this.scene.recoilUntil=p.now+90;soundEvent(this.scene,'plasma',{volume:.7});this.scene.combatEffects?.muzzle(p.body.center.x+p.facing*30,p.body.center.y);
    for(let i=0;i<count;i++){
      const shot=this.group.create(p.body.center.x+p.facing*30,p.body.center.y+(count===2?(i?9:-9):0),'plasma-bolt');
      shot.setDisplaySize(18,8).setTint(0x68dfff).setDepth(4);shot.body.setAllowGravity(false);shot.setVelocityX(p.facing*PLASMA.speed);shot.startX=shot.x;
    }
    return true;
  }
  impact(shot) { if(!shot.active)return;this.scene.combatEffects.sparks(shot.x,shot.y);shot.destroy(); }
  update() {
    for(const shot of this.group.getChildren()){
      if(!shot.active)continue;
      if(Math.abs(shot.x-shot.startX)>=PLASMA.range||shot.x<0||shot.x>this.scene.physics.world.bounds.width){this.impact(shot);continue;}
      for(const enemy of this.scene.enemies.items){
        if(enemy.active&&!enemy.dead&&this.scene.physics.overlap(shot,enemy)){enemy.takeDamage(PLASMA.damage);this.impact(shot);break;}
      }
    }
  }
}
