// Coordena ondas de inimigos, avisos de chegada, ataques e colisões dos encontros.
import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';
import {ARCADE_LEVEL} from '../levels/arcadeLevel.js';
import {ENEMY_MOTION} from '../config/enemyMotion.js';
import {shatterEnemy} from './EnemyDamageVisual.js';

// A apresentação acompanha os estados do inimigo sem alterar a física ou os tempos de ataque.
// Atualiza a apresentação conforme dano, movimento e fase de ataque do inimigo.
export function syncEnemyArt(enemy,flip){
  const art=enemy.presentation;if(!art)return;
  // A velocidade horizontal acima de 20 distingue movimento de repouso. O
  // encadeamento opcional e ?? protegem o cálculo se não houver corpo físico.
  const moving=Math.abs(enemy.body?.velocity.x??0)>20,now=enemy.scene.time.now;
  // Ao primeiro uso, a chave de movimento depende da cena e do arquétipo.
  // Os ternários escolhem a configuração de floresta, núcleo, serraria ou null.
  if(enemy.motionType===undefined){const stage=enemy.scene.sys.settings.key;enemy.motionType=stage==='CampaignForestScene'?`forest_${enemy.kind}`:stage==='CoreScene'?enemy.coreType:stage==='SawmillScene'?enemy.millType:null;}
  const motion=ENEMY_MOTION[enemy.motionType];
  // Sem animação configurada ou textura carregada, usa a apresentação existente.
  // sin calcula uma oscilação pequena em movimento e o estado escolhe a inclinação.
  if(!motion||!enemy.scene.textures.exists(motion.key)){
    const bob=moving&&enemy.kind!=='drone'?Math.sin(now/95+enemy.x/90)*2:0,angle=enemy.phase==='windup'?-3:enemy.phase==='strike'?4:0;
    art.setPosition(enemy.x,enemy.y-5+bob).setAlpha(enemy.alpha).setFlipX(flip).setAngle(flip?-angle:angle).setTint(enemy.tintTopLeft);return;
  }
  // setTexture escolhe a spritesheet, setScale dimensiona a arte e setOrigin
  // posiciona sua referência vertical para alinhar os pés à base do corpo.
  if(art.texture.key!==motion.key)art.setTexture(motion.key,0).setScale(motion.scale).setOrigin(.5,motion.foot/724);
  // A prioridade visual é dano, preparação, ataque, salto e locomoção. Os prazos
  // são comparados ao relógio da cena; floor e resto (%) escolhem quadros discretos.
  let frame=0;
  if(now<(enemy.visualHurtUntil||0))frame=[2,1,0][Math.min(2,Math.floor((now-enemy.visualHurtAt)/80))];
  else if(enemy.phase==='windup')frame=enemy.until-now>250?1:2;
  else if(enemy.phase==='strike')frame=enemy.until-now>150?3:2;
  else if(motion.jumper&&!enemy.body.blocked.down)frame=2;
  else if(motion.air||moving){const step=Math.floor(now/140)%4;frame=motion.jumper?(step===2?3:step):step;}
  art.setPosition(enemy.x,motion.air?enemy.y-5:enemy.body.bottom).setAlpha(enemy.alpha).setFlipX(flip).setAngle(0).setTint(enemy.tintTopLeft).setFrame(frame);
}

