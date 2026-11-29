/* Sobreposição de pausa para as fases da campanha: oferece retomada, salvamento,
 * controles, áudio e confirmação de saída usando as interfaces compartilhadas. */
import Phaser from 'phaser';
import {button,textStyle} from '../systems/ui.js';
import {saveCampaign} from '../systems/CampaignSave.js';
import {audioSettings,changeAudio} from '../systems/AudioSettings.js';

// Herda os sistemas de cena do Phaser; stageKey identifica a fase pausada para
// que o mesmo componente possa ser reutilizado nas três fases da campanha.
export default class CampaignPauseScene extends Phaser.Scene{
  // super inicializa Phaser.Scene e fornece a chave usada pelo Scene Manager.
  constructor(){super('CampaignPauseScene');}
  // O Phaser chama init ao iniciar a cena. data.stageKey vem da fase solicitante;
  // || usa a floresta se a chave não for fornecida.
  init(data={}){this.stageKey=data.stageKey||'CampaignForestScene';}
  // Monta a página principal e registra Escape. O callback de SHUTDOWN remove
  // o listener para evitar duplicações em pausas posteriores.
  create(){this.showMain();this.onEscape=e=>{if(!e.repeat)this.resumeGame();};this.input.keyboard.on('keydown-ESC',this.onEscape);this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.input.keyboard.off('keydown-ESC',this.onEscape));}
  // Recebe o título e recria os elementos da página. slice faz uma cópia da
  // lista antes de destroy modificar os filhos; os desenhos definem o painel.
  reset(title){this.children.list.slice().forEach(child=>child.destroy());this.add.rectangle(640,360,1280,720,0x061316,.84);const g=this.add.graphics();g.fillStyle(0x10211e,.9).fillRoundedRect(370,45,540,625,12);g.lineStyle(5,0x735238,.9).strokeRoundedRect(370,45,540,625,12);g.lineStyle(1,0x67c5c1,.8).lineBetween(392,145,888,145).lineBetween(392,595,888,595);g.lineStyle(2,0x8f6f48,.8).lineBetween(392,115,410,95).lineBetween(888,115,870,95);this.add.text(640,105,title,{...textStyle,fontSize:'36px',color:'#e5e3c8'}).setOrigin(.5);}
  // Mostra ações da pausa e uma mensagem opcional. O salvamento usa o último
  // checkpoint da fase, inclui o tutorial e não grava em modo de demonstração.
  showMain(message=''){
    this.padView='main';
    this.reset('SISTEMA EM PAUSA');
    button(this,640,190,'CONTINUAR',()=>this.resumeGame(),400);
    button(this,640,265,'SALVAR PROGRESSO',()=>{const s=this.scene.get(this.stageKey);if(s.demo)this.showMain('Demonstração não salva campanha.');else {s.checkpoint.tutorial=s.interfaceTips.export();const stage=this.stageKey==='CoreScene'?'core':this.stageKey==='SawmillScene'?'sawmill':'forest';this.showMain(saveCampaign(s.checkpoint,stage)?'Salvo no último checkpoint.':'Não foi possível salvar.');}},400);
    button(this,640,340,'CONTROLES',()=>this.showControls(),400);
    button(this,640,415,'CONFIGURAÇÕES',()=>this.showSettings(),400);
    button(this,640,490,'SAIR PARA O MENU',()=>this.confirmExit(),400);
    this.add.text(640,570,message||'ESC • continuar',{...textStyle,fontSize:'16px',color:'#aadbd2'}).setOrigin(.5);
  }
  // Mostra os comandos de teclado e controle e oferece retorno ao menu de pausa.
  showControls(){this.padView='sub';this.reset('CONTROLES');this.add.text(640,300,'A/D, ←/→ / ANALÓGICO, DIRECIONAL • MOVER\n\nESPAÇO/W/↑ / A • PULAR     J / Y • CORTE\n\nL / X • PLASMA     I / LB • MIRA\n\nK/SHIFT / RB • DASH     S / LT + DIREÇÃO • DESLIZAR\n\nU / RT • SOBRECARGA     E / B • INTERAGIR\n\nESC / MENU • PAUSA',{...textStyle,align:'center',fontSize:'17px'}).setOrigin(.5);button(this,640,550,'VOLTAR',()=>this.showMain());}
  // Cria uma linha por categoria. O callback altera a preferência e reconstrói
  // a página para exibir o novo valor; muted é formatado como SIM ou NÃO.
  showSettings(){this.padView='sub';this.reset('ÁUDIO');const row=(y,label,key)=>button(this,640,y,`${label}: ${key==='muted'?(audioSettings.muted?'SIM':'NÃO'):Math.round(audioSettings[key]*100)+'%'}`,()=>{changeAudio(key);this.showSettings();},400);row(190,'MÚSICA','music');row(265,'EFEITOS','effects');row(340,'INTERFACE','ui');row(415,'SILÊNCIO','muted');row(475,'GERAL','master');button(this,640,535,'VOLTAR',()=>this.showMain());}
  // Exibe a confirmação porque sair pode descartar o progresso não salvo.
  // Confirmar encerra a fase e abre MenuScene; cancelar volta à página principal.
  confirmExit(){this.padView='sub';this.reset('SAIR PARA O MENU?');this.add.text(640,270,'O progresso desde o último salvamento\npode ser perdido.',{...textStyle,fontSize:'20px',align:'center'}).setOrigin(.5);button(this,640,380,'SAIR',()=>{this.scene.stop(this.stageKey);this.scene.start('MenuScene');});button(this,640,460,'CANCELAR',()=>this.showMain());}
  // No menu principal do controle, voltar retoma a fase; em subpáginas,
  // retorna ao menu de pausa, preservando a fase pausada.
  onPadBack(){if(this.padView==='main')this.resumeGame();else this.showMain();}
  // Obtém a fase pela chave, limpa teclas e restaura as visibilidades que foram
  // guardadas ao pausar. Em seguida resume a fase e encerra esta sobreposição.
  resumeGame(){const s=this.scene.get(this.stageKey);s.input.keyboard.resetKeys();if(s.overlayVisibility){s.narrative.panel.setVisible(s.overlayVisibility.narrative);s.hint.setVisible(s.overlayVisibility.hint);s.hintFrame.setVisible(s.overlayVisibility.hint);s.interfaceTips.panel.setVisible(s.overlayVisibility.tips);s.overlayVisibility=null;}this.scene.resume(this.stageKey);this.scene.stop();}
}
