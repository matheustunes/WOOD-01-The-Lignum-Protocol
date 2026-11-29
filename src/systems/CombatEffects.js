// Quatro emissores reutilizados; nenhum emissor, texto ou timer é criado por quadro.
/* Efeitos de partículas e impacto compartilhados pela cena. Os emissores são
 * criados uma vez e recebem pedidos pontuais dos sistemas de combate. */
export default class CombatEffects {
  // scene fornece o Particle Emitter Manager e a câmera. grounded e os dois
  // prazos guardam o estado anterior e limitam emissão durante movimento.
  constructor(scene) {
    this.scene=scene;this.grounded=false;
    this.lastDust=this.lastTrail=0;
    // A arrow function cria um emissor com textura debris, cor, duração em ms
    // e velocidade recebidas; emitting:false exige emissão explícita e o limite
    // de 28 partículas vivas por emissor reduz acúmulo de objetos.
    const emitter=(tint,lifespan,speed)=>scene.add.particles(0,0,'debris',{emitting:false,tint,lifespan,speed,gravityY:120,scale:{start:.45,end:0},maxAliveParticles:28}).setDepth(4);
    this.dust=emitter(0xb99a6c,280,28);this.spark=emitter(0x8deaff,200,65);this.sawdust=emitter(0xb9834b,320,50);this.metal=emitter(0xaab9b1,350,85);
  }
  // Chamado pela cena com o jogador. Compara contato inferior do corpo Arcade
  // com grounded do quadro anterior para identificar uma aterrissagem.
  update(player) {
    const grounded=player.body.blocked.down;
    if(grounded&&!this.grounded&&!player.isDead())this.dust.emitParticleAt(player.x,player.body.bottom-2,5);
    this.grounded=grounded;
    // Em solo e acima de 180 de velocidade horizontal, emite poeira no máximo
    // a cada 140 ms. O rastro de dash tem intervalo próprio de 30 ms.
    if(grounded&&Math.abs(player.body.velocity.x)>180&&player.now-this.lastDust>140){this.lastDust=player.now;this.dust.emitParticleAt(player.x,player.body.bottom-2,2);}
    if(player.motor?.dashing&&player.now-this.lastTrail>30){this.lastTrail=player.now;this.spark.emitParticleAt(player.x-player.facing*18,player.body.center.y,2);}
  }
  // Os métodos abaixo recebem coordenadas em pixels e emitem quantidades
  // pontuais nos emissores reutilizados; não criam corpos de dano.
  // Emite nove faíscas no ponto x/y informado pelo segundo salto.
  doubleJump(x,y) { this.spark.emitParticleAt(x,y,9); }
  // Emite quatro faíscas nas coordenadas do impacto.
  sparks(x,y) { this.spark.emitParticleAt(x,y,4); }
  // Emite cinco partículas de serragem nas coordenadas do corte.
  wood(x,y) { this.sawdust.emitParticleAt(x,y,5); }
  // Emite seis faíscas na saída do disparador.
  muzzle(x,y) { this.spark.emitParticleAt(x,y,6); }
  // Combina seis partículas de energia, serragem e metal no ponto destruído.
  destruction(x,y) { this.spark.emitParticleAt(x,y,6);this.sawdust.emitParticleAt(x,y,6);this.metal.emitParticleAt(x,y,6); }
  // Combina oito faíscas e três partículas de poeira ao ativar checkpoint.
  checkpoint(x,y) { this.spark.emitParticleAt(x,y,8);this.dust.emitParticleAt(x,y,3); }
  // Emite sete faíscas na posição informada para a recompensa.
  reward(x,y) { this.spark.emitParticleAt(x,y,7); }
  // strong solicita um tremor curto somente se a câmera não estiver tremendo.
  // shake(80,.0015) recebe duração em ms e intensidade; faíscas ocorrem em ambos
  // os casos. O método não altera a física ou a vida do alvo.
  impact(x,y,strong=false) {
    if(strong&&!this.scene.cameras.main.shakeEffect.isRunning)this.scene.cameras.main.shake(80,.0015);
    this.spark.emitParticleAt(x,y,4);
  }
}
