/* Primeira fase da campanha. Especializa a cena de ação compartilhada com
 * cenário de floresta, narrativa, checkpoints e transição para a serraria. */
import ArcadeScene from './ArcadeScene.js';
import { CAMPAIGN_FOREST } from '../levels/campaignForest.js';
import { campaign } from '../systems/campaign.js';
import ForestVisualPrototype from '../systems/ForestVisualPrototype.js';
import { initialSnapshot,initialMillSnapshot,saveCampaign,normalizeSnapshot } from '../systems/CampaignSave.js';
import NarrativeEvents from '../systems/NarrativeEvents.js';
import {button,resultFrame} from '../systems/ui.js';

// Herda ArcadeScene: super.create e super.update constroem e atualizam os
// componentes comuns, enquanto esta classe acrescenta regras da campanha.
export default class CampaignForestScene extends ArcadeScene {
  // Passa a chave da cena ao construtor da classe base.
  constructor(){super('CampaignForestScene');}
  // Guarda os dados de inicialização fornecidos pelo Scene Manager para create.
  init(data={}){this.runData=data;}
  // Sobrescreve o mapa padrão da classe base com os dados da floresta.
  getLevel(){return CAMPAIGN_FOREST;}
  // Ao terminar a fase, o comando de voltar pode abrir o menu.
  onPadBack(){if(this.finished)this.scene.start('MenuScene');}
  // Guarda a visibilidade das sobreposições, esconde-as, lança a cena de pausa
  // e pausa esta cena. A pausa restaura esses valores ao retomar.
  handleEscape(){this.overlayVisibility={narrative:this.narrative.panel.visible,hint:this.hint.visible,tips:this.interfaceTips.panel.visible};this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);this.scene.launch('CampaignPauseScene',{stageKey:this.sys.settings.key});this.scene.pause();}
  // Chamado pelo Phaser ao iniciar: monta a base Arcade, camadas visuais e
  // narrativa. Depois restaura um snapshot ou prepara um ponto de demonstração.
  create(){
    super.create();
    this.visualPrototype=new ForestVisualPrototype(this);
    this.narrative=new NarrativeEvents(this);
    this.demo=Boolean(this.runData.demo);
    this.checkpoint=this.demo?null:initialSnapshot();
    if(this.runData.snapshot)this.restoreCheckpoint(this.runData.snapshot);
    else if(this.demo && this.runData.point){
      const point=this.runData.point==='boss'?{x:20700,waves:8}:{x:10900,waves:4};
      this.player.respawn({x:point.x,y:620});this.director.index=point.waves;
      this.cameras.main.centerOn(point.x,360);
    }
  }
  // Recebe a posição de um checkpoint e captura onda, vida, armas, melhorias,
  // escudo, baús, troncos e tutorial. map transforma os objetos em booleanos;
  // os tempos restantes são limitados a zero para não salvar durações negativas.
  saveCheckpoint(point){
    const p=this.player;
    this.checkpoint={x:point.x,waves:this.director.index,hp:Math.max(50,p.hp),
      weapon:{double:this.weapon.double,spread:this.weapon.spread,rapidRemaining:Math.max(0,this.weapon.rapidUntil-p.now)},
      upgrades:[...p.powerUps.upgrades],shieldRemaining:Math.max(0,p.powerUps.shieldUntil-p.now),
      opened:this.chests.map(c=>c.opened),logs:this.logs.map(log=>!log.active),tutorial:this.interfaceTips.export()};
    if(!this.demo)campaign.checkpoint=this.checkpoint;
  }
  // Recebe um estado salvo, identifica a fase pela chave e migra coordenadas
  // legadas antes de restaurar o personagem, progresso e objetos interativos.
  restoreCheckpoint(snapshot){
    const stage=this.sys.settings.key==='CoreScene'?'core':this.sys.settings.key==='SawmillScene'?'sawmill':'forest';
    snapshot=normalizeSnapshot(snapshot,stage);
    // Salvamentos antigos podem posicionar WOOD dentro de uma cobertura ao reaparecer.
    const cover=this.level.covers.find(c=>snapshot.x+18>c.x&&snapshot.x-18<c.x+c.w);
    // Se a posição antiga atravessa uma cobertura, compara a distância aos dois
    // lados e cria uma cópia do snapshot com x seguro no lado mais próximo.
    if(cover){const left=cover.x-19,right=cover.x+cover.w+19;snapshot={...snapshot,x:Math.abs(snapshot.x-left)<Math.abs(right-snapshot.x)?left:right};}
    this.interfaceTips.restore(snapshot.tutorial);
    this.checkpoint=snapshot;this.director.index=snapshot.waves;
    this.player.respawn({x:snapshot.x,y:620});this.player.hp=snapshot.hp;
    this.weapon.double=snapshot.weapon.double;this.weapon.spread=snapshot.weapon.spread;
    // Os tempos salvos são durações restantes, não instantes absolutos. Somar
    // ao relógio atual recompõe o prazo para tiro rápido e escudo após restauração.
    this.weapon.rapidUntil=this.player.now+snapshot.weapon.rapidRemaining;
    for(const upgrade of snapshot.upgrades)this.player.powerUps.unlock(upgrade);
    // As melhorias permanentes acima são reativadas pelo gerenciador; o escudo
    // temporário recebe seu prazo a partir do mesmo relógio do jogador.
    this.player.powerUps.shieldUntil=this.player.now+snapshot.shieldRemaining;
    // Cada índice do array salvo corresponde a um objeto do mapa. Baús abertos
    // têm aparência atualizada; troncos destruídos têm corpo desativado e são removidos.
    this.chests.forEach((chest,i)=>{if(snapshot.opened[i]){chest.opened=true;chest.base.setFillStyle(0x455b4d);chest.lock.setFillStyle(0x92e8a8);chest.art?.setTint(0x789381).setAlpha(.7);}});
    this.logs.forEach((log,i)=>{if(snapshot.logs[i]){log.body.enable=false;log.destroy();}});
    this.cameras.main.centerOn(snapshot.x,360);
  }
  // O Phaser fornece time e delta em milissegundos a cada quadro. A classe
  // base atualiza combate e física; esta cena atualiza fundo e narrativa.
  update(time,delta){
    super.update(time,delta);
    this.visualPrototype.update();
    this.narrative.update();
    if(this.finished||this.player.isDead()||this.director.wave||this.director.pending||this.director.enemies.length||this.boss)return;
    // findLast escolhe o último checkpoint cuja posição e onda já foram alcançadas.
    // A atualização só acontece fora de encontros e se o ponto for mais avançado.
    const point=this.level.checkpoints.findLast(p=>this.player.x>=p.x&&this.director.index>=p.waves);
    if(point&&(!this.checkpoint||point.x>this.checkpoint.x))this.saveCheckpoint(point);
  }
  // Trata derrota uma vez, pausa a física e mostra opções de checkpoint, reinício
  // ou menu. No modo normal, também informa a derrota ao estado da campanha.
  finish(){
    if(this.finished)return;this.finished=true;this.physics.pause();
    this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);
    if(!this.demo)campaign.gameOver();
    resultFrame(this,'CONEXÃO PERDIDA');
    const action=(y,label,fn)=>button(this,640,y,label,fn,430).forEach(o=>o.setScrollFactor(0).setDepth(31));
    if(this.checkpoint)action(335,'CONTINUAR DO CHECKPOINT',()=>{if(!this.demo)campaign.retry();this.scene.restart({demo:this.demo,snapshot:this.checkpoint});});
    action(405,'REINICIAR FASE',()=>{if(!this.demo){campaign.retry();campaign.checkpoint=null;}this.scene.restart({demo:this.demo});});
    action(475,'VOLTAR AO MENU',()=>this.scene.start('MenuScene'));
  }
  // Ao concluir a floresta, pausa a física. Fora da demonstração, prepara o
  // snapshot da serraria, registra a conclusão e tenta salvá-lo antes da transição.
  win(){
    if(this.finished)return;this.finished=true;this.physics.pause();
    this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);
    let next;if(!this.demo){this.saveCheckpoint({x:20700});next=initialMillSnapshot(this.checkpoint);campaign.complete();saveCampaign(next,'sawmill');}
    resultFrame(this,'FLORESTA CONCLUÍDA',this.demo?'DEMONSTRAÇÃO CONCLUÍDA':'Próximo destino: Serraria Mecânica');
    if(!this.demo)button(this,640,390,'SEGUIR PARA A SERRARIA',()=>{campaign.advance();this.scene.start('SawmillScene',{snapshot:next});},430).forEach(o=>o.setScrollFactor(0).setDepth(31));
    button(this,640,this.demo?420:460,'VOLTAR AO MENU',()=>this.scene.start('MenuScene'),430).forEach(o=>o.setScrollFactor(0).setDepth(31));
  }
}
