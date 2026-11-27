import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';

// Fixed pools keep bodies and display objects bounded across repeated shots.
export default class ArcadeProjectiles {
  constructor(scene) {
    this.scene=scene;this.player=scene.player;this.readyAt=0;
    this.friendly=scene.physics.add.group({allowGravity:false,maxSize:42});
    this.hostile=scene.physics.add.group({allowGravity:false,maxSize:32});
    for(const [group,count] of [[this.friendly,42],[this.hostile,32]]) for(let i=0;i<count;i++){
      const shot=group.create(-100,-100,'plasma-bolt');shot.setActive(false).setVisible(false);shot.body.enable=false;
    }
    for(const group of [this.friendly,this.hostile])scene.physics.add.collider(group,scene.ground,shot=>this.hitTerrain(shot));
  }
  obtain(group,x,y,vx,vy,color,damage) {
    const shot=group.getFirstDead(false);if(!shot)return false;
    shot.enableBody(true,x,y,true,true).setTint(color).setDisplaySize(14,10).setRotation(Math.atan2(vy,vx)).setDepth(5);
    shot.body.setAllowGravity(false);shot.setVelocity(vx,vy);shot.startX=x;shot.startY=y;shot.damage=damage;return true;
  }
  recycle(shot) {if(shot.active)shot.disableBody(true,true);}
  hitTerrain(shot) {if(!shot.active)return;this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);}
  fire() {
    const p=this.player,s=this.scene;
    if(p.isDead()||p.now<p.hurtUntil||p.motor.dashing||p.motor.sliding||p.now<this.readyAt)return false;
    const horizontal=(p.keys.right.isDown||p.arrows.right.isDown||p.inputActions.down('right')?1:0)-(p.keys.left.isDown||p.arrows.left.isDown||p.inputActions.down('left')?1:0);
    const aim=(s.aimKey.isDown||p.inputActions.down('aim'))?new Phaser.Math.Vector2(horizontal,-1).normalize():new Phaser.Math.Vector2(p.facing,0);
    const base=s.weapon.spread?[-.22,0,.22]:[0];
    const angles=s.weapon.double?base.flatMap(angle=>[angle-.06,angle+.06]):base;
    if(this.friendly.countActive(false)<angles.length)return false;
    this.readyAt=p.now+(p.now<s.weapon.rapidUntil?90:155);soundEvent(s,'plasma',{interval:90,volume:.7});
    for(const angle of angles){const v=aim.clone().rotate(angle).scale(760);this.obtain(this.friendly,p.body.center.x+aim.x*30,p.body.center.y+aim.y*30,v.x,v.y,0x7de9ff,18);}
    s.recoilUntil=p.now+90;s.combatEffects.muzzle(p.body.center.x+aim.x*28,p.body.center.y+aim.y*28);return true;
  }
  enemyShot(x,y,dx,dy,speed=250) {const v=new Phaser.Math.Vector2(dx,dy).normalize().scale(speed);return this.obtain(this.hostile,x,y,v.x,v.y,0xffae68,10);}
  update() {
    for(const shot of this.friendly.getChildren())if(shot.active){
      if(Math.hypot(shot.x-shot.startX,shot.y-shot.startY)>850){this.recycle(shot);continue;}
      const targets=this.scene.director.enemies;
      for(const enemy of targets)if(enemy.active&&this.scene.physics.overlap(shot,enemy)){enemy.takeDamage(shot.damage);this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);break;}
      const boss=this.scene.boss;if(shot.active&&boss?.active&&this.scene.physics.overlap(shot,boss)){boss.takeDamage(shot.damage);this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);}
    }
    for(const shot of this.hostile.getChildren())if(shot.active){
      if(Math.hypot(shot.x-shot.startX,shot.y-shot.startY)>1000){this.recycle(shot);continue;}
      if(this.scene.physics.overlap(shot,this.player)){this.player.takeDamage(shot.damage,Math.sign(this.player.x-shot.x)||-1);this.recycle(shot);}
    }
  }
}
