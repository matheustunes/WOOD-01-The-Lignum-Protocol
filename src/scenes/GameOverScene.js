/* Cena de derrota da floresta original: oferece recomeçar ou voltar ao menu.
 * A apresentação não altera diretamente vida, posição ou estado da campanha. */
import Phaser from 'phaser';
import { button, panelBackground, textStyle } from '../systems/ui.js';

// Dano letal e quedas sem HP chegam aqui; retry cria uma partida nova sem intro.
// A herança de Scene fornece this.add e this.scene para construir a interface
// e solicitar transições ao gerenciador de cenas do Phaser.
export default class GameOverScene extends Phaser.Scene {
  // super inicializa Phaser.Scene com a chave usada para localizar esta cena.
  constructor() { super('GameOverScene'); }
  // O navegador de controle chama esta ação de retorno; start encerra a cena
  // corrente e inicia MenuScene.
  onPadBack() { this.scene.start('MenuScene'); }
  // Chamado pelo Phaser ao iniciar a cena. Cria o fundo, o texto centralizado
  // e botões cujos callbacks iniciam GameScene ou MenuScene quando acionados.
  create() {
    panelBackground(this);
    this.add.text(640, 250, 'CONEXÃO PERDIDA', { ...textStyle, fontSize: '44px' }).setOrigin(0.5);
    button(this, 640, 380, 'TENTAR NOVAMENTE', () => this.scene.start('GameScene'));
    button(this, 640, 460, 'VOLTAR AO MENU', () => this.scene.start('MenuScene'));
  }
}
