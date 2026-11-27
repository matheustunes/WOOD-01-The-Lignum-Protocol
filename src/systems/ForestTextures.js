// Assets procedurais provisórios. Futuras texturas PNG podem conservar estas chaves.
export function createForestTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const r = (c, x, y, w, h) => g.fillStyle(c).fillRect(x, y, w, h);
  r(0x775031, 0, 0, 96, 32); r(0xb5834e, 0, 0, 96, 5);
  r(0x3e3027, 0, 28, 96, 4);
  for (let x = 0; x < 96; x += 24) { r(0x3c3026, x, 5, 2, 23); r(0x687b80, x + 4, 8, 3, 3); }
  g.lineStyle(1, 0x9b7043).lineBetween(5, 17, 89, 17).lineBetween(7, 23, 75, 23);
  g.generateTexture('forest-wood', 96, 32); g.clear();
  r(0x29352c, 0, 0, 96, 72); r(0x426344, 0, 0, 96, 7); r(0x96ac61, 0, 0, 96, 2);
  r(0x624732, 0, 9, 96, 22); r(0x342e26, 0, 31, 96, 41);
  for (let i = 0; i < 18; i++) r(i % 3 ? 0x584535 : 0x1b2827, (i * 23) % 94, 15 + (i * 13) % 52, 4 + i % 6, 3);
  g.generateTexture('forest-ground', 96, 72); g.clear();
  r(0x6b4a31, 0, 0, 96, 64);
  for (let x = 3; x < 96; x += 16) { r(0x94653c, x, 3, 12, 58); r(0xb48550, x + 1, 5, 2, 50); }
  r(0x34474d, 0, 4, 96, 8); r(0x34474d, 0, 50, 96, 8);
  for (let x = 7; x < 96; x += 20) { r(0xa0afb0, x, 6, 3, 3); r(0xa0afb0, x, 52, 3, 3); }
  r(0xe59440, 0, 0, 96, 3);
  g.generateTexture('forest-crate', 96, 64); g.destroy();
}
