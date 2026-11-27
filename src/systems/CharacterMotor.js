import Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig.js';
import { MOVEMENT as M } from '../config/characterConfig.js';

export default class CharacterMotor {
  constructor(player) {
    this.player = player; this.direction = 0; this.previousDirection = 0;
    this.dashing = this.sliding = this.wallSliding = false;
    this.dashUntil = this.dashReadyAt = this.wallJumpUntil = this.landUntil = 0;
    this.startRunUntil = this.brakeUntil = this.jumpStartUntil = this.interactUntil = 0;
    this.lastGrounded = -Infinity; this.jumpPendingUntil = -Infinity;
    this.wasGrounded = false; this.airDashUsed = false; this.jumpCut = true;
    this.jumpKeys = [player.keys.jump, player.keys.up, player.arrows.up];
    this.dashKeys = [player.keys.dash, player.keys.shift];
  }
  canStand() {
    const p = this.player, b = p.body;
    const left = b.left + 1, right = b.right - 1, top = b.bottom - 76, bottom = b.bottom - 1;
    const overlaps = other => other !== b && other.enable && left < other.right && right > other.left && top < other.bottom && bottom > other.top;
    for (const other of p.scene.physics.world.staticBodies.entries) if (overlaps(other)) return false;
    for (const other of p.scene.physics.world.bodies.entries) if (other.immovable && overlaps(other)) return false;
    return true;
  }
  setSliding(value) {
    if (value === this.sliding) return;
    this.sliding = value;
    const b = this.player.body;
    const bottom=b.bottom, oldY=b.position.y;
    b.setSize(36, value ? M.slideHeight : 76, false).setOffset(14, value ? 80 - M.slideHeight : 4);
    // A mudança de offset não é movimento: ajustar também os históricos do Arcade.
    b.position.y=bottom-b.height;
    const shift=b.position.y-oldY;
    b.prev.y+=shift;b.prevFrame.y+=shift;b.autoFrame.y+=shift;b.updateCenter();
  }
  wallDirection() {
    const b = this.player.body;
    const side = b.blocked.left ? -1 : b.blocked.right ? 1 : 0;
    if (!side) return 0;
    for (const wall of this.player.scene.physics.world.staticBodies.entries) {
      if (!wall.enable || wall.height < 120 || b.bottom <= wall.top + 20 || b.top >= wall.bottom - 20) continue;
      const distance = side < 0 ? Math.abs(b.left - wall.right) : Math.abs(b.right - wall.left);
      if (distance < 5) return side;
    }
    return 0;
  }
  stopDash() {
    if (!this.dashing) return;
    this.dashing = false;
    this.player.body.setAllowGravity(true);
    this.player.setDragX(M.drag);
    this.player.setMaxVelocity(PLAYER.speed, M.maxFall);
    this.player.setVelocityX(Phaser.Math.Clamp(this.player.body.velocity.x, -PLAYER.speed, PLAYER.speed));
  }
  cancel() { this.stopDash(); this.wallSliding = false; this.jumpPendingUntil = -Infinity; }
  reset() {
    this.cancel(); if (this.sliding && this.canStand()) this.setSliding(false);
    this.airDashUsed = false; this.lastGrounded = -Infinity; this.wasGrounded = false;
    this.landUntil = this.wallJumpUntil = this.interactUntil = 0;
  }
  jump(wall) {
    const p = this.player, now = p.now;
    if (this.sliding) { if (!this.canStand()) return false; this.setSliding(false); }
    if (wall) {
      p.setDragX(0).setMaxVelocity(M.wallJumpSpeed, M.maxFall).setVelocity(-wall * M.wallJumpSpeed, -PLAYER.jumpSpeed);
      p.facing = -wall; p.jumps = 1; this.wallJumpUntil = now + M.wallJumpLock;
    } else {
      const first = p.body.blocked.down || now - this.lastGrounded <= M.coyoteTime;
      if (!first && p.jumps >= PLAYER.maxJumps) return false;
      p.jumps = first ? 1 : p.jumps + 1;
      p.setVelocityY(-PLAYER.jumpSpeed);
      if (p.jumps === 2) p.scene.combatEffects?.doubleJump(p.x, p.body.bottom);
    }
    this.jumpPendingUntil = -Infinity; this.lastGrounded = -Infinity;
    this.jumpCut = false; this.jumpStartUntil = now + 100;
    p.visual.jumpRestart = true; return true;
  }
  update() {
    const p = this.player, now = p.now, b = p.body;
    let pressed = null;
    for (const key of this.jumpKeys) if (Phaser.Input.Keyboard.JustDown(key)) pressed = key;
    if(p.inputActions.just('jump'))pressed={get isUp(){return !p.inputActions.down('jump');}};
    let dash = false;
    for (const key of this.dashKeys) if (Phaser.Input.Keyboard.JustDown(key)) dash = true;
    dash ||= p.inputActions.just('dash');
    this.direction = Number(p.keys.right.isDown || p.arrows.right.isDown || p.inputActions.down('right')) - Number(p.keys.left.isDown || p.arrows.left.isDown || p.inputActions.down('left'));
    const grounded = b.blocked.down;
    if (grounded) {
      p.jumps = 0; this.lastGrounded = now; this.airDashUsed = false;
      if (!this.wasGrounded) this.landUntil = now + M.landDuration;
    } else if (now - this.lastGrounded > M.coyoteTime && p.jumps === 0) p.jumps = 1;
    this.wasGrounded = grounded;
    if (pressed) { this.jumpPendingUntil = now + M.jumpBuffer; this.jumpKey = pressed; }
    this.wallSliding = false;
    if (p.isDead() || now < p.hurtUntil) { this.cancel(); p.setAccelerationX(0); return; }
    if (this.dashing && (now >= this.dashUntil || b.blocked.left || b.blocked.right)) this.stopDash();
    if (dash && !this.dashing && !this.sliding && !p.combo.active && now >= this.dashReadyAt && (grounded || !this.airDashUsed)) {
      this.dashing = true; this.dashUntil = now + M.dashDuration; this.dashReadyAt = now + M.dashCooldown;
      this.dashDirection = this.direction || p.facing; this.airDashUsed = !grounded;
      p.facing = this.dashDirection; b.setAllowGravity(false);p.setMaxVelocity(M.dashSpeed,M.maxFall);
    }
    if (this.dashing) { p.setDragX(0).setAccelerationX(0).setVelocity(this.dashDirection * M.dashSpeed,0); return; }
    const crouch = p.keys.slide.isDown || p.inputActions.down('slide');
    if (!this.sliding && grounded && crouch && this.direction && !p.combo.active) {
      this.setSliding(true); this.slideUntil = now + M.slideDuration; this.slideDirection = this.direction;
      p.setVelocityX(this.slideDirection * M.slideSpeed);
    }
    if (this.sliding && !crouch && now >= this.slideUntil && this.canStand()) this.setSliding(false);
    const wall = !grounded ? this.wallDirection() : 0;
    if (now <= this.jumpPendingUntil) this.jump(wall);
    if (!this.jumpCut && this.jumpKey?.isUp) {
      if (b.velocity.y < M.jumpCutLimit) p.setVelocityY(b.velocity.y * M.jumpCut);
      this.jumpCut = true;
    }
    this.wallSliding = Boolean(wall && this.direction === wall && b.velocity.y > 0 && now >= this.wallJumpUntil);
    if (this.wallSliding) p.setVelocityY(Math.min(b.velocity.y, M.wallSlideSpeed));
    if (now < this.wallJumpUntil) { p.setAccelerationX(0); return; }
    const maximum = this.sliding ? (now < this.slideUntil ? M.slideSpeed : M.crawlSpeed) : PLAYER.speed;
    p.setMaxVelocity(maximum, M.maxFall).setDragX(M.drag);
    if (this.sliding && now < this.slideUntil) p.setAccelerationX(0).setVelocityX(this.slideDirection * maximum);
    else {
      const reverse = this.direction && Math.sign(b.velocity.x) === -this.direction && Math.abs(b.velocity.x) > 50;
      if ((reverse && this.previousDirection !== this.direction) || (!this.direction && this.previousDirection && Math.abs(b.velocity.x) > 100)) this.brakeUntil = now + M.brakeDuration;
      if (this.direction && !this.previousDirection && Math.abs(b.velocity.x) < 20) this.startRunUntil = now + M.startRunDuration;
      p.setAccelerationX(this.direction * (reverse ? M.braking : M.acceleration) * (p.combo.active ? .8 : 1));
    }
    if (this.direction && !p.combo.active) p.facing = this.direction;
    this.previousDirection = this.direction;
  }
}
