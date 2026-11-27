import { drawTree } from './ForestDecorations.js';

export default class ForestParallax {
  constructor(scene, width, height = 720) {
    this.layers = [0.16, 0.42, 0.78].map((factor, index) => {
      const g = scene.add.graphics().setScrollFactor(factor, factor * 0.4).setDepth(-6 + index);
      const extent = 1280 + (width - 1280) * factor + 400;
      if (index === 0) {
        g.fillStyle(0x173334).fillRect(0, 0, extent, height);
        g.fillStyle(0x90b6a0, 0.13).fillCircle(1050, 170, 85);
      }
      for (let i = 0; i * (index === 2 ? 390 : 220) < extent; i++) {
        const x = i * (index === 2 ? 390 : 220) - 80;
        drawTree(g, x, 1150, index === 2 ? 95 : 48 + index * 18, 900 + (i % 3) * 65, index === 0);
        if (index > 0) {
          g.lineStyle(3, 0x172c32).beginPath().moveTo(x + 30, 275).lineTo(x + 170, 345).lineTo(x + 420, 255).strokePath();
          g.fillStyle(0x66d9ee, 0.6).fillRect(x + 167, 339, 6, 6);
        }
      }
      g.setAlpha(index === 0 ? 0.8 : index === 1 ? 0.58 : 0.8);
      return g;
    });
  }
}
