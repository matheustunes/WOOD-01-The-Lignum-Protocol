/* Cena de carregamento compartilhado: enfileira imagens, spritesheets e áudio,
 * cria algumas texturas em memória, registra animações e inicia o menu. */
import Phaser from 'phaser';
import { createPlayerTextures } from '../systems/PlayerVisual.js';
import { createForestTextures } from '../systems/ForestTextures.js';
import createGameplayTextures from '../systems/GameplayTextures.js';
import {PNG_SHEETS} from '../config/animationConfig.js';
import {registerPlayerAnimations} from '../systems/AnimationController.js';
import {registerObjectAnimations} from '../systems/ObjectAnimations.js';
import {MUSIC_KEYS,EFFECT_KEYS} from '../systems/AudioManager.js';
import {ENEMY_MOTION} from '../config/enemyMotion.js';

// Herda de Phaser.Scene para usar o Loader, a fábrica de objetos e o gerenciador
// de cenas. O ciclo de vida do Phaser chama preload antes de create.
export default class PreloadScene extends Phaser.Scene {
  // super registra a chave da cena no construtor herdado; outras cenas usam essa
  // chave para solicitar sua inicialização ao gerenciador de cenas do Phaser.
  constructor() { super('PreloadScene'); }
  // Executado quando a cena inicia. this.load enfileira recursos assíncronos;
  // o Phaser aguarda a conclusão da fila antes de chamar create nesta cena.
  preload() {
    // for...of percorre as chaves das armadilhas. load.image associa cada chave
    // ao arquivo correspondente; BASE_URL respeita a base configurada no Vite.
    for(const key of ['hazard-saw-art-v1','hazard-press-art-v1','hazard-emitter-art-v1','hazard-belt-art-v1'])this.load.image(key,`${import.meta.env.BASE_URL}assets/sprites/objects/${key}.png`);
    // Uma spritesheet contém vários quadros na mesma imagem. frameWidth e
    // frameHeight informam ao Phaser a dimensão de cada quadro em pixels.
    this.load.spritesheet('wood-plasma-fire-v1',`${import.meta.env.BASE_URL}assets/sprites/player/wood-plasma-fire-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('wood-plasma-up-v1',`${import.meta.env.BASE_URL}assets/sprites/player/wood-plasma-up-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('wood-plasma-diagonal-v1',`${import.meta.env.BASE_URL}assets/sprites/player/wood-plasma-diagonal-v1.png`,{frameWidth:543,frameHeight:724});
    // Object.values fornece as configurações de movimento e {key} extrai a
    // chave de cada uma. A mesma chave localiza o arquivo e identifica a textura.
    for(const {key} of Object.values(ENEMY_MOTION))this.load.spritesheet(key,`${import.meta.env.BASE_URL}assets/sprites/enemies/${key}.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('nexus-defense-anim-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/nexus-defense-anim-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('nexus-manifest-anim-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/nexus-manifest-anim-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('nexus-collapse-anim-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/nexus-collapse-anim-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('mill-02-anim-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/mill-02-anim-v1.png`,{frameWidth:543,frameHeight:724});
    this.load.spritesheet('forest-saw-anim-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/forest-saw-anim-v1.png`,{frameWidth:543,frameHeight:724});
    // Cada laço enfileira arquivos WAV com chaves distintas para músicas e
    // efeitos, que serão consultadas posteriormente pelo gerenciador de áudio.
    for(const key of MUSIC_KEYS)this.load.audio(`music-${key}`,`${import.meta.env.BASE_URL}assets/audio/music-${key}.wav`);
    for(const key of EFFECT_KEYS)this.load.audio(`sfx-${key}`,`${import.meta.env.BASE_URL}assets/audio/sfx-${key}.wav`);
    // Fundos e sprites das fases, dos chefes e do menu são carregados antes do
    // início da campanha; as chaves permitem reutilizá-los em outras cenas.
    this.load.image('core-background-v1',`${import.meta.env.BASE_URL}assets/backgrounds/core/core-v1.png`);
    this.load.image('ending-forest-v1',`${import.meta.env.BASE_URL}assets/backgrounds/ending/ending-v1.png`);
    this.load.image('nexus-boss-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/nexus-v1.png`);
    this.load.image('nexus-manifest-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/nexus-manifest-v1.png`);
    this.load.spritesheet('core-enemies-v1',`${import.meta.env.BASE_URL}assets/sprites/enemies/core-enemies-v1.png`,{frameWidth:631,frameHeight:623});
    this.load.image('sawmill-background-v1',`${import.meta.env.BASE_URL}assets/backgrounds/sawmill/sawmill-industrial-v1.png`);
    this.load.image('mill-boss-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/mill-02-v1.png`);
    this.load.spritesheet('mill-enemies-v1',`${import.meta.env.BASE_URL}assets/sprites/enemies/mill-enemies-v1.png`,{frameWidth:768,frameHeight:512});
    this.load.image('menu-forest-guardian',`${import.meta.env.BASE_URL}assets/backgrounds/menu/forest-guardian-title-v1.png`);
    // A configuração de cada folha também informa caminho e dimensões dos
    // quadros, evitando repetir manualmente esses valores no carregador.
    for(const sheet of PNG_SHEETS)this.load.spritesheet(sheet.key,`${import.meta.env.BASE_URL}${sheet.url}`,{frameWidth:sheet.frameWidth,frameHeight:sheet.frameHeight});
    this.load.image('forest-poc-distant',`${import.meta.env.BASE_URL}assets/backgrounds/cyber-forest/distant-forest-poc-v1.png`);
    this.load.image('forest-poc-mid',`${import.meta.env.BASE_URL}assets/backgrounds/cyber-forest/industrial-canopy-poc-v1.png`);
    this.load.spritesheet('forest-machines-v1',`${import.meta.env.BASE_URL}assets/sprites/enemies/forest-machines-sheet-v1.png`,{frameWidth:96,frameHeight:96});
    this.load.image('forest-boss-housing-v1',`${import.meta.env.BASE_URL}assets/sprites/boss/saw-housing-v1.png`);
    this.load.image('forest-platform-v1',`${import.meta.env.BASE_URL}assets/tilesets/wood-metal-platform-v1.png`);
    this.load.image('forest-chest-v1',`${import.meta.env.BASE_URL}assets/sprites/objects/chest-wood-tech-v1.png`);
    this.load.image('forest-log-v1',`${import.meta.env.BASE_URL}assets/sprites/objects/log-wood-tech-v1.png`);
  }
  // Após a fila de preload, cria texturas procedurais, registra animações e
  // inicia MenuScene. Este método não recebe parâmetros nem retorna resultado.
  create() {
    // As três texturas abaixo são geradas em memória; os demais recursos
    // enfileirados em preload continuam dependendo de seus próprios arquivos.
    // make.graphics cria um objeto de desenho em memória; add:false evita que
    // ele seja exibido na cena. Coordenadas e dimensões a seguir estão em pixels.
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x503b2d).fillRect(0, 0, 96, 48);
    g.fillStyle(0xa77443).fillRect(0, 4, 96, 14);
    g.lineStyle(2, 0x765130).lineBetween(8, 26, 88, 26).lineBetween(20, 36, 70, 36);
    g.fillStyle(0x93edb0).fillRect(0, 0, 96, 4);
    g.fillStyle(0x293c40).fillRect(4, 22, 8, 18).fillRect(84, 22, 8, 18);
    // generateTexture grava o desenho atual no gerenciador de texturas com a
    // chave informada. clear apaga os comandos para reutilizar o mesmo Graphics.
    g.generateTexture('platform', 96, 48);
    g.clear();
    g.fillStyle(0x654832).fillRect(6, 10, 52, 60);
    g.fillStyle(0xad7949).fillRect(10, 14, 44, 52);
    g.lineStyle(2, 0x785235).lineBetween(15, 20, 15, 60).lineBetween(48, 16, 48, 65);
    g.fillStyle(0x566975).fillRect(0, 12, 64, 7).fillRect(0, 56, 64, 7);
    g.fillStyle(0x20353e).fillRect(20, 26, 24, 24);
    g.fillStyle(0x188ddd).fillRect(24, 30, 16, 16);
    g.fillStyle(0xb7f4ff).fillRect(28, 34, 8, 8);
    g.fillStyle(0x26343e).fillRect(24, 70, 16, 12).fillRect(8, 82, 48, 6);
    g.generateTexture('dummy', 64, 88);
    g.clear().fillStyle(0xffffff).fillRect(0, 0, 5, 5);
    g.generateTexture('debris', 5, 5);
    // Depois de gerar as três texturas, destrói o objeto temporário. As funções
    // seguintes criam outras texturas e registram as animações compartilhadas.
    g.destroy();
    createPlayerTextures(this);
    registerPlayerAnimations(this);
    createForestTextures(this);
    createGameplayTextures(this);
    registerObjectAnimations(this);
    // O Scene Manager encerra esta cena e solicita o menu após a preparação.
    this.scene.start('MenuScene');
  }
}
