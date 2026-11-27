import Phaser from 'phaser';
import { LIGNUM_MESSAGES, RECORDS } from '../config/StoryData.js';
import {inputDevice} from './WoodInput.js';

export default class StoryManager {
  constructor(scene, player, dialogue) {
    this.scene = scene; this.player = player; this.dialogue = dialogue; this.triggered = new Set();
    this.notifications = scene.notifications;
    this.readKey = scene.input.keyboard.addKey('E');
    // Registros são objetos visuais, sem física ou obstáculos adicionais.
    this.records = RECORDS.map(data => {
      const marker = scene.add.rectangle(data.x, data.y - 22, 18, 32, 0x344e5c).setStrokeStyle(2, 0x73d9ee).setDepth(2);
      const icon = scene.add.text(data.x, data.y - 24, '≡', { fontFamily: 'monospace', fontSize: '19px', color: '#b7f4ff' }).setOrigin(0.5).setDepth(2);
      const hint = scene.add.text(data.x, data.y - 54, '', { fontFamily: 'monospace', fontSize: '13px', color: '#b7f4ff', backgroundColor: '#10272e', padding: { x: 5, y: 4 } }).setOrigin(0.5).setDepth(4);
      return { ...data, marker, icon, hint, read: false };
    });
  }
  update() {
    const read = Phaser.Input.Keyboard.JustDown(this.readKey)||this.player.inputActions.just('interact');
    if (this.player.isDead()) return;
    for (const trigger of LIGNUM_MESSAGES) {
      if (this.player.x >= trigger.from && this.player.x <= trigger.to && !this.triggered.has(trigger.id)) {
        this.triggered.add(trigger.id);
        this.notifications.show(`LIGNUM • ${trigger.text}`);
      }
    }
    for (const record of this.records) {
      const near = Math.abs(this.player.x - record.x) < 75 && Math.abs(this.player.body.bottom - record.y) < 60;
      const occupied = this.scene.interactions.interactives.some(object => object.isNear(this.player));
      const hint = near && !occupied ? `${inputDevice.current==='xbox'?'B':'E'} — Ler` : '';
      if (record.hint.text !== hint) record.hint.setText(hint);
      if (near && !occupied && read) {
        record.read = true; record.marker.setStrokeStyle(2, 0x93edb0);
        this.dialogue.show({ id: record.id, speaker: record.name, text: record.text, duration: 11000 });
      }
    }
  }
}
