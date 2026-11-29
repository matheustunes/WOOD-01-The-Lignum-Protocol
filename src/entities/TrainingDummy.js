/* Alvo de treinamento com corpo estático do Arcade, barra de vida e retorno
 * visual ao sofrer dano. Ele não implementa movimentação nem ataque próprio. */
import Phaser from 'phaser';

// extends reaproveita Sprite do Phaser. A classe acrescenta vida e efeitos,
// enquanto a cena continua responsável pelo mundo físico e pelos demais objetos.
export default class TrainingDummy extends Phaser.Physics.Arcade.Sprite {
  // scene é a cena proprietária; x e y são coordenadas em pixels no mundo.
  // super inicializa o sprite herdado com a textura dummy; add.existing o insere
  // na cena e physics.add.existing(..., true) cria um corpo estático Arcade.
  constructor(scene, x, y) {
    super(scene, x, y, 'dummy');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // hp é a vida atual e maxHP conserva o valor de referência para a barra.
    // Graphics e Text são objetos visuais separados; depth controla sobreposição.
    this.hp = this.maxHP = 50;
    this.bar = scene.add.graphics().setDepth(5);
    this.label = scene.add.text(x, y - 75, '', { fontFamily: 'monospace', fontSize: '14px', color: '#93edb0' }).setOrigin(0.5).setDepth(5);
    this.updateHealth();
  }
  // Redesenha a barra e o texto após a criação ou mudança de vida. clear remove
  // comandos anteriores; 64 * hp / maxHP calcula a largura proporcional à vida.
  updateHealth() {
    this.bar.clear().fillStyle(0x18232c).fillRect(this.x - 32, this.y - 59, 64, 7);
    this.bar.fillStyle(0x59b9f8).fillRect(this.x - 32, this.y - 59, 64 * this.hp / this.maxHP, 7);
    this.label.setText(`ALVO ${this.hp}/${this.maxHP}`);
  }
  // amount representa o dano recebido. Número não finito, zero ou negativo e
  // alvo já destruído encerram o método, impedindo cura e efeitos duplicados.
  takeDamage(amount) {
    if (this.hp <= 0 || !Number.isFinite(amount) || amount <= 0) return;
    // Math.max limita a vida a zero. setTintFill destaca o sprite e o texto
    // criado na cena mostra o valor recebido acima do alvo.
    this.hp = Math.max(0, this.hp - amount);
    this.updateHealth(); this.setTintFill(0x9eeaff);
    const number = this.scene.add.text(this.x, this.y - 35, `-${amount}`, { fontFamily: 'monospace', fontSize: '24px', color: '#b7f4ff' }).setOrigin(0.5).setDepth(6);
    // Tween interpola posição e transparência durante 500 ms. onComplete é um
    // callback executado ao fim, quando o texto temporário pode ser destruído.
    this.scene.tweens.add({ targets: number, y: number.y - 45, alpha: 0, duration: 500, onComplete: () => number.destroy() });
    // Zero é tratado como falso por !: nesse caso, inicia a destruição; caso
    // contrário, um tween curto pisca o sprite e remove a cor ao terminar.
    if (!this.hp) this.breakApart();
    else this.scene.tweens.add({ targets: this, alpha: 0.5, duration: 80, yoyo: true, onComplete: () => this.clearTint() });
  }
  // Desabilita a colisão antes da animação de saída, esconde a barra e mantém
  // a mensagem de destruição até o descarte. O encadeamento opcional permite que
  // a cena não possua combatEffects; partículas são solicitadas pelo emissor.
  breakApart() {
    this.body.enable = false; this.bar.setVisible(false); this.label.setText('ALVO DESTRUÍDO');
    this.scene.effects.emitParticleAt(this.x,this.y,12);
    this.scene.combatEffects?.wood(this.x,this.y);
    this.scene.tweens.add({ targets: this, alpha: 0, angle: 15, duration: 250, onComplete: () => this.destroy() });
  }
  // fromScene é repassado ao método herdado do Phaser. As referências visuais
  // criadas fora do sprite são destruídas primeiro; ?. tolera ausência delas.
  destroy(fromScene) { this.bar?.destroy(); this.label?.destroy(); super.destroy(fromScene); }
}
