/* Tela de pausa da floresta original. A cena de jogo permanece pausada enquanto
 * esta interface recebe teclado, mouse ou o retorno do controle. */
import Phaser from 'phaser';
import { button, textStyle } from '../systems/ui.js';

// Herda Phaser.Scene para utilizar criação de objetos, eventos, entrada e
// transições. A pausa da campanha usa uma classe separada.
export default class PauseScene extends Phaser.Scene {
  // super chama o construtor da classe herdada e registra a chave da cena.
  constructor() { super('PauseScene'); }
  // O Phaser chama create ao iniciar a cena. this.add cria objetos visuais;
  // os callbacks dos botões retomam o jogo ou encerram a fase e abrem o menu.
  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x050e12, 0.88);
    this.add.text(640, 220, 'SISTEMA EM PAUSA', { ...textStyle, fontSize: '44px', color: '#93edb0' }).setOrigin(0.5);
    button(this, 640, 345, 'CONTINUAR', () => this.resumeGame());
    button(this, 640, 420, 'VOLTAR AO MENU', () => { this.scene.stop('GameScene'); this.scene.start('MenuScene'); });
    this.add.text(640, 510, 'ESC para continuar', textStyle).setOrigin(0.5);
    // on registra o método para a tecla Escape. once registra uma limpeza no
    // evento SHUTDOWN, removendo o mesmo listener ao encerrar esta cena.
    this.input.keyboard.on('keydown-ESC', this.onEscape, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.off('keydown-ESC', this.onEscape, this));
  }
  // event.repeat distingue uma tecla mantida pressionada de um novo comando;
  // ignorar repetições evita várias solicitações de retomada no mesmo pressionar.
  onEscape(event) { if (!event.repeat) this.resumeGame(); }
  // A navegação compartilhada por Gamepad chama este método ao solicitar voltar.
  onPadBack() { this.resumeGame(); }
  // Limpa o estado do teclado da cena pausada, retoma GameScene e interrompe
  // esta sobreposição. Não recria o jogador nem redefine o progresso da fase.
  resumeGame() {
    // Limpar teclas evita movimento preso se uma tecla for solta durante a pausa.
    this.scene.get('GameScene').input.keyboard.resetKeys();
    this.scene.resume('GameScene');
    this.scene.stop();
  }
}
