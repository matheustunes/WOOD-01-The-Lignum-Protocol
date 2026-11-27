import {PLAYER} from '../config/gameConfig.js';
export default class PowerUpManager {
  constructor(player) { this.player = player; this.shieldUntil = 0; this.attackUntil = 0; this.upgrades=new Set(); }
  get shield() { return this.player.now < this.shieldUntil; }
  get attack() { return this.player.now < this.attackUntil; }
  get damage() { return PLAYER.damage * (this.attack ? 1.5 : 1); }
  unlock(type) { if (['doubleCut','doubleShot','overcharge'].includes(type)) this.upgrades.add(type); }
  has(type) { return this.upgrades.has(type); }
  apply(type) {
    if (this.player.isDead()) return false;
    if (type === 'repair') this.player.heal(30);
    else if (type === 'shield') this.shieldUntil = this.player.now + 8000;
    else if (type === 'attack') this.attackUntil = this.player.now + 10000;
    else return false;
    return true;
  }
  get label() {
    const seconds = until => Math.max(0, Math.ceil((until - this.player.now) / 1000));
    return `${this.shield ? `ESCUDO ${seconds(this.shieldUntil)}s  ` : ''}${this.attack ? `CORTE+ ${seconds(this.attackUntil)}s` : ''}`;
  }
}
