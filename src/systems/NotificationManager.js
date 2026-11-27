import {soundEvent} from './AudioManager.js';
import {drawInterfaceFrame,voiceKind} from './InterfaceSkin.js';
// Um único Text reutilizado. Fades pelo delta da cena: sem timers ou tweens extras.
export default class NotificationManager {
  constructor(scene) {
    this.scene = scene; this.now = 0; this.active = null; this.queue = []; this.history = new Map();
    this.frame = scene.add.graphics().setScrollFactor(0).setDepth(19).setVisible(false);
    this.text = scene.add.text(36, 688, '', {
      fontFamily: 'monospace', fontSize: '16px', color: '#c7ece2',
      wordWrap: { width: 820 },
    }).setOrigin(0, 1).setScrollFactor(0).setDepth(20).setVisible(false);
  }
  show(text, { important = false, duration = 2500, cooldown = 6000 } = {}) {
    if (!text?.trim()) return false;
    const key = text.trim().replace(/\s+/g, ' ');
    if (this.active?.key === key || this.queue.some(item => item.key === key)) return false;
    if (this.now - (this.history.get(key) ?? -Infinity) < cooldown) return false;
    const item = { key, text: key.length > 150 ? `${key.slice(0, 147)}…` : key, important, duration: Math.max(600, duration), elapsed: 0, expires: this.now + 8000 };
    if (!this.active || (important && !this.active.important)) this.present(item);
    else if (this.queue.length < 3) important ? this.queue.unshift(item) : this.queue.push(item);
    else return false;
    this.history.set(key, this.now);
    if (this.history.size > 64) this.history.delete(this.history.keys().next().value);
    return true;
  }
  present(item) {
    soundEvent(this.scene,'notice',{interval:1200,volume:.55});
    this.active = item;
    this.text.setText(item.text).setColor(item.important ? '#b8f5c9' : '#c7ece2').setAlpha(0);
    this.frame.setPosition(24,680-this.text.height);
    drawInterfaceFrame(this.frame,Math.min(844,this.text.width+24),this.text.height+24,voiceKind(item.text));
  }
  update(delta, dialogueOpen = false) {
    this.now += delta;
    if (this.active && !dialogueOpen) {
      this.active.elapsed += delta;
      if (this.active.elapsed >= this.active.duration) this.active = null;
    }
    while (!this.active && this.queue.length) {
      const item = this.queue.shift();
      if (item.expires > this.now) this.present(item);
    }
    this.text.setVisible(Boolean(this.active) && !dialogueOpen);
    this.frame.setVisible(Boolean(this.active) && !dialogueOpen);
    if (this.active && !dialogueOpen) {
      const { elapsed, duration } = this.active;
      const alpha = Math.max(0, Math.min(1, elapsed / 180, (duration - elapsed) / 240));
      this.text.setAlpha(alpha * alpha * (3 - 2 * alpha));
      this.frame.setAlpha(this.text.alpha);
    }
  }
  destroy() { this.active = null; this.queue.length = 0; this.history.clear(); }
}
