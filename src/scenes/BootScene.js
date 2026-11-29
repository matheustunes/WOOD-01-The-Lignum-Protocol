/* Cena inicial da aplicação. Cria o gerenciador de áudio compartilhado e passa
 * o controle à cena de carregamento antes que o jogador chegue ao menu. */
import Phaser from 'phaser';
import AudioManager from '../systems/AudioManager.js';

// extends estabelece herança: BootScene recebe os sistemas de uma Scene do
// Phaser, incluindo registry, game e o gerenciador de transições this.scene.
export default class BootScene extends Phaser.Scene {
  // O construtor é chamado ao criar a cena. super chama o construtor da classe
  // Phaser.Scene com a chave que identifica esta cena no gerenciador.
  constructor() { super('BootScene'); }
  // create é chamado pelo ciclo de vida do Phaser após a preparação da cena.
  // Não recebe parâmetros aqui; toda vez que a cena for iniciada, este método
  // registra uma nova referência de áudio e solicita a mudança para PreloadScene.
  create() {
    // this representa a instância atual. registry.set associa a chave à nova
    // instância para que outras cenas consultem o mesmo gerenciador do jogo.
    this.registry.set('audioManager', new AudioManager(this.game));
    // scene.start encerra a cena atual e solicita a entrada na cena indicada;
    // o carregamento dos recursos é responsabilidade de PreloadScene.
    this.scene.start('PreloadScene');
  }
}
