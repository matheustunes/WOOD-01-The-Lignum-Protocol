import { COMBO, COMBO_STEPS } from '../config/characterConfig.js';

export default class ComboController {
  constructor(player) {
    this.player = player; this.index = 0; this.active = false; this.queued = false;
    this.startedAt = this.endsAt = this.chainUntil = this.readyAt = 0; this.serial = 0;
  }
  get step() { return COMBO_STEPS[Math.max(0, this.index - 1)]; }
  // Combat timing is independent of the displayed sprite or its playback rate.
  get hitFrame() { return Math.min(5, Math.floor(Math.max(0, this.player.now-this.startedAt)*6/this.step.duration)); }
  get hitActive() { return this.active && this.player.now < this.endsAt && this.step.activeFrames.includes(this.hitFrame); }
  press() {
    const p = this.player, now = p.now;
    if (p.isDead() || now < p.hurtUntil || p.motor.dashing || p.motor.sliding || !p.scene.scene.isActive()) return false;
    if (this.active) {
      if (this.index < 3 && now >= this.startedAt + this.step.chainOpen && now <= this.endsAt) {
        this.queued = true; return true;
      }
      return false;
    }
    if (this.index > 0 && this.index < 3 && now <= this.chainUntil) return this.begin(this.index + 1);
    if (now < this.readyAt) return false;
    return this.begin(1);
  }
  begin(index) {
    const p = this.player;
    this.index = index; this.active = true; this.queued = false; this.serial++;
    this.startedAt = p.now; this.endsAt = p.now + this.step.duration;
    this.readyAt = Math.max(this.readyAt, p.now + COMBO.firstCooldown);
    p.attackFacing = p.facing; p.hitTargets.clear(); p.secondHitTargets.clear(); p.overchargedAttack=false; p.attackBox.body.enable = false;
    return true;
  }
  update() {
    if (!this.active) {
      if (this.player.now > this.chainUntil) this.index = 0;
      return;
    }
    if (this.player.now < this.endsAt) return;
    this.active = false; this.player.disableAttackBox();
    if (this.index === 3) {
      this.readyAt = this.player.now + COMBO.finisherCooldown;
      this.chainUntil = 0;
    } else {
      this.chainUntil = this.player.now + COMBO.chainGrace;
      if (this.queued) this.begin(this.index + 1);
    }
  }
  cancel() {
    this.active = false; this.queued = false; this.index = 0; this.chainUntil = 0;
    this.readyAt = Math.max(this.readyAt, this.player.now + 180);
    this.player.disableAttackBox();
  }
}