// Inimigo Arcade controlado por regras e por uma máquina de estados simples.
export class ArcadeEnemy extends Phaser.Physics.Arcade.Sprite {
  // Configura o arquétipo, corpo, aparência, vida e contato com o cenário.
  constructor(scene,type,x,y){
    // super inicializa o Sprite Arcade com a textura selecionada pelo tipo;
    // add.existing o registra na cena e physics.add.existing adiciona o corpo.
    super(scene,x,y,type==='drone'?'drone':'robot');scene.add.existing(this);scene.physics.add.existing(this);
    // kind define o arquétipo; hp usa 110 para blindado, 36 para drone e 45
    // para os demais. phase e until iniciam o alerta por 450 milissegundos.
    this.kind=type;this.hp=type==='armored'?110:type==='drone'?36:45;this.dead=false;this.phase='alert';this.until=scene.time.now+450;this.nextJump=0;this.flashUntil=0;this.staggerUntil=0;
    // Drone não sofre gravidade; os demais usam colisão com o chão. A tabela
    // de cores é um objeto indexado por type, e play escolhe a animação inicial.
    this.body.setAllowGravity(type!=='drone');this.setCollideWorldBounds(true);this.setDepth(3);this.setTint(({chaser:0xf29c53,jumper:0xc4e486,drone:0x9beeff,shooter:0xe0a6db,armored:0x9aa9ba})[type]);
    this.play(type==='drone'?'drone-fly':'robot-walk');if(type!=='drone')scene.physics.add.collider(this,scene.ground);
    if(scene.sys.settings.key==='CampaignForestScene'&&scene.textures.exists('forest-machines-v1')){
      this.setVisible(false);this.presentation=scene.add.image(x,y,'forest-machines-v1',({chaser:0,jumper:1,drone:2,shooter:3,armored:4})[type]).setDisplaySize(96,96).setDepth(3);
      this.once('destroy',()=>this.presentation?.destroy());
    }
  }
  // Sincroniza a arte separada com a posição e o estado do corpo.
  syncPresentation(){syncEnemyArt(this,this.kind==='shooter'?!this.flipX:this.flipX);}
  // Aplica dano e reação; a armadura reduz o impacto fora da recuperação.
  takeDamage(damage){
    if(this.dead)return;
    // Inimigos blindados expõem o núcleo durante a recuperação do ataque.
    // O ternário aplica 30% do dano à unidade blindada fora da recuperação;
    // durante a recuperação e nos outros tipos, o dano recebido é integral.
    this.hp-=this.kind==='armored'&&this.phase!=='recover'?damage*.3:damage;
    // Os prazos de brilho, interrupção e reação visual usam o relógio da cena.
    // Para inimigos não blindados, o sinal da posição relativa produz recuo.
    const now=this.scene.time.now;this.flashUntil=now+100;this.staggerUntil=now+90;this.visualHurtAt=now;this.visualHurtUntil=now+240;
    if(this.kind!=='armored')this.setVelocityX(Math.sign(this.x-this.scene.player.x||1)*95);
    this.scene.combatEffects.sparks(this.x,this.y);
    soundEvent(this.scene,'impact',{volume:.6,interval:100});
    // Na derrota, desativa a colisão antes dos efeitos, fragmenta a apresentação
    // quando disponível e destrói a entidade; soundEvent e partículas são efeitos.
    if(this.hp<=0){soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;if(this.motionType===undefined)this.syncPresentation();shatterEnemy(this,ENEMY_MOTION[this.motionType]);this.scene.combatEffects.destruction(this.x,this.y);this.scene.effects.emitParticleAt(this.x,this.y,10);if(this.kind==='armored')this.scene.combatEffects.impact(this.x,this.y,true);this.destroy();}
  }
  // Avança os estados de alerta, perseguição, preparação, ataque e recuperação.
  updateEnemy(now){
    // Não atualiza entidades derrotadas. dx e dy são diferenças em pixels até
    // o jogador; Math.sign extrai a direção e || 1 cobre diferença horizontal zero.
    if(this.dead)return;const p=this.scene.player,dx=p.x-this.x,dy=p.y-this.y,dir=Math.sign(dx)||1;
    this.setFlipX(dir<0);this.setAlpha(now<this.flashUntil ? 0.55 : 1);
    if(now<this.staggerUntil)return;
    // Cada estado encerra sua própria execução com return, impedindo que
    // decisões de perseguição e ataque sejam aplicadas simultaneamente no quadro.
    if(this.phase==='alert'){this.setVelocityX(0);if(now>=this.until)this.phase='chase';return;}
    // Durante a preparação, o inimigo para e sinaliza o ataque antes de executá-lo.
    if(this.phase==='windup'){
      this.setVelocityX(0);this.setTint(0xffd05f);
      if(now>=this.until){
        if(this.kind==='drone'||this.kind==='shooter')this.scene.plasma.enemyShot(this.x,this.y,dx,dy,230);
        else {this.setVelocityX(dir*(this.kind==='armored'?180:210));this.phase='strike';this.until=now+300;return;}
        this.phase='recover';this.until=now+800;this.setTint(0xffffff);
      }return;
    }
    // strike termina no prazo e passa a recover; a duração é maior para o
    // blindado. recover aguarda seu prazo antes de liberar nova perseguição.
    if(this.phase==='strike'){if(now>=this.until){this.phase='recover';this.until=now+(this.kind==='armored'?1100:700);this.setVelocityX(0);this.setTint(this.kind==='armored'?0x79efa7:0xffffff);}return;}
    if(this.phase==='recover'){if(now>=this.until){this.phase='chase';this.until=now+700;this.clearTint();}return;}
    // Cada arquétipo persegue ou mantém distância usando velocidades próprias.
    if(this.kind==='drone'){
      this.body.setAllowGravity(false);this.setVelocity(Phaser.Math.Clamp(dx*.35,-85,85),Phaser.Math.Clamp((p.y-140)-this.y,-70,70));
    }else if(this.kind==='shooter')this.setVelocityX(Math.abs(dx)<230?-dir*55:Math.abs(dx)>360?dir*65:0);
    else this.setVelocityX(dir*(this.kind==='chaser'?120:this.kind==='jumper'?100:65));
    // Inimigos terrestres saltam diante de bloqueios; o saltador também reage à proximidade.
    const blocked=this.body.blocked.left||this.body.blocked.right;
    if(this.kind!=='drone'&&this.body.blocked.down&&now>this.nextJump&&(blocked||(this.kind==='jumper'&&Math.abs(dx)<460))){this.setVelocityY(-420);this.nextJump=now+2100;}
    // Reserva uma janela compartilhada para reduzir ataques simultâneos inevitáveis.
    const ranged=this.kind==='drone'||this.kind==='shooter',reach=ranged||this.kind==='armored'?500:85;
    if(Math.abs(dx)<reach&&Math.abs(dy)<(ranged?500:125)&&now>this.until&&this.scene.director.reserveAttack(now)){
      this.phase='windup';this.until=now+(ranged?700:500);
    }
  }
}

