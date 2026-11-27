import Phaser from 'phaser';
import { button, panelBackground, textStyle } from '../systems/ui.js';

// Dano letal e quedas sem HP chegam aqui; retry cria uma partida nova sem intro.
export default class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOverScene'); }
  onPadBack() { this.scene.start('MenuScene'); }
  create() {
    panelBackground(this);
    this.add.text(640, 250, 'CONEXÃO PERDIDA', { ...textStyle, fontSize: '44px' }).setOrigin(0.5);
    button(this, 640, 380, 'TENTAR NOVAMENTE', () => this.scene.start('GameScene'));
    button(this, 640, 460, 'VOLTAR AO MENU', () => this.scene.start('MenuScene'));
  }
}
