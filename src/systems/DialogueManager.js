/* Apresenta registros em páginas temporizadas sem pausar movimentação ou combate.
 * A cena fornece entrada, objetos visuais e o componente chama a pele da interface. */
import Phaser from 'phaser';
import {drawInterfaceFrame,voiceKind} from './InterfaceSkin.js';

// Recebe o texto de um registro e devolve um array de páginas. split separa
// palavras por espaços; o laço agrupa palavras até o limite aproximado de 140
// caracteres, sem partir uma palavra ao meio.
function paginate(text) {
  const pages = []; let page = '';
  for (const word of text.split(/\s+/)) {
    if (page && page.length + word.length + 1 > 140) { pages.push(page); page = ''; }
    page += (page ? ' ' : '') + word;
  }
  if (page) pages.push(page);
  return pages;
}

// Registros voluntários em páginas curtas, sem interceptar combate ou movimento.
// Mantém uma fila limitada de mensagens e a página atualmente visível.
export default class DialogueManager {
  // scene fornece teclas e fábrica de objetos. O contêiner fixa a interface à
  // câmera com scrollFactor zero e começa oculto; seus filhos são os textos e moldura.
  constructor(scene) {
    this.queue = []; this.active = null; this.remaining = 0;
    this.advanceKey = scene.input.keyboard.addKey('ENTER');
    this.closeKey = scene.input.keyboard.addKey('BACKSPACE');
    this.box = scene.add.container(0, 0).setScrollFactor(0).setDepth(15).setVisible(false);
    this.speaker = scene.add.text(40, 600, '', { fontFamily: 'monospace', fontSize: '14px', color: '#82dcff' });
    this.text = scene.add.text(40, 624, '', { fontFamily: 'monospace', fontSize: '16px', color: '#e2eee6', wordWrap: { width: 836 }, lineSpacing: 2 });
    this.footer = scene.add.text(40, 677, '', { fontFamily: 'monospace', fontSize: '12px', color: '#91b5af' });
    this.closeButton = scene.add.text(884, 598, '×', { fontFamily: 'monospace', fontSize: '22px', color: '#b7dfda' }).setOrigin(1, 0).setScrollFactor(0).setInteractive({ useHandCursor: true });
    this.closeButton.on('pointerdown', () => this.close());
    this.frame = scene.add.graphics().setPosition(24,590);
    this.box.add([
      this.frame,
      this.speaker, this.text, this.footer, this.closeButton,
    ]);
  }
  // Recebe id, emissor, texto e duração opcional. Não enfileira id ativo ou já
  // aguardando; no máximo duas mensagens esperam. Se nada estiver ativo, chama next.
  show(message) {
    if (this.active?.id === message.id || this.queue.some(item => item.id === message.id)) return;
    if (this.queue.length < 2) this.queue.push({ duration: 6500, ...message, pages: paginate(message.text), page: 0 });
    if (!this.active) this.next();
  }
  // shift remove o primeiro item da fila; ?? converte ausência em null. Se houver
  // mensagem, desenha moldura e cor conforme o emissor e apresenta sua página.
  next() {
    this.active = this.queue.shift() ?? null;
    this.box.setVisible(Boolean(this.active));
    if (!this.active) return;
    drawInterfaceFrame(this.frame,880,106,voiceKind(this.active.speaker));
    this.speaker.setText(this.active.speaker);
    this.speaker.setColor(voiceKind(this.active.speaker) === 'nexus' ? '#ffbd82' : voiceKind(this.active.speaker) === 'wood' ? '#e2bf89' : '#82dcff');
    this.showPage();
  }
  // Reinicia o tempo restante da página, esconde-a inicialmente e atualiza texto
  // e contador; update controla depois a opacidade e o avanço.
  showPage() {
    this.remaining = this.active.duration;
    this.box.setAlpha(0);
    this.text.setText(this.active.pages[this.active.page]);
    this.footer.setText(`${this.active.page + 1}/${this.active.pages.length}  ENTER • AVANÇAR   ⌫ / × • FECHAR`);
  }
  // Descarta a fila e o registro ativo e esconde o contêiner.
  close() {
    this.queue.length = 0; this.active = null; this.remaining = 0; this.box.setVisible(false);
  }
  // delta é o tempo decorrido em milissegundos fornecido pela cena. JustDown
  // detecta pressionamento novo; Backspace fecha e Enter avança a página.
  update(delta) {
    const advance = Phaser.Input.Keyboard.JustDown(this.advanceKey);
    const close = Phaser.Input.Keyboard.JustDown(this.closeKey);
    if (!this.active) return;
    if (close) { this.close(); return; }
    // Calcula opacidade de entrada e saída com limites 0..1. O tempo decorrido
    // reduz remaining; ao expirar, avança para a próxima página ou mensagem.
    this.remaining -= delta;
    this.box.setAlpha(Math.max(0,Math.min(1,(this.active.duration-this.remaining)/180,this.remaining/240)));
    if (advance || this.remaining <= 0) {
      if (++this.active.page < this.active.pages.length) this.showPage();
      else this.next();
    }
  }
  // Limpa a fila e a referência ativa quando o gerenciador é descartado.
  destroy() { this.queue.length = 0; this.active = null; }
}
