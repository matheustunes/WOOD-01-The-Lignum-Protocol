import Phaser from 'phaser';
import {drawInterfaceFrame,voiceKind} from './InterfaceSkin.js';

function paginate(text) {
  const pages = []; let page = '';
  for (const word of text.split(/\s+/)) {
    if (page && page.length + word.length + 1 > 140) { pages.push(page); page = ''; }
    page += (page ? ' ' : '') + word;
  }
  if (page) pages.push(page);
  return pages;
}

// Registros voluntários em páginas curtas, sem interceptar combate ou movimento.
export default class DialogueManager {
  constructor(scene) {
    this.queue = []; this.active = null; this.remaining = 0;
    this.advanceKey = scene.input.keyboard.addKey('ENTER');
    this.closeKey = scene.input.keyboard.addKey('BACKSPACE');
    this.box = scene.add.container(0, 0).setScrollFactor(0).setDepth(15).setVisible(false);
    this.speaker = scene.add.text(40, 600, '', { fontFamily: 'monospace', fontSize: '14px', color: '#82dcff' });
    this.text = scene.add.text(40, 624, '', { fontFamily: 'monospace', fontSize: '16px', color: '#e2eee6', wordWrap: { width: 836 }, lineSpacing: 2 });
    this.footer = scene.add.text(40, 677, '', { fontFamily: 'monospace', fontSize: '12px', color: '#91b5af' });
    this.closeButton = scene.add.text(884, 598, '×', { fontFamily: 'monospace', fontSize: '22px', color: '#b7dfda' }).setOrigin(1, 0).setScrollFactor(0).setInteractive({ useHandCursor: true });
    this.closeButton.on('pointerdown', () => this.close());
    this.frame = scene.add.graphics().setPosition(24,590);
    this.box.add([
      this.frame,
      this.speaker, this.text, this.footer, this.closeButton,
    ]);
  }
  show(message) {
    if (this.active?.id === message.id || this.queue.some(item => item.id === message.id)) return;
    if (this.queue.length < 2) this.queue.push({ duration: 6500, ...message, pages: paginate(message.text), page: 0 });
    if (!this.active) this.next();
  }
  next() {
    this.active = this.queue.shift() ?? null;
    this.box.setVisible(Boolean(this.active));
    if (!this.active) return;
    drawInterfaceFrame(this.frame,880,106,voiceKind(this.active.speaker));
    this.speaker.setText(this.active.speaker);
    this.speaker.setColor(voiceKind(this.active.speaker) === 'nexus' ? '#ffbd82' : voiceKind(this.active.speaker) === 'wood' ? '#e2bf89' : '#82dcff');
    this.showPage();
  }
  showPage() {
    this.remaining = this.active.duration;
    this.box.setAlpha(0);
    this.text.setText(this.active.pages[this.active.page]);
    this.footer.setText(`${this.active.page + 1}/${this.active.pages.length}  ENTER • AVANÇAR   ⌫ / × • FECHAR`);
  }
  close() {
    this.queue.length = 0; this.active = null; this.remaining = 0; this.box.setVisible(false);
  }
  update(delta) {
    const advance = Phaser.Input.Keyboard.JustDown(this.advanceKey);
    const close = Phaser.Input.Keyboard.JustDown(this.closeKey);
    if (!this.active) return;
    if (close) { this.close(); return; }
    this.remaining -= delta;
    this.box.setAlpha(Math.max(0,Math.min(1,(this.active.duration-this.remaining)/180,this.remaining/240)));
    if (advance || this.remaining <= 0) {
      if (++this.active.page < this.active.pages.length) this.showPage();
      else this.next();
    }
  }
  destroy() { this.queue.length = 0; this.active = null; }
}
