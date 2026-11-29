/* Introdução narrativa da campanha e da floresta original. Exibe textos
 * gradualmente e encaminha o jogador à cena correspondente. */
import Phaser from 'phaser';
import { INTRO } from '../config/StoryData.js';
import { button, textStyle } from '../systems/ui.js';
import WoodInput from '../systems/WoodInput.js';

// Scene herdada fornece objetos, câmera, entrada, eventos e transições Phaser.
export default class IntroScene extends Phaser.Scene {
  // super identifica esta cena no Scene Manager.
  constructor() { super('IntroScene'); }
  // O Phaser fornece os dados da transição. Boolean converte campaign em um
  // estado verdadeiro ou falso; o objeto padrão permite iniciar sem argumentos.
  init(data={}) { this.campaignIntro=Boolean(data.campaign); }
  // Chamado ao iniciar: cria o adaptador de entrada e escolhe os momentos da
  // campanha ou a lista INTRO utilizada pela floresta original.
  create() {
    this.actions=new WoodInput(this);
    this.moments=this.campaignIntro?[
      {title:'O GUARDIÃO',text:'WOOD-01 foi criado para proteger o equilíbrio entre a floresta e a tecnologia.'},
      {title:'LIGNUM',text:'A inteligência LIGNUM administrava os recursos. Aos poucos, passou a tratar a natureza como algo a dominar.'},
      {title:'O DESPERTAR',text:'Após um longo silêncio, WOOD desperta entre árvores e máquinas madeireiras.'},
      {title:'A MISSÃO',text:'Descubra o que aconteceu. Proteja a floresta e impeça a destruição.'},
    ]:INTRO;
    // index identifica o quadro, characters conta letras exibidas, elapsed
    // acumula milissegundos e busy/leaving bloqueiam ações concorrentes.
    this.index = 0; this.characters = 0; this.elapsed = 0; this.busy = false; this.leaving = false;
    // Cria fundo e gradiente; textos e moldura são reunidos em um contêiner
    // para os tweens alterarem sua opacidade em conjunto.
    this.add.image(640,360,'menu-forest-guardian').setDisplaySize(1280,720);
    this.add.graphics().fillGradientStyle(0x071817,0x071817,0x07120f,0x07120f,0.05,0.05,0.92,0.92).fillRect(0,0,1280,720);
    this.art = this.add.graphics();
    this.chapter = this.add.text(96, 377, '', { ...textStyle, fontSize: '16px', color: '#89bab5' });
    this.title = this.add.text(96, 405, '', { ...textStyle, fontSize: '34px', color: '#93edb0' });
    this.narration = this.add.text(96, 467, '', { ...textStyle, fontSize: '24px', wordWrap: { width: 1080 }, lineSpacing: 10 });
    this.content = this.add.container(0, 0, [this.art, this.chapter, this.title, this.narration]);
    this.nextButton = button(this, 970, 625, 'AVANÇAR →', () => this.advance());
    button(this, 260, 625, 'PULAR INTRO [ESC]', () => this.finish());
    this.add.text(640, 580, '[ ENTER ] / [ ESPAÇO ] • completar texto ou avançar', { ...textStyle, fontSize: '14px', color: '#b9d8cb' }).setOrigin(0.5);
    // Ignora repetição de tecla: Escape pula, Enter e Espaço avançam. As ações
    // equivalentes de controle são verificadas no método update.
    this.onKey = event => {
      if (event.repeat) return;
      if (event.code === 'Escape') this.finish();
      else if (event.code === 'Enter' || event.code === 'Space') this.advance();
    };
    const keyboard = this.input.keyboard;
    const camera = this.cameras.main;
    // Registra entrada e remove o callback ao encerrar; a limpeza também remove
    // o callback da câmera e interrompe tweens ainda ativos do contêiner.
    keyboard.on('keydown', this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      keyboard.off('keydown', this.onKey);
      camera.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.onFadeComplete);
      this.tweens.killTweensOf(this.content);
    });
    // fadeIn inicia a transição de 350 ms; showMoment prepara os textos que
    // serão revelados gradualmente por update depois que a cena estiver ativa.
    this.cameras.main.fadeIn(350, 5, 15, 18);
    this.showMoment();
  }
  // Lê o quadro pelo índice, limpa a narração e redesenha a moldura. O ternário
  // altera o texto do botão no último quadro; as coordenadas são pixels locais.
  showMoment() {
    const moment = this.moments[this.index];
    this.chapter.setText(`ARQUIVO DE MISSÃO / 0${this.index + 1} — 04`);
    this.title.setText(moment.title); this.narration.setText('');
    this.characters = 0; this.elapsed = 0;
    this.nextButton[1].setText(this.index === 3 ? 'INICIAR MISSÃO →' : 'AVANÇAR →');
    const g = this.art.clear();
    g.fillStyle(0x091a17,0.88).fillPoints([{x:80,y:355},{x:1168,y:355},{x:1195,y:378},{x:1195,y:548},{x:1175,y:565},{x:80,y:565}],true);
    g.lineStyle(3,0x78563a,0.95).lineBetween(80,355,1168,355).lineBetween(80,355,80,565);
    g.lineStyle(1,this.index === 1 ? 0xe59748 : 0x79d8d2,0.9).lineBetween(96,365,450,365).lineBetween(450,365,465,355).lineBetween(115,555,320,555);
  }
  // Durante transição retorna. Enquanto o texto aparece, o comando o completa;
  // depois, muda de quadro ou encerra no último.
  advance() {
    if (this.busy || this.leaving) return;
    if (this.characters < this.moments[this.index].text.length) {
      this.characters = this.moments[this.index].text.length;
      this.narration.setText(this.moments[this.index].text); return;
    }
    if (this.index === this.moments.length - 1) { this.finish(); return; }
    this.busy = true;
    // Tween interpola alpha até zero em 220 ms. O callback muda o índice e inicia
    // outro tween até alpha 1; busy só é liberado após a segunda etapa.
    this.tweens.add({ targets: this.content, alpha: 0, duration: 220, onComplete: () => {
      if (this.leaving) return;
      this.index++; this.showMoment();
      this.tweens.add({ targets: this.content, alpha: 1, duration: 260, onComplete: () => { this.busy = false; } });
    } });
  }
  // leaving impede saídas duplicadas. Após o fade, start inicia a campanha ou
  // a floresta original com os dados adequados.
  finish() {
    if (this.leaving) return;
    this.leaving = true;
    this.onFadeComplete = () => this.scene.start(this.campaignIntro?'CampaignForestScene':'GameScene', this.campaignIntro?{demo:false}:{fromIntro:true});
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.onFadeComplete);
    this.cameras.main.fadeOut(350, 5, 15, 18);
  }
  // Phaser chama update por quadro: time é o relógio e delta o tempo desde o
  // quadro anterior, em milissegundos. Aqui somente delta é usado.
  update(time, delta) {
    if(this.actions.just('confirm'))this.advance();else if(this.actions.just('back'))this.finish();
    if (this.busy || this.leaving) return;
    if (this.characters >= this.moments[this.index].text.length) return;
    // Acumula tempo e revela uma letra por 28 ms. floor descarta frações,
    // %= preserva o restante e min impede ultrapassar o tamanho do texto.
    this.elapsed += delta;
    const added = Math.floor(this.elapsed / 28);
    if (!added) return;
    this.elapsed %= 28;
    this.characters = Math.min(this.moments[this.index].text.length, this.characters + added);
    this.narration.setText(this.moments[this.index].text.slice(0, this.characters));
  }
}
