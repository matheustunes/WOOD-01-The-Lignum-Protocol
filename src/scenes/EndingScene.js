/* Encerramento narrativo: apresenta quadros de texto sobre o cenário final e
 * aceita avanço ou saída por teclado, mouse e ações compartilhadas do controle. */
import Phaser from 'phaser';
import WoodInput,{inputDevice} from '../systems/WoodInput.js';
import {soundEvent} from '../systems/AudioManager.js';

// A classe herda Scene para acessar câmera, objetos, entrada, eventos e tweens.
export default class EndingScene extends Phaser.Scene{
  // super inicializa a cena com a chave EndingScene.
  constructor(){super('EndingScene');}
  // Chamado pelo Phaser ao iniciar: prepara índice e travas, cria WoodInput e
  // define os quadros narrativos. O array guarda pares de título e texto.
  create(){this.index=0;this.transitioning=false;this.leaving=false;this.actions=new WoodInput(this);this.moments=[
    ['O SILÊNCIO','LIGNUM caiu. Seus circuitos deixaram de comandar as raízes aprisionadas.'],
    ['A FLORESTA','Sem as máquinas de extração, a floresta começou a se recuperar entre os vestígios da tecnologia.'],
    ['O GUARDIÃO','WOOD-01 permaneceu. Não como dono da floresta, mas como guardião de um futuro compartilhado.'],
    ['O LEGADO','A natureza não foi programada para obedecer.'],
    ['CRÉDITOS','WOOD-01: The Lignum Protocol\nProjeto acadêmico • Tópicos Avançados I'],
    ['CRÉDITOS','Desenvolvido com Phaser 3 e Vite.\nAudio original: sintese procedural para WOOD-01.'],
    ['CRÉDITOS','Animações adicionais criadas com IA.']
  ];
    // A imagem ocupa a área lógica. O gradiente escurece a parte inferior para
    // destacar as legendas; textos e botões são criados sobre esse fundo.
    this.add.image(640,360,'ending-forest-v1').setDisplaySize(1280,720);
    this.add.graphics().fillGradientStyle(0x071a17,0x071a17,0x071a17,0x071a17,0,0,.88,.88).fillRect(0,440,1280,280);
    this.heading=this.add.text(640,531,'',{fontFamily:'Georgia, serif',fontSize:'17px',color:'#a8d8ca',fontStyle:'bold',align:'center'}).setOrigin(.5);
    this.body=this.add.text(640,588,'',{fontFamily:'Georgia, serif',fontSize:'24px',color:'#f3eee0',align:'center',wordWrap:{width:1030},lineSpacing:7,stroke:'#101c18',strokeThickness:3}).setOrigin(.5);
    this.hint=this.add.text(640,685,'',{fontFamily:'monospace',fontSize:'13px',color:'#bdd2c5',align:'center'}).setOrigin(.5);
    this.next=this.add.text(1040,655,'AVANÇAR  ›',{fontFamily:'Georgia, serif',fontSize:'16px',color:'#c6e2d4'}).setOrigin(.5).setInteractive({useHandCursor:true}).on('pointerdown',()=>this.advance());
    this.skip=this.add.text(240,655,'‹  PULAR',{fontFamily:'Georgia, serif',fontSize:'16px',color:'#c6e2d4'}).setOrigin(.5).setInteractive({useHandCursor:true}).on('pointerdown',()=>this.finish());
    // O callback ignora repetição automática: Escape encerra; Enter ou Espaço
    // avança. preventDefault evita a ação padrão dessas teclas no navegador.
    this.onKey=e=>{if(e.repeat)return;if(e.code==='Escape'){e.preventDefault();this.finish();}else if(['Enter','Space'].includes(e.code)){e.preventDefault();this.advance();}};
    // Registra o callback e remove-o no SHUTDOWN. killTweensOf interrompe
    // transições de texto que ainda poderiam estar em execução ao sair.
    this.input.keyboard.on('keydown',this.onKey);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{this.input.keyboard.off('keydown',this.onKey);this.tweens.killTweensOf([this.heading,this.body]);});
    this.cameras.main.fadeIn(500,5,15,18);this.showMoment();
  }
  // Extrai título e corpo pelo índice, atualiza a ação final e usa tween de
  // 350 ms para aumentar a opacidade dos dois textos de zero até um.
  showMoment(){const [title,body]=this.moments[this.index];this.heading.setText(title);this.body.setText(body);this.next.setText(this.index===this.moments.length-1?'VOLTAR AO MENU  ›':'AVANÇAR  ›');this.heading.setAlpha(0);this.body.setAlpha(0);this.tweens.add({targets:[this.heading,this.body],alpha:1,duration:350,ease:'Sine.easeOut'});}
  // Ignora comandos durante transição ou saída. No último quadro, encerra;
  // caso contrário, o tween de 180 ms esconde os textos e seu callback avança
  // o índice, apresenta o próximo quadro e libera novamente a interação.
  advance(){if(this.transitioning||this.leaving)return;if(this.index===this.moments.length-1){this.finish();return;}soundEvent(this,'ui_confirm',{},'ui');this.transitioning=true;this.tweens.killTweensOf([this.heading,this.body]);this.tweens.add({targets:[this.heading,this.body],alpha:0,duration:180,ease:'Sine.easeIn',onComplete:()=>{this.index++;this.showMoment();this.transitioning=false;}});}
  // A trava leaving impede saídas duplicadas. Após o som de retorno, a câmera
  // inicia fade; o evento FADE_OUT_COMPLETE abre o menu quando o efeito termina.
  finish(){if(this.leaving)return;this.leaving=true;soundEvent(this,'ui_back',{},'ui');this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,()=>this.scene.start('MenuScene'));this.cameras.main.fadeEffect.start(true,260,5,15,18,true);}
  // O Phaser chama update nos quadros ativos. Consulta ações recém-pressionadas
  // e escolhe a dica visual conforme o dispositivo de entrada mais recente.
  update(){if(this.actions.just('confirm'))this.advance();else if(this.actions.just('back')||this.actions.just('pause'))this.finish();this.hint.setText(inputDevice.current==='xbox'?'A  AVANÇAR     B  PULAR':'ENTER / ESPAÇO  AVANÇAR     ESC  PULAR');}
}
