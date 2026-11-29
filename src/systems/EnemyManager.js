/* Cria e atualiza os inimigos da floresta original e verifica contato com
 * o jogador e com sua área de ataque. O comportamento individual está em Enemy. */
import Enemy from '../entities/Enemy.js';
// Componente composto pela cena: guarda jogador e array de entidades, sem ser
// uma subclasse do Phaser. Os corpos pertencem às próprias instâncias Enemy.
export default class EnemyManager {
  // Recebe a cena, dados do mapa e jogador. map executa o callback para cada
  // entrada de enemies e reúne os objetos criados com new em this.items.
  constructor(scene,level,player) {this.scene=scene;this.player=player;this.items=level.enemies.map(data=>new Enemy(scene,data));}
  // Chamado pela cena com delta do quadro. O laço visita o array e encaminha
  // jogador e delta apenas aos inimigos ativos; Enemy decide seu comportamento.
  update(delta) {for(const enemy of this.items)if(enemy.active)enemy.update(this.player,delta);}
  // Examina inimigos ativos, não derrotados e a menos de 180 pixels no eixo x.
  // Math.abs descarta o sentido para calcular a distância horizontal.
  collide() {
    for(const enemy of this.items)if(enemy.active&&!enemy.dead&&Math.abs(enemy.x-this.player.x)<180){
      // Só testa o ataque quando a hitbox está habilitada. overlap verifica
      // interseção Arcade e chama o callback, que delega o impacto ao jogador.
      if(this.player.attackBox.body.enable)this.scene.physics.overlap(this.player.attackBox,enemy,()=>this.player.hit(enemy));
      // No contato com o jogador, o callback tenta aplicar 12 de dano. Math.sign
      // determina o lado relativo; || -1 fornece direção quando a diferença é zero.
      // A pose de ataque só recebe prazo de 300 ms se takeDamage retornar true.
      this.scene.physics.overlap(this.player,enemy,()=>{if(this.player.takeDamage(12,Math.sign(this.player.x-enemy.x)||-1))enemy.attackPoseUntil=this.player.now+300;});
    }
  }
}
