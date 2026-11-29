/* Coordena transmissões por posição e registros opcionais da floresta original.
 * A exibição de páginas pertence a DialogueManager; notificações usam outro sistema. */
import Phaser from 'phaser';
import { LIGNUM_MESSAGES, RECORDS } from '../config/StoryData.js';
import {inputDevice} from './WoodInput.js';

// Mantém um conjunto de gatilhos já exibidos e elementos de cada registro.
export default class StoryManager {
  // Recebe a cena, o jogador e o gerenciador de diálogo. map cria os marcadores
  // visuais a partir do catálogo e preserva os dados de cada registro via spread.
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
  // Chamado pela cena. JustDown detecta novo E e a ação compartilhada permite
  // interação por controle; nenhum gatilho é processado se o jogador estiver morto.
  update() {
    const read = Phaser.Input.Keyboard.JustDown(this.readKey)||this.player.inputActions.just('interact');
    if (this.player.isDead()) return;
    // Cada transmissão só ocorre uma vez quando x entra no intervalo [from,to].
    // Set.has testa o identificador e add o registra antes da notificação.
    for (const trigger of LIGNUM_MESSAGES) {
      if (this.player.x >= trigger.from && this.player.x <= trigger.to && !this.triggered.has(trigger.id)) {
        this.triggered.add(trigger.id);
        this.notifications.show(`LIGNUM • ${trigger.text}`);
      }
    }
    // Calcula proximidade horizontal e vertical com Math.abs. some procura
    // outra interação próxima para evitar exibir duas dicas sobrepostas.
    for (const record of this.records) {
      const near = Math.abs(this.player.x - record.x) < 75 && Math.abs(this.player.body.bottom - record.y) < 60;
      const occupied = this.scene.interactions.interactives.some(object => object.isNear(this.player));
      const hint = near && !occupied ? `${inputDevice.current==='xbox'?'B':'E'} — Ler` : '';
      if (record.hint.text !== hint) record.hint.setText(hint);
      // Somente proximidade, ausência de outra interação e comando novo abrem o
      // registro. A moldura muda de cor e DialogueManager recebe texto e duração.
      if (near && !occupied && read) {
        record.read = true; record.marker.setStrokeStyle(2, 0x93edb0);
        this.dialogue.show({ id: record.id, speaker: record.name, text: record.text, duration: 11000 });
      }
    }
  }
}
