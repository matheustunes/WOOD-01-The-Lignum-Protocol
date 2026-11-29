/* Menu principal e páginas internas: navegação, campanha, carregamento de save,
 * configurações e telas de informação. Usa os mesmos sistemas de entrada e áudio. */
import Phaser from 'phaser';
import { campaign } from '../systems/campaign.js';
import {loadCampaign,clearCampaign,initialMillSnapshot,initialCoreSnapshot} from '../systems/CampaignSave.js';
import {audioSettings,changeAudio} from '../systems/AudioSettings.js';
import WoodInput from '../systems/WoodInput.js';
import {soundEvent} from '../systems/AudioManager.js';

// Estilo base copiado pelos textos; cada elemento pode sobrescrever propriedades.
const style={fontFamily:'Georgia, serif',color:'#e6e0c9'};
// Herda Scene para criar objetos visuais, receber entrada e trocar de cena.
export default class MenuScene extends Phaser.Scene {
  // super inicializa a classe Phaser.Scene com a chave de identificação.
  constructor(){super('MenuScene');}
  // Cria o adaptador de controle e registra teclado. As setas ou W/S alteram a
  // seleção; Enter/Espaço executam a ação e Escape chama o retorno disponível.
  create(){
    this.actions=new WoodInput(this);
    this.onKey=e=>{if(e.repeat||!this.menuEntries?.length)return;
      if(['ArrowDown','KeyS'].includes(e.code)){e.preventDefault();this.select((this.selected+1)%this.menuEntries.length);}
      else if(['ArrowUp','KeyW'].includes(e.code)){e.preventDefault();this.select((this.selected+this.menuEntries.length-1)%this.menuEntries.length);}
      else if(['Enter','Space'].includes(e.code)){e.preventDefault();this.menuEntries[this.selected]?.action();}
      else if(e.code==='Escape'&&this.backAction){soundEvent(this,'ui_back',{},'ui');this.backAction();}
    };
    // Registra o callback e remove-o no encerramento; showMain monta a tela e
    // fadeIn aplica entrada gradual de 240 ms pela câmera principal.
    this.input.keyboard.on('keydown',this.onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off('keydown',this.onKey));
    this.showMain();this.cameras.main.fadeIn(240,3,12,12);
  }
  // Phaser chama por quadro. Ações recém-pressionadas no controle reproduzem a
  // navegação de teclado sem executar continuamente um botão mantido pressionado.
  update(){const input=this.actions;if(!this.menuEntries?.length)return;if(input.just('down'))this.select((this.selected+1)%this.menuEntries.length);else if(input.just('up'))this.select((this.selected+this.menuEntries.length-1)%this.menuEntries.length);else if(input.just('confirm'))this.menuEntries[this.selected]?.action();else if(input.just('back')&&this.backAction){soundEvent(this,'ui_back',{},'ui');this.backAction();}}
  // Antes de mudar de página, encerra tweens e destrói filhos de uma cópia da
  // lista. Recria fundo, moldura e partículas, limpando opções e ação de retorno.
  reset(){
    this.tweens.killAll();this.children.list.slice().forEach(child=>child.destroy());this.menuEntries=[];this.backAction=null;
    if(this.textures.exists('menu-forest-guardian'))this.add.image(640,360,'menu-forest-guardian').setDisplaySize(1280,720);
    else this.add.rectangle(640,360,1280,720,0x10282c);
    const shade=this.add.graphics();shade.fillGradientStyle(0x061316,0x061316,0x061316,0x061316,.9,.05,.95,.2).fillRect(0,0,1280,720);
    shade.fillStyle(0x081716,.4).fillRect(52,72,510,580);
    shade.lineStyle(1,0x86c0aa,.45).lineBetween(78,205,488,205).lineBetween(78,637,488,637);
    shade.lineStyle(2,0x8b6942,.8).lineBetween(62,78,62,630).lineBetween(62,78,108,78);
    shade.lineStyle(1,0x61cbd4,.7).lineBetween(62,364,78,348).lineBetween(78,348,94,348);
    for(let i=0;i<12;i++){const x=610+(i*137)%650,y=85+(i*89)%510;const mote=this.add.circle(x,y,1+(i%2),0x9de7ce,.26);this.tweens.add({targets:mote,alpha:.05,y:y-18,duration:2000+(i%4)*400,yoyo:true,repeat:-1});}
  }
  // Recebe título e subtítulo opcional e cria textos com o estilo comum; o
  // tamanho varia entre o logotipo principal e as demais páginas.
  title(main,sub=''){
    this.add.text(90,77,main,{...style,fontSize:main==='WOOD-01'?'57px':'37px',fontStyle:'bold',color:'#f4e8c8',stroke:'#132a25',strokeThickness:3}).setShadow(2,3,'#000000',5,true,true);
    if(sub)this.add.text(94,151,sub,{fontFamily:'monospace',fontSize:'16px',letterSpacing:3,color:'#8ed9d0'});
  }
  // Recebe linhas com rótulo e ação e opções de posicionamento/retorno. map cria
  // um registro por item, sua área interativa e callbacks para mouse e seleção.
  items(rows,{y=245,step=48,selected=0,back=null}={}){
    this.backAction=back;this.menuEntries=rows.map((row,i)=>{
      const py=y+i*step,rail=this.add.graphics(),label=this.add.text(121,py,row.label,{...style,fontSize:'23px',color:'#c6cbbb'}).setOrigin(0,.5);
      const hit=this.add.zone(286,py,400,42).setInteractive({useHandCursor:true});const action=()=>{soundEvent(this,'ui_confirm',{},'ui');row.action();};const entry={...row,action,rail,label,hit};
      hit.on('pointerover',()=>this.select(i));hit.on('pointerdown',()=>{this.select(i);action();});return entry;
    });
    this.select(Math.min(selected,rows.length-1));
    this.add.text(90,659,'↑ ↓  NAVEGAR     ENTER  SELECIONAR     ESC  VOLTAR',{fontFamily:'monospace',fontSize:'12px',color:'#a6c2b5'});
  }
  // Atualiza o índice selecionado, toca som quando muda e percorre as entradas:
  // destaca texto e redesenha o indicador apenas para o item ativo.
  select(index){
    if(this.selected!==undefined&&this.selected!==index)soundEvent(this,'ui_move',{},'ui');this.selected=index;this.menuEntries.forEach((entry,i)=>{const active=i===index;entry.label.setColor(active?'#f2e5be':'#c6cbbb');this.tweens.killTweensOf(entry.label);this.tweens.add({targets:entry.label,alpha:active?1:.78,duration:120});entry.rail.clear();if(active){const y=entry.label.y;entry.rail.lineStyle(2,0x79e2d4,.95).lineBetween(89,y,105,y).lineBetween(105,y,111,y-6);entry.rail.fillStyle(0xa8fff0,.95).fillCircle(88,y,3);entry.rail.lineStyle(1,0xc5ae7d,.7).lineBetween(120,y+16,376,y+16);}});
  }
  // Constrói as três opções públicas do menu principal.
  showMain(){
    this.reset();this.title('WOOD-01','T H E   L I G N U M   P R O T O C O L');
    this.items([{label:'JOGAR',action:()=>this.showPlay()},{label:'CONFIGURAÇÕES',action:()=>this.showSettings()},{label:'CONTROLES',action:()=>this.showControls()}],{y:300,step:70});
  }
  // Constrói opções de campanha. Continuar só aparece quando loadCampaign
  // retorna save válido; nova campanha solicita confirmação se já existir save.
  showPlay(){this.reset();this.title('JOGAR','CAMPANHA');const rows=[{label:'NOVA CAMPANHA',action:()=>{if(loadCampaign())this.confirmNew();else this.newGame();}}];if(loadCampaign())rows.push({label:'CONTINUAR',action:()=>this.continueGame()});rows.push({label:'VOLTAR',action:()=>this.showMain()});this.items(rows,{y:300,step:65,back:()=>this.showMain()});}
  // Limpa o save e inicia a campanha antes de abrir a introdução. Se a limpeza
  // falhar, apresenta erro e não inicia uma campanha sobre dados anteriores.
  newGame(){if(!clearCampaign()){this.showInfo('ERRO','Não foi possível iniciar um novo jogo.');return;}campaign.start();this.scene.start('IntroScene',{campaign:true});}
  // Lê o save válido e reconstrói o estado de campanha até a fase registrada.
  // A vitória abre o encerramento; checkpoints ausentes usam estados iniciais.
  // currentId e status diferenciam fase em andamento de conclusão aguardando
  // avanço. As chamadas complete/advance recompõem a ordem antes de iniciar a
  // cena; o snapshot escolhido é entregue para a restauração do checkpoint.
  continueGame(){const saved=loadCampaign();if(!saved){this.showMain();return;}if(saved.status==='victory'){this.scene.start('EndingScene');return;}campaign.start();if(saved.currentId==='core'||(saved.currentId==='sawmill'&&saved.status==='awaiting-stage')){campaign.complete();campaign.advance();campaign.complete();campaign.advance();const snapshot=saved.checkpoint||initialCoreSnapshot();campaign.checkpoint=snapshot;this.scene.start('CoreScene',{demo:false,snapshot});return;}if(saved.currentId==='sawmill'||saved.status==='awaiting-stage'){campaign.complete();campaign.advance();const snapshot=saved.checkpoint||initialMillSnapshot();campaign.checkpoint=snapshot;this.scene.start('SawmillScene',{demo:false,snapshot});return;}campaign.checkpoint=saved.checkpoint;this.scene.start('CampaignForestScene',{demo:false,snapshot:saved.checkpoint});}
  // A confirmação separa a intenção de iniciar uma campanha da remoção efetiva
  // do progresso. Cancelar devolve à escolha anterior sem limpar o save.
  confirmNew(){this.reset();this.title('NOVO JOGO');this.add.text(90,230,'O salvamento existente será apagado.',{...style,fontSize:'19px',wordWrap:{width:400}});this.items([{label:'CONFIRMAR',action:()=>this.newGame()},{label:'CANCELAR',action:()=>this.showPlay()}],{y:325,back:()=>this.showPlay()});}
  // Gera linhas de áudio a partir dos pares rótulo/chave. Cada callback altera
  // a preferência e reconstrói a página mantendo o índice selecionado.
  showSettings(selected=0){this.reset();this.title('CONFIGURAÇÕES','ÁUDIO');const keys=[['MÚSICA','music'],['EFEITOS','effects'],['INTERFACE','ui'],['SILÊNCIO','muted'],['GERAL','master']];const rows=keys.map(([label,key],i)=>({label:`${label}   ${key==='muted'?(audioSettings.muted?'SIM':'NÃO'):Math.round(audioSettings[key]*100)+'%'}`,action:()=>{changeAudio(key);this.showSettings(i);}}));rows.push({label:'VOLTAR',action:()=>this.showMain()});this.items(rows,{selected,back:()=>this.showMain()});}
  // Página de seleção de campanha existente no código; as opções dependem do save.
  showStages(){this.reset();this.title('FASES','CAMPANHA');const saved=loadCampaign(),rows=[{label:'FLORESTA CIBERNÉTICA',action:()=>{if(loadCampaign())this.confirmNew();else this.newGame();}}];if(saved?.completed?.includes('forest'))rows.push({label:'CONTINUAR CAMPANHA',action:()=>this.continueGame()});rows.push({label:'VOLTAR',action:()=>this.showMain()});this.items(rows,{y:315,back:()=>this.showMain()});}
  // Página técnica com pontos preparados de demonstração; ações iniciam cenas
  // com demo:true para não tratar a execução como progresso normal de campanha.
  showDemo(){this.reset();this.title('DEMONSTRAÇÃO','CAMPANHA');this.items([{label:'INÍCIO DA FLORESTA',action:()=>this.scene.start('CampaignForestScene',{demo:true})},{label:'COMBATE INTERMEDIÁRIO',action:()=>this.scene.start('CampaignForestScene',{demo:true,point:'middle'})},{label:'ARENA DO MINICHEFE',action:()=>this.scene.start('CampaignForestScene',{demo:true,point:'boss'})},{label:'SERRARIA MECÂNICA',action:()=>this.scene.start('SawmillScene',{demo:true})},{label:'NÚCLEO DA IA',action:()=>this.scene.start('CoreScene',{demo:true})},{label:'VOLTAR',action:()=>this.showMain()}],{back:()=>this.showMain()});}
  // Página técnica que abre a floresta original ou o protótipo de ação.
  showLegacy(){this.reset();this.title('VERSÕES DE TESTE');this.items([{label:'FLORESTA ORIGINAL',action:()=>this.scene.start('IntroScene',{campaign:false})},{label:'PROTÓTIPO DE AÇÃO',action:()=>this.scene.start('ArcadeScene')},{label:'VOLTAR',action:()=>this.showMain()}],{back:()=>this.showMain()});}
  // Encaminha os comandos de teclado e controle para a página de informação.
  showControls(){this.showInfo('CONTROLES','A/D, ←/→ / analógico, direcional • mover\nESPAÇO/W/↑ / A • pular e pulo duplo\nK/SHIFT / RB • dash   S / LT + direção • deslizar\nJ / Y • corte     L / X • plasma\nI / LB • mira     U / RT • sobrecarga\nE / B • interagir     ESC / MENU • pausa');}
  // Encaminha os créditos existentes para a página de informação.
  showCredits(){this.showInfo('CRÉDITOS','WOOD-01: The Lignum Protocol\nProjeto acadêmico • Tópicos Avançados I\nDesenvolvido com Phaser 3 e Vite.\nAudio original: sintese procedural para WOOD-01.\nRecursos visuais provisórios e originais.\nAnimações adicionais criadas com IA.');}
  // Recebe título e conteúdo, recria a interface e oferece retorno ao menu.
  showInfo(title,content){this.reset();this.title(title);this.add.text(90,225,content,{...style,fontSize:'19px',lineSpacing:11,wordWrap:{width:420},color:'#d2dac9'});this.items([{label:'VOLTAR',action:()=>this.showMain()}],{y:570,back:()=>this.showMain()});}
}
