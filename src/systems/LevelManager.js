import testLevel from '../levels/testLevel.js';
import cyberForest from '../levels/cyberForest.js';

export default class LevelManager {
  constructor(scene) { this.scene = scene; }
  createCyberForest() {
    const scene = this.scene;
    scene.physics.world.setBounds(0, 0, cyberForest.width, cyberForest.height);
    scene.cameras.main.setBounds(0, 0, cyberForest.width, cyberForest.height);
    this.platforms = scene.physics.add.staticGroup();
    for (const p of cyberForest.platforms) {
      const key = p.type === 'ground' ? 'forest-ground' : p.type === 'crate' ? 'forest-crate' : 'forest-wood';
      // Textura repetida mantém tábuas e parafusos em escala; corpo estático único.
      scene.add.tileSprite(p.x, p.y, p.width, p.height, p.type==='ground'?'forest-rock':key).setOrigin(0).setDepth(0);
      if(p.type==='ground')scene.add.tileSprite(p.x,p.y,p.width,Math.min(72,p.height),'forest-ground').setOrigin(0).setDepth(0);
      this.platforms.create(p.x + p.width / 2, p.y + p.height / 2, key).setDisplaySize(p.width, p.height).setVisible(false).refreshBody();
    }
    return cyberForest;
  }
  createTestLevel() {
    const scene = this.scene;
    scene.physics.world.setBounds(0, 0, testLevel.width, testLevel.height);
    scene.cameras.main.setBounds(0, 0, testLevel.width, testLevel.height);
    this.platforms = scene.physics.add.staticGroup();
    for (const p of testLevel.platforms) {
      // Atualizar o corpo estático após redimensionar o objeto visual.
      this.platforms.create(p.x, p.y, 'platform').setDisplaySize(p.width, p.height).refreshBody();
    }
    return testLevel;
  }
}