// Mantém o encontro atual, a lista de inimigos e a barreira de avanço.
export default class EncounterDirector {
  // Inicia contadores de onda e cria uma barreira física inicialmente desativada.
  constructor(scene){
    // Guarda dados da fase ou o mapa padrão. index identifica a próxima onda;
    // spawned conta entradas já agendadas e pending conta os callbacks ainda
    // pendentes, inclusive os que podem terminar sem criar inimigo.
    this.scene=scene;this.level=scene.level||ARCADE_LEVEL;this.enemies=[];this.index=0;this.wave=null;this.spawned=0;this.nextAt=0;this.pending=0;this.nextAttackAt=0;
    this.barrier=scene.add.rectangle(0,310,18,620,0x69d3df,.22).setStrokeStyle(2,0x80d7dd,.7).setDepth(2).setVisible(false);
    scene.physics.add.existing(this.barrier,true);this.barrier.body.enable=false;scene.physics.add.collider(scene.player,this.barrier);
  }
  // Limita a frequência de ataques entre inimigos de uma mesma cena.
  reserveAttack(now){if(now<this.nextAttackAt)return false;this.nextAttackAt=now+1000;return true;}
  // Dispara ondas pela posição do jogador, cria inimigos e resolve os contatos.
  update(now){
    // O laço percorre de trás para frente e remove entidades inativas com splice;
    // assim, remover uma posição não desloca os índices ainda não examinados.
    const s=this.scene,p=s.player;for(let i=this.enemies.length-1;i>=0;i--)if(!this.enemies[i].active)this.enemies.splice(i,1);
    // A entrada em uma região inicia a onda e posiciona a barreira adiante.
    if(!this.wave&&this.index<this.level.waves.length&&p.x>=this.level.waves[this.index].at&&now>=this.nextAt){
      this.wave=this.level.waves[this.index];this.spawned=0;this.nextAt=now+500;
      this.barrier.setPosition(Math.min(this.level.width-90,Math.max(this.wave.at+1500,p.x+900)),310).setVisible(true);this.barrier.body.enable=true;this.barrier.body.updateFromGameObject();
    }
    // Limita inimigos simultâneos e sinaliza a posição antes da criação atrasada.
    if(this.wave&&this.spawned<this.wave.types.length&&this.enemies.length+this.pending<this.wave.max&&now>=this.nextAt){
      const type=this.wave.types[this.spawned++];this.pending++;this.nextAt=now+this.wave.interval;
      // Clamp mantém o surgimento dentro dos limites. Se à frente ficar perto
      // demais, tenta 500 pixels atrás; o ternário define altura para tipos aéreos.
      let x=Phaser.Math.Clamp(p.x+500,100,this.level.width-150);if(Math.abs(x-p.x)<350)x=Phaser.Math.Clamp(p.x-500,100,this.level.width-150);
      const y=(type==='drone'||type==='mill_drone'||type==='core_watcher')?390:560;
      const warning=s.add.circle(x,y,18,0xffb65c,.35).setStrokeStyle(3,0xffc36e).setDepth(4);
      s.tweens.add({targets:warning,alpha:.15,scale:1.6,duration:180,yoyo:true,repeat:2});
      // delayedCall agenda a criação 650 ms depois do aviso. O callback destrói
      // o marcador e confirma que o jogador e a cena ainda aceitam o encontro.
      s.time.delayedCall(650,()=>{warning.destroy();this.pending--;if(!p.isDead()&&!s.finished)this.enemies.push(s.createEncounterEnemy?.(type,x,y)??new ArcadeEnemy(s,type,x,y));});
    }
    // A onda termina apenas quando não restam inimigos nem criações pendentes.
    if(this.wave&&this.spawned===this.wave.types.length&&!this.enemies.length&&!this.pending){this.index++;this.wave=null;this.nextAt=now+1200;this.barrier.body.enable=false;this.barrier.setVisible(false);}
    // O Arcade testa sobreposição sem criar um novo corpo. Contato causa dano
    // apenas nos casos previstos, e a hitbox do jogador só é usada se estiver ativa.
    for(const e of this.enemies){e.updateEnemy(now);e.syncPresentation();const canContact=e.kind==='drone'||e.kind==='shooter'||e.phase==='strike';if(canContact&&s.physics.overlap(p,e))p.takeDamage(10,Math.sign(p.x-e.x)||-1);if(p.attackBox.body.enable&&s.physics.overlap(p.attackBox,e))p.hit(e);}
  }
  // Informa se todas as ondas terminaram.
  get complete(){return this.index===this.level.waves.length&&!this.wave;}
}
