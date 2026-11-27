export const PALETTE = { bark: 0x493b2b, wood: 0x9e7145, steel: 0x465a60, cyan: 0x64dafa, orange: 0xe59748 };

export function drawTree(g, x, base, width, height, distant = false) {
  const top = base - height;
  g.fillStyle(distant ? 0x1d3a36 : 0x3d3d2e).fillRect(x, top, width, height);
  g.fillStyle(distant ? 0x23463b : 0x665038).fillRect(x + width * 0.15, top, width * 0.25, height);
  g.lineStyle(2, distant ? 0x315344 : 0x8a6440, 0.6);
  for (let i = 0; i < 7; i++) {
    const y = top + 30 + i * 70;
    g.lineBetween(x + width * 0.5, y, x + width * 0.5, y + 40).lineBetween(x + width * 0.7, y + 20, x + width * 0.7, y + 63);
  }
  g.fillStyle(distant ? 0x173d32 : 0x244c36).fillEllipse(x + width / 2, top + 15, width * 4, 125);
  g.fillStyle(distant ? 0x204936 : 0x315a3c).fillEllipse(x, top + 5, width * 2.6, 92);
  g.fillStyle(distant ? 0x173d32 : 0x244c36).fillTriangle(x - 30, base, x + 10, base - 85, x + width + 40, base);
  if (!distant) {
    g.fillStyle(0x344b4c).fillRect(x - 3, top + 210, width + 6, 15);
    g.lineStyle(2, 0x50a6b4).lineBetween(x + width * 0.65, top + 215, x + width * 0.65, base - 50);
    g.fillStyle(0x1a333e).fillRect(x + width * 0.65 - 12, base - 110, 24, 40);
    g.fillStyle(PALETTE.cyan).fillRect(x + width * 0.65 - 7, base - 104, 14, 5);
  }
}

export function gear(g, x, y, radius) {
  g.lineStyle(9, PALETTE.steel).strokeCircle(x, y, radius);
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    g.lineBetween(x + Math.cos(angle) * (radius - 7), y + Math.sin(angle) * (radius - 7), x + Math.cos(angle) * (radius + 7), y + Math.sin(angle) * (radius + 7));
  }
  g.fillStyle(0x172c30).fillCircle(x, y, radius * 0.45);
  g.fillStyle(PALETTE.orange).fillCircle(x, y, 5);
}

export default class ForestDecorations {
  constructor(scene, level) {
    const g = scene.add.graphics().setDepth(-1);
    this.graphics = g;
    // Troncos empilhados, desenhados num único batch sem corpos físicos.
    for (const x of [340, 1140, 2480, 3400]) {
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3 - row; col++) {
        const cx = x + col * 34 + row * 17, cy = 632 - row * 28;
        g.fillStyle(0x4b382a).fillCircle(cx, cy, 18);
        g.fillStyle(0xb48b58).fillCircle(cx, cy, 14);
        g.lineStyle(2, 0x765336).strokeCircle(cx, cy, 9).strokeCircle(cx, cy, 4);
      }
    }
    for (const x of [1190, 2600, 3650]) {
      g.fillStyle(0x243a3e).fillRect(x, 515, 130, 133);
      g.fillStyle(PALETTE.steel).fillRect(x - 6, 510, 142, 12);
      g.fillStyle(0xb77d3e).fillRect(x + 10, 570, 110, 24);
      g.lineStyle(2, 0xe4b271).lineBetween(x + 15, 580, x + 110, 580);
      gear(g, x + 85, 546, 22);
      g.fillStyle(0x101e26).fillRect(x + 9, 530, 34, 26);
      g.fillStyle(PALETTE.cyan).fillRect(x + 13, 534, 25, 4).fillRect(x + 13, 543, 15, 3);
      for (let i = 0; i < 5; i++) g.fillStyle(i % 2 ? 0x1d2b31 : PALETTE.orange).fillRect(x + 12 + i * 20, 610, 18, 8);
    }
    for (const p of level.platforms.filter(p => p.type === 'bridge')) {
      g.lineStyle(5, 0x755134).lineBetween(p.x, p.y - 42, p.x + p.width, p.y - 42);
      for (let x = p.x; x <= p.x + p.width; x += 60) {
        g.fillStyle(0x9e7145).fillRect(x, p.y - 48, 8, 48);
        g.lineStyle(2, 0x415d60).lineBetween(x, p.y + 32, x + 60, p.y + 80);
      }
      g.fillStyle(0x3a4944).fillRect(p.x + 15, p.y + 32, 16, 648 - p.y).fillRect(p.x + p.width - 30, p.y + 32, 16, 648 - p.y);
    }
    this.emitters = [];
    for (const [x, y, tint] of [[1240, 560, 0xc49a63], [2650, 555, 0x70dfff], [3700, 550, 0xc49a63]]) {
      this.emitters.push(scene.add.particles(x, y, 'debris', { frequency: 220, quantity: 1, speedX: { min: -20, max: 30 }, speedY: { min: -50, max: -10 }, gravityY: 55, lifespan: 950, scale: { start: 0.55, end: 0 }, tint }).setDepth(2));
    }
    const sign = (x, y, title, subtitle) => {
      scene.add.rectangle(x, y, 310, 63, 0x142a2e, 0.96).setStrokeStyle(1, 0x557775).setDepth(1);
      scene.add.text(x, y - 16, title, { fontFamily: 'monospace', fontSize: '18px', color: '#a5e2ce' }).setOrigin(0.5).setDepth(1);
      scene.add.text(x, y + 10, subtitle, { fontFamily: 'monospace', fontSize: '13px', color: '#a6b7ac' }).setOrigin(0.5).setDepth(1);
    };
    sign(210, 416, '01 / FLORESTA CIBERNÉTICA', 'INÍCIO → ATIVE OS 3 TERMINAIS');
    sign(1400, 333, 'ÁREA DE CARGA', '2× PULO PARA SUPERAR A BARREIRA');
    sign(2820, 300, 'CONTENÇÃO INDUSTRIAL', '2× PULO • SIGA PARA LESTE →');
    sign(3830, 300, 'SAÍDA / SETOR 01', 'ACESSO À SERRARIA AUTOMATIZADA');
  }
}
