import Phaser from 'phaser';
import { button, textStyle } from '../systems/ui.js';

export default class PauseScene extends Phaser.Scene {
  constructor() { super('PauseScene'); }
  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x050e12, 0.88);
    this.add.text(640, 220, 'SISTEMA EM PAUSA', { ...textStyle, fontSize: '44px', color: '#93edb0' }).setOrigin(0.5);
    button(this, 640, 345, 'CONTINUAR', () => this.resumeGame());
    button(this, 640, 420, 'VOLTAR AO MENU', () => { this.scene.stop('GameScene'); this.scene.start('MenuScene'); });
    this.add.text(640, 510, 'ESC para continuar', textStyle).setOrigin(0.5);
    this.input.keyboard.on('keydown-ESC', this.onEscape, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown-ESC', this.onEscape, this));
  }
  onEscape(event) { if (!event.repeat) this.resumeGame(); }
  onPadBack() { this.resumeGame(); }
  resumeGame() {
    // Limpar teclas evita movimento preso se uma tecla for solta durante a pausa.
    this.scene.get('GameScene').input.keyboard.resetKeys();
    this.scene.resume('GameScene');
    this.scene.stop();
  }
}
