/* Constrói as plataformas físicas da floresta original e do mapa de teste.
 * As geometrias ficam nos módulos de dados; esta classe as materializa na cena. */
import testLevel from '../levels/testLevel.js';
import cyberForest from '../levels/cyberForest.js';

// Componente composto por uma cena Phaser: guarda a referência recebida e expõe
// o grupo de plataformas para os sistemas que precisam registrar colisões.
export default class LevelManager {
  // scene fornece física, câmera e fábrica de objetos. O construtor não monta
  // um mapa; o método de criação apropriado é chamado posteriormente.
  constructor(scene) { this.scene = scene; }
  // Define os limites de mundo e câmera a partir do objeto cyberForest, cria
  // plataformas e retorna os dados do mapa para os demais componentes.
  createCyberForest() {
    const scene = this.scene;
    // setBounds limita o mundo Arcade e a câmera às dimensões do mapa em pixels.
    // staticGroup reúne corpos estáticos, adequados às superfícies que não se movem.
    scene.physics.world.setBounds(0, 0, cyberForest.width, cyberForest.height);
    scene.cameras.main.setBounds(0, 0, cyberForest.width, cyberForest.height);
    this.platforms = scene.physics.add.staticGroup();
    // for...of visita cada descrição de plataforma. O ternário seleciona a
    // chave da textura a partir do tipo ground, crate ou do caso restante.
    for (const p of cyberForest.platforms) {
      const key = p.type === 'ground' ? 'forest-ground' : p.type === 'crate' ? 'forest-crate' : 'forest-wood';
      // Textura repetida mantém tábuas e parafusos em escala; corpo estático único.
      // TileSprite desenha o padrão repetido usando x/y como canto superior
      // esquerdo após setOrigin(0); depth organiza sua camada visual.
      scene.add.tileSprite(p.x, p.y, p.width, p.height, p.type==='ground'?'forest-rock':key).setOrigin(0).setDepth(0);
      // Terrenos recebem uma faixa superior adicional de até 72 pixels. min
      // impede que essa faixa ultrapasse a altura da própria plataforma.
      if(p.type==='ground')scene.add.tileSprite(p.x,p.y,p.width,Math.min(72,p.height),'forest-ground').setOrigin(0).setDepth(0);
      // O corpo estático invisível é criado no centro do retângulo: somar metade
      // da largura/altura converte o canto do mapa à origem central do objeto.
      // refreshBody sincroniza a área física após setDisplaySize.
      this.platforms.create(p.x + p.width / 2, p.y + p.height / 2, key).setDisplaySize(p.width, p.height).setVisible(false).refreshBody();
    }
    return cyberForest;
  }
  // Monta o mapa de teste, com limites e grupo próprios, e retorna seus dados.
  // Nesse formato, cada plataforma já fornece a posição usada pelo sprite.
  createTestLevel() {
    const scene = this.scene;
    scene.physics.world.setBounds(0, 0, testLevel.width, testLevel.height);
    scene.cameras.main.setBounds(0, 0, testLevel.width, testLevel.height);
    this.platforms = scene.physics.add.staticGroup();
    // Cria um objeto por entrada e atualiza seu corpo depois do redimensionamento.
    for (const p of testLevel.platforms) {
      // Atualizar o corpo estático após redimensionar o objeto visual.
      this.platforms.create(p.x, p.y, 'platform').setDisplaySize(p.width, p.height).refreshBody();
    }
    return testLevel;
  }
}
