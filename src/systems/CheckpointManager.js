export default class CheckpointManager {
  constructor(scene,level,player) {
    this.scene=scene;this.player=player;this.current={x:level.spawn.x,y:1100};this.index=-1;
    this.points=level.checkpoints.map((p,i)=>{
      scene.add.rectangle(p.x,p.y-36,6,72,0x69858a).setDepth(1);
      const light=scene.add.rectangle(p.x+13,p.y-61,28,16,0x54778c).setDepth(2);
      return {...p,light,index:i};
    });
  }
  update() {
    const p=this.player;
    for(const point of this.points)if(point.index>this.index && p.body.blocked.down && Math.abs(p.x-point.x)<65 && Math.abs(p.body.bottom-point.y)<10){
      this.current=point;this.index=point.index;point.light.setFillStyle(0x93edb0);this.scene.notifications.show(`Checkpoint ${this.index+1} salvo`);
    }
    if(p.body.bottom>1465 && !p.isDead()){
      const damaged=p.takeDamage(15,0,true);
      if(!p.isDead()){p.respawn(this.current);this.scene.notifications.show(damaged?'Queda: retorno ao checkpoint • -15 HP':'Queda: retorno ao checkpoint • escudo absorveu o dano');}
    }
  }
}
