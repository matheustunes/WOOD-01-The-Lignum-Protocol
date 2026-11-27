// Três emissores reutilizados; nenhum emissor, texto ou timer é criado por frame.
export default class CombatEffects {
  constructor(scene) {
    this.scene=scene;this.grounded=false;
    this.lastDust=this.lastTrail=0;
    const emitter=(tint,lifespan,speed)=>scene.add.particles(0,0,'debris',{emitting:false,tint,lifespan,speed,gravityY:120,scale:{start:.45,end:0},maxAliveParticles:28}).setDepth(4);
    this.dust=emitter(0xb99a6c,280,28);this.spark=emitter(0x8deaff,200,65);this.sawdust=emitter(0xb9834b,320,50);this.metal=emitter(0xaab9b1,350,85);
  }
  update(player) {
    const grounded=player.body.blocked.down;
    if(grounded&&!this.grounded&&!player.isDead())this.dust.emitParticleAt(player.x,player.body.bottom-2,5);
    this.grounded=grounded;
    if(grounded&&Math.abs(player.body.velocity.x)>180&&player.now-this.lastDust>140){this.lastDust=player.now;this.dust.emitParticleAt(player.x,player.body.bottom-2,2);}
    if(player.motor?.dashing&&player.now-this.lastTrail>30){this.lastTrail=player.now;this.spark.emitParticleAt(player.x-player.facing*18,player.body.center.y,2);}
  }
  doubleJump(x,y) { this.spark.emitParticleAt(x,y,9); }
  sparks(x,y) { this.spark.emitParticleAt(x,y,4); }
  wood(x,y) { this.sawdust.emitParticleAt(x,y,5); }
  muzzle(x,y) { this.spark.emitParticleAt(x,y,6); }
  destruction(x,y) { this.spark.emitParticleAt(x,y,6);this.sawdust.emitParticleAt(x,y,6);this.metal.emitParticleAt(x,y,6); }
  checkpoint(x,y) { this.spark.emitParticleAt(x,y,8);this.dust.emitParticleAt(x,y,3); }
  reward(x,y) { this.spark.emitParticleAt(x,y,7); }
  impact(x,y,strong=false) {
    if(strong&&!this.scene.cameras.main.shakeEffect.isRunning)this.scene.cameras.main.shake(80,.0015);
    this.spark.emitParticleAt(x,y,4);
  }
}
