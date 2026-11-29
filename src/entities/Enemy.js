/* Inimigos de patrulha da floresta original. Os tipos robot e drone compartilham
 * a classe, mas diferem em gravidade, animação, vida e movimentação vertical. */
import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';

// Robô e drone compartilham a estrutura de vida e patrulha; não há comportamento de chefe.
// extends herda comportamento de Sprite com corpo Arcade. Esta classe acrescenta
// regras específicas de patrulha, detecção, dano e recompensa de pontuação.
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  // scene é a cena que possuirá o objeto; data contém posição, tipo, limites e id.
  // super inicializa o Sprite herdado e os dois add.existing registram apresentação
  // e corpo físico. this refere-se a este inimigo, não à classe compartilhada.
  constructor(scene, data) {
    super(scene, data.x, data.y, data.type);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // O ternário concede 20 de vida ao drone e 40 ao robô. direction usa sinal
    // para o sentido horizontal, dead impede novas ações e hitUntil guarda um prazo.
    this.patrolData=data;this.hp=data.type==='drone'?20:40;this.direction=1;this.dead=false;this.hitUntil=0;this.setDepth(2);
    // O Arcade aplica gravidade apenas ao robô. setMaxVelocity limita velocidade
    // horizontal e vertical, e play inicia a animação correspondente ao tipo.
    this.body.setAllowGravity(data.type!=='drone');this.setMaxVelocity(95,700);
    this.play(data.type==='drone'?'drone-fly':'robot-walk');this.attackPoseUntil=0;
    if(data.type==='robot')scene.physics.add.collider(this,scene.levelManager.platforms);
  }
  // Chamado pelo controlador de inimigos com o jogador e o delta do quadro;
  // este método não usa delta diretamente. Cada chamada avalia as posições atuais
  // e aplica velocidades ao corpo que o Arcade integra ao longo do tempo.
  update(player,delta) {
    if(this.dead)return;
    // Math.abs calcula distância sem sinal. Fora de 900 pixels na horizontal ou
    // 650 na vertical, o corpo é parado e a atualização retorna mais cedo.
    const relevant=Math.abs(player.x-this.x)<900&&Math.abs(player.y-this.y)<650;
    if(!relevant){this.setVelocity(0);return;}
    // Dentro de 240 por 180 pixels, o inimigo volta-se para o jogador. Math.sign
    // indica esquerda ou direita; || preserva a direção se ambos tiverem o mesmo x.
    const detected=Math.abs(player.x-this.x)<240&&Math.abs(player.y-this.y)<180;
    if(detected)this.direction=Math.sign(player.x-this.x)||this.direction;
    // Os extremos do mapa invertem o sentido. O ternário aumenta a velocidade
    // de 45 para 85 quando o jogador está detectado; valores negativos movem à esquerda.
    if(this.x>=this.patrolData.max)this.direction=-1;
    if(this.x<=this.patrolData.min)this.direction=1;
    const vx=this.direction*(detected?85:45);
    this.setVelocityX(vx).setFlipX(vx<0);
    // Clamp limita a perseguição vertical a -65..65. Em patrulha, sin usa o
    // relógio em milissegundos para criar oscilação; as condições seguintes
    // ainda corrigem a altitude se ela se afastar dos limites definidos.
    if(this.patrolData.type==='drone')this.setVelocityY(detected?Phaser.Math.Clamp(player.y-this.y,-65,65):Math.sin(player.now/700)*22);
    if(this.y<this.patrolData.y-100)this.setVelocityY(35);
    if(this.patrolData.type==='drone'&&this.y>this.patrolData.y+130)this.setVelocityY(-35);
    if(this.scene.player.now>=this.hitUntil)this.clearTint();
    // Escolhe a pose de ataque enquanto seu prazo não expira. currentAnim?.key
    // evita reiniciar a mesma animação a cada quadro e tolera ausência de animação.
    if(this.patrolData.type==='robot'){
      const animation=player.now<this.attackPoseUntil?'robot-attack':'robot-walk';
      if(this.anims.currentAnim?.key!==animation)this.play(animation);
    }
  }
  // amount é o dano recebido. O método ignora inimigos derrotados, valores
  // não finitos ou não positivos, evitando subtrair entradas inválidas da vida.
  takeDamage(amount) {
    if(this.dead||!Number.isFinite(amount)||amount<=0)return;
    // Math.max limita a vida inferiormente a zero. O prazo de 120 ms controla
    // o realce temporário; a função de áudio aplica as opções de som informadas.
    soundEvent(this.scene,'impact',{volume:.6,interval:100});this.hp=Math.max(0,this.hp-amount);this.hitUntil=this.scene.player.now+120;this.setTintFill(0xa2efff);
    // Com vida zero, desativa o corpo antes do efeito de saída, soma pontos e
    // informa a missão. tween interpola alpha e ângulo por 220 ms; onComplete
    // é um callback que destrói o objeto apenas quando a transição termina.
    if(!this.hp){
      soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;this.scene.score+=this.patrolData.type==='drone'?150:100;
      this.scene.missions.updateProgress('machines',this.patrolData.id);this.scene.effects.emitParticleAt(this.x,this.y,12);
      this.scene.tweens.add({targets:this,alpha:0,angle:20,duration:220,onComplete:()=>this.destroy()});
    }
  }
}

