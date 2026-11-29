/* Disparador da floresta original. A cena chama fire por entrada e update
 * para verificar alcance e contato; o grupo de projéteis pertence ao Arcade. */
import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';

// Configuração compartilhada: speed é velocidade horizontal, range alcance em
// pixels, damage dano por impacto, cooldown intervalo em ms e maxActive limite.
export const PLASMA = Object.freeze({speed:650,range:520,damage:15,cooldown:360,maxActive:12});
// Compõe um grupo físico e usa o jogador e os componentes da cena recebidos.
export default class PlasmaWeapon {
  // Registra colisores entre projéteis, plataformas fixas e móveis. O callback
  // recebe o projétil que tocou a superfície e encaminha para impact.
  constructor(scene,player) {
    this.scene=scene;this.player=player;this.readyAt=0;
    this.group=scene.physics.add.group({allowGravity:false,maxSize:PLASMA.maxActive});
    scene.physics.add.collider(this.group,scene.levelManager.platforms,shot=>this.impact(shot));
    scene.moving.forEach(surface=>scene.physics.add.collider(this.group,surface,shot=>this.impact(shot)));
  }
  // Retorna false se o jogador não puder disparar ou não houver capacidade;
  // true indica que a quantidade escolhida foi criada com sucesso pelo fluxo.
  fire() {
    const p=this.player;
    if(p.isDead()||p.now<p.hurtUntil||p.motor.dashing||p.motor.sliding||p.now<this.readyAt)return false;
    // A melhoria doubleShot seleciona dois projéteis; countActive(true) verifica
    // os já ativos para respeitar maxActive antes de criar qualquer um.
    const count=p.powerUps.has('doubleShot')?2:1;
    if(this.group.countActive(true)+count>PLASMA.maxActive)return false;
    // Adiciona cooldown ao relógio do jogador, solicita som e define duração
    // curta do recuo visual. A posição de saída fica à frente conforme facing.
    this.readyAt=p.now+PLASMA.cooldown;this.scene.recoilUntil=p.now+90;soundEvent(this.scene,'plasma',{volume:.7});this.scene.combatEffects?.muzzle(p.body.center.x+p.facing*30,p.body.center.y);
    // Um disparo nasce no centro vertical; dois usam deslocamentos -9 e +9.
    // setVelocityX recebe velocidade com sinal da direção; startX guarda a origem.
    for(let i=0;i<count;i++){
      const shot=this.group.create(p.body.center.x+p.facing*30,p.body.center.y+(count===2?(i?9:-9):0),'plasma-bolt');
      shot.setDisplaySize(18,8).setTint(0x68dfff).setDepth(4);shot.body.setAllowGravity(false);shot.setVelocityX(p.facing*PLASMA.speed);shot.startX=shot.x;
    }
    return true;
  }
  // Ignora objeto já inativo, solicita faíscas e destrói o projétil no impacto.
  impact(shot) { if(!shot.active)return;this.scene.combatEffects.sparks(shot.x,shot.y);shot.destroy(); }
  // Percorre os projéteis ativos a cada atualização da cena. Math.abs mede o
  // deslocamento horizontal; também remove disparos fora dos limites do mundo.
  update() {
    for(const shot of this.group.getChildren()){
      if(!shot.active)continue;
      if(Math.abs(shot.x-shot.startX)>=PLASMA.range||shot.x<0||shot.x>this.scene.physics.world.bounds.width){this.impact(shot);continue;}
      // overlap detecta contato sem separar corpos. Ao atingir inimigo vivo,
      // aplica damage, destrói o projétil e interrompe a busca de outros alvos.
      for(const enemy of this.scene.enemies.items){
        if(enemy.active&&!enemy.dead&&this.scene.physics.overlap(shot,enemy)){enemy.takeDamage(PLASMA.damage);this.impact(shot);break;}
      }
    }
  }
}
