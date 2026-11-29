/* Gerencia disparos aliados e hostis nas cenas de ação. O arquivo reutiliza
 * sprites e corpos Arcade, calcula a direção de cada projétil e consulta as
 * entidades da cena para aplicar dano ou devolver o projétil ao conjunto. */
import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';

// Conjuntos de tamanho fixo limitam corpos e objetos visuais durante disparos repetidos.
// A classe é um componente composto pela cena, não uma subclasse do Phaser.
// Seus grupos pertencem ao sistema de física da cena recebida no construtor.
export default class ArcadeProjectiles {
  // Chamado ao criar a instância. scene fornece o jogador, o mundo Arcade e
  // os componentes de combate; this guarda essas referências e o próximo
  // instante permitido para disparar. readyAt é comparado ao relógio do jogador.
  constructor(scene) {
    this.scene=scene;this.player=scene.player;this.readyAt=0;
    // physics.add.group cria grupos de corpos Arcade. allowGravity:false impede
    // que a gravidade do cenário curve os disparos; maxSize limita cada conjunto.
    this.friendly=scene.physics.add.group({allowGravity:false,maxSize:42});
    this.hostile=scene.physics.add.group({allowGravity:false,maxSize:32});
    // Cada par contém um grupo e sua capacidade. A desestruturação extrai os
    // dois valores; o laço interno cria objetos antecipadamente fora da tela e
    // desativa visualização e corpo até que um disparo os reutilize.
    for(const [group,count] of [[this.friendly,42],[this.hostile,32]]) for(let i=0;i<count;i++){
      const shot=group.create(-100,-100,'plasma-bolt');shot.setActive(false).setVisible(false);shot.body.enable=false;
    }
    // collider registra uma verificação de colisão entre cada grupo e o chão.
    // A arrow function é um callback executado pelo Phaser ao detectar contato;
    // ela encaminha o projétil atingido a hitTerrain.
    for(const group of [this.friendly,this.hostile])scene.physics.add.collider(group,scene.ground,shot=>this.hitTerrain(shot));
  }
  // Recebe grupo, posição em pixels, componentes de velocidade, cor e dano.
  // Retorna false se todos estiverem ativos; caso contrário, reativa um objeto
  // livre, registra sua origem e devolve true. A velocidade Arcade é por segundo.
  obtain(group,x,y,vx,vy,color,damage) {
    // getFirstDead(false) busca um objeto inativo sem criar outro. enableBody
    // reposiciona e reativa corpo e apresentação; atan2 calcula o ângulo a partir
    // de vy e vx para orientar o desenho na mesma direção do movimento.
    const shot=group.getFirstDead(false);if(!shot)return false;
    shot.enableBody(true,x,y,true,true).setTint(color).setDisplaySize(14,10).setRotation(Math.atan2(vy,vx)).setDepth(5);
    shot.body.setAllowGravity(false);shot.setVelocity(vx,vy);shot.startX=x;shot.startY=y;shot.damage=damage;return true;
  }
  // Recebe um projétil e o desativa para que possa ser usado novamente. Os dois
  // argumentos true de disableBody também desativam e escondem o objeto visual.
  recycle(shot) {if(shot.active)shot.disableBody(true,true);}
  // Chamado no contato com o cenário. Ignora projéteis já desativados e cria
  // faíscas antes de reciclá-los, evitando mantê-los ativos após a colisão.
  hitTerrain(shot) {if(!shot.active)return;this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);}
  // Chamado para tentar disparar pelo jogador. O retorno booleano informa se
  // houve disparo; condições de dano, movimento ou cooldown podem recusá-lo.
  fire() {
    const p=this.player,s=this.scene;
    if(p.isDead()||p.now<p.hurtUntil||p.motor.dashing||p.motor.sliding||p.now<this.readyAt)return false;
    // Cada ternário converte a direção pressionada em 1 ou 0. Subtrair esquerda
    // de direita produz -1, 0 ou 1. Com mira ativa, Vector2 aponta para cima e
    // combina esse resultado com a horizontal; normalize ajusta o comprimento.
    const horizontal=(p.keys.right.isDown||p.arrows.right.isDown||p.inputActions.down('right')?1:0)-(p.keys.left.isDown||p.arrows.left.isDown||p.inputActions.down('left')?1:0);
    const aim=(s.aimKey.isDown||p.inputActions.down('aim'))?new Phaser.Math.Vector2(horizontal,-1).normalize():new Phaser.Math.Vector2(p.facing,0);
    // O espalhamento escolhe três ângulos ou apenas zero. Se o disparo duplo
    // estiver ativo, flatMap cria duas variações próximas de cada ângulo base.
    const base=s.weapon.spread?[-.22,0,.22]:[0];
    const angles=s.weapon.double?base.flatMap(angle=>[angle-.06,angle+.06]):base;
    // countActive(false) conta objetos inativos; o disparo só prossegue quando
    // há capacidade para todos os ângulos, evitando executar uma rajada parcial.
    if(this.friendly.countActive(false)<angles.length)return false;
    // O próximo instante usa 90 ms com tiro rápido ou 155 ms sem ele. O som é
    // solicitado com intervalo mínimo e volume próprios pelo gerenciador de áudio.
    this.readyAt=p.now+(p.now<s.weapon.rapidUntil?90:155);soundEvent(s,'plasma',{interval:90,volume:.7});
    // Para cada ângulo, clone preserva o vetor original, rotate gira em radianos
    // e scale define velocidade 760. A origem fica deslocada do centro do corpo.
    for(const angle of angles){const v=aim.clone().rotate(angle).scale(760);this.obtain(this.friendly,p.body.center.x+aim.x*30,p.body.center.y+aim.y*30,v.x,v.y,0x7de9ff,18);}
    s.recoilUntil=p.now+90;s.combatEffects.muzzle(p.body.center.x+aim.x*28,p.body.center.y+aim.y*28);return true;
  }
  // Recebe origem, diferença até o alvo e velocidade opcional. Normalizar e
  // multiplicar pelo valor escolhido produz as componentes do disparo inimigo.
  enemyShot(x,y,dx,dy,speed=250) {const v=new Phaser.Math.Vector2(dx,dy).normalize().scale(speed);return this.obtain(this.hostile,x,y,v.x,v.y,0xffae68,10);}
  // Chamado pela cena durante o jogo. Percorre projéteis ativos, limita alcance
  // e usa overlap do Arcade para detectar contato sem separar fisicamente corpos.
  update() {
    for(const shot of this.friendly.getChildren())if(shot.active){
      // hypot calcula a distância euclidiana entre posição atual e origem; acima
      // de 850 pixels o projétil aliado é reciclado e o laço segue ao próximo.
      if(Math.hypot(shot.x-shot.startX,shot.y-shot.startY)>850){this.recycle(shot);continue;}
      const targets=this.scene.director.enemies;
      // Cada inimigo ativo é candidato ao contato. Ao encontrar o primeiro,
      // aplica dano, gera faíscas e interrompe a busca para não repetir o impacto.
      for(const enemy of targets)if(enemy.active&&this.scene.physics.overlap(shot,enemy)){enemy.takeDamage(shot.damage);this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);break;}
      const boss=this.scene.boss;if(shot.active&&boss?.active&&this.scene.physics.overlap(shot,boss)){boss.takeDamage(shot.damage);this.scene.combatEffects.sparks(shot.x,shot.y);this.recycle(shot);}
    }
    // Disparos hostis usam alcance de 1000 pixels. Ao tocar o jogador, o sinal
    // da diferença horizontal determina o lado do impacto; zero usa -1.
    for(const shot of this.hostile.getChildren())if(shot.active){
      if(Math.hypot(shot.x-shot.startX,shot.y-shot.startY)>1000){this.recycle(shot);continue;}
      if(this.scene.physics.overlap(shot,this.player)){this.player.takeDamage(shot.damage,Math.sign(this.player.x-shot.x)||-1);this.recycle(shot);}
    }
  }
}
