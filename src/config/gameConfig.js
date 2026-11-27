import Phaser from 'phaser';

export const WIDTH = 1280;
export const HEIGHT = 720;
export const PLAYER = Object.freeze({ speed: 300, acceleration: 1800, drag: 2200, jumpSpeed: 570, maxJumps: 2, maxHP: 100, damage: 20, attackCooldown: 430, reach: 56, invulnerability: 900, hurtDuration: 240, knockback: 250 });
export const COLORS = { background: 0x0b171a, mint: 0x93edb0, wood: 0xa77443 };
export const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.background,
  pixelArt: true,
  input: { gamepad: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 1100 }, debug: false } },
};
