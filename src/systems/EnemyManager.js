import Enemy from '../entities/Enemy.js';
export default class EnemyManager {
  constructor(scene,level,player) {this.scene=scene;this.player=player;this.items=level.enemies.map(data=>new Enemy(scene,data));}
  update(delta) {for(const enemy of this.items)if(enemy.active)enemy.update(this.player,delta);}
  collide() {
    for(const enemy of this.items)if(enemy.active&&!enemy.dead&&Math.abs(enemy.x-this.player.x)<180){
      if(this.player.attackBox.body.enable)this.scene.physics.overlap(this.player.attackBox,enemy,()=>this.player.hit(enemy));
      this.scene.physics.overlap(this.player,enemy,()=>{if(this.player.takeDamage(12,Math.sign(this.player.x-enemy.x)||-1))enemy.attackPoseUntil=this.player.now+300;});
    }
  }
}
