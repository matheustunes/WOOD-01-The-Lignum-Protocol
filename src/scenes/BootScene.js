import Phaser from 'phaser';
import AudioManager from '../systems/AudioManager.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }
  create() {
    this.registry.set('audioManager', new AudioManager(this.game));
    this.scene.start('PreloadScene');
  }
}
