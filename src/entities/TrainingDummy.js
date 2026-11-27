import Phaser from 'phaser';

export default class TrainingDummy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'dummy');
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.hp = this.maxHP = 50;
    this.bar = scene.add.graphics().setDepth(5);
    this.label = scene.add.text(x, y - 75, '', { fontFamily: 'monospace', fontSize: '14px', color: '#93edb0' }).setOrigin(0.5).setDepth(5);
    this.updateHealth();
  }
  updateHealth() {
    this.bar.clear().fillStyle(0x18232c).fillRect(this.x - 32, this.y - 59, 64, 7);
    this.bar.fillStyle(0x59b9f8).fillRect(this.x - 32, this.y - 59, 64 * this.hp / this.maxHP, 7);
    this.label.setText(`ALVO ${this.hp}/${this.maxHP}`);
  }
  takeDamage(amount) {
    if (this.hp <= 0 || !Number.isFinite(amount) || amount <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.updateHealth(); this.setTintFill(0x9eeaff);
    const number = this.scene.add.text(this.x, this.y - 35, `-${amount}`, { fontFamily: 'monospace', fontSize: '24px', color: '#b7f4ff' }).setOrigin(0.5).setDepth(6);
    this.scene.tweens.add({ targets: number, y: number.y - 45, alpha: 0, duration: 500, onComplete: () => number.destroy() });
    if (!this.hp) this.breakApart();
    else this.scene.tweens.add({ targets: this, alpha: 0.5, duration: 80, yoyo: true, onComplete: () => this.clearTint() });
  }
  breakApart() {
    this.body.enable = false; this.bar.setVisible(false); this.label.setText('ALVO DESTRUÍDO');
    this.scene.effects.emitParticleAt(this.x,this.y,12);
    this.scene.combatEffects?.wood(this.x,this.y);
    this.scene.tweens.add({ targets: this, alpha: 0, angle: 15, duration: 250, onComplete: () => this.destroy() });
  }
  destroy(fromScene) { this.bar?.destroy(); this.label?.destroy(); super.destroy(fromScene); }
}
