/* Segunda fase da campanha: combina a base Arcade com cenários industriais,
 * inimigos da serraria, armadilhas, narrativa, checkpoint e minichefe. */
import ArcadeScene from './ArcadeScene.js';
import CampaignForestScene from './CampaignForestScene.js';
import {SAWMILL} from '../levels/sawmill.js';
import MillEnemy,{createMillEnemyTextures} from '../entities/MillEnemy.js';
import MillBoss from '../entities/MillBoss.js';
import MillHazards from '../systems/MillHazards.js';
import NarrativeEvents from '../systems/NarrativeEvents.js';
import {button,resultFrame} from '../systems/ui.js';
import {campaign} from '../systems/campaign.js';
import {initialMillSnapshot,initialCoreSnapshot,saveCampaign} from '../systems/CampaignSave.js';

// Especializa NarrativeEvents com transmissões acionadas pela posição do jogador.
class MillNarrative extends NarrativeEvents{
  // Chamado por quadro. seen impede repetir mensagens; os limites em x e a
  // ausência de onda ativa definem os momentos das transmissões posteriores.
  // O relógio da cena controla opacidade e revelação gradual das letras.
  update(){const p=this.scene.player;if(!this.seen.has('mill-wake'))this.show('mill-wake','WOOD-01','As raízes alimentam as máquinas. A floresta está sendo consumida.');else if(!this.seen.has('mill-record')&&p.x>7000&&!this.scene.director.wave)this.show('mill-record','LIGNUM','A produção não pode parar. Toda matéria será aproveitada.');else if(!this.seen.has('mill-boss')&&p.x>16000&&!this.scene.director.wave)this.show('mill-boss','WOOD-01','MILL-02, o carrasco da serraria, protege a saída.');const now=this.scene.time.now;if(this.panel.visible){this.panel.setAlpha(Math.max(0,Math.min(1,(now-this.started)/180,(this.until-now)/250)));if(now>=this.until)this.panel.setVisible(false);else if(this.text.text.length<this.message.length)this.text.setText(this.message.slice(0,Math.floor((now-this.started)/24)));}}
}
// Herda recuperação de checkpoint e pausa de CampaignForestScene; usa os
// métodos de criação e atualização da base Arcade explicitamente nesta fase.
export default class SawmillScene extends CampaignForestScene{
  // super inicializa a classe base e a chave é ajustada para identificar a serraria.
  constructor(){super();this.sys.settings.key='SawmillScene';}
  // Retorna os dados do mapa usados pela implementação compartilhada.
  getLevel(){return SAWMILL;}
  // Recebe tipo e posição e cria o arquétipo específico quando uma onda solicita.
  createEncounterEnemy(type,x,y){return new MillEnemy(this,type,x,y);}
  // Cria componentes Arcade e texturas; monta parallax, partículas e perigos.
  // tileSprite repete a textura; scrollFactor controla como camadas acompanham a câmera.
  create(){
    ArcadeScene.prototype.create.call(this);createMillEnemyTextures(this);
    this.far=this.add.tileSprite(0,0,1280,620,'sawmill-background-v1').setOrigin(0).setScrollFactor(0).setDepth(-1.8).setAlpha(.86).setTileScale(.8,1);
    this.add.rectangle(0,0,1280,620,0x111b1c,.28).setOrigin(0).setScrollFactor(0).setDepth(-1.7);
    // A camada próxima percorre x até a largura do mapa e desenha detalhes
    // em intervalos fixos. scrollFactor menor que 1 cria deslocamento relativo
    // à câmera; ela é visual e não cria corpos para colisão.
    this.near=this.add.graphics().setScrollFactor(.55,0).setDepth(-1.55);for(let x=110;x<this.level.width;x+=260){this.near.lineStyle(4,0x243d3b,.55).lineBetween(x,0,x,190).lineBetween(x+12,0,x+12,145);this.near.fillStyle(0x7b593d,.4).fillRect(x-12,175,36,13);this.near.lineStyle(1,0x7fc6b8,.45).lineBetween(x,0,x,140);}
    // Cria doze partículas decorativas; cada tween alterna posição e opacidade
    // continuamente, sem alterar colisões ou estado dos encontros.
    this.motes=[];for(let i=0;i<12;i++){const mote=this.add.circle(35+i*108,170+(i*73)%370,2,i%3?0xe6ad72:0x8fc9c2,.3).setScrollFactor(0).setDepth(-1.6);this.tweens.add({targets:mote,y:mote.y-35,alpha:.05,duration:1700+(i%4)*300,yoyo:true,repeat:-1});this.motes.push(mote);}
    this.saws.forEach(saw=>{saw.originX=saw.x;});this.hazards=new MillHazards(this);this.narrative=new MillNarrative(this);this.demo=Boolean(this.runData.demo);
    // Demonstração não mantém checkpoint de campanha. Caso exista snapshot ou
    // transferência, restaura as melhorias e estados no formato da serraria.
    this.checkpoint=this.demo?null:initialMillSnapshot(this.runData.transfer);if(this.runData.snapshot)this.restoreCheckpoint(this.runData.snapshot);else if(this.runData.transfer)this.restoreCheckpoint(this.checkpoint);
  }
  // Chamado por quadro com time e delta em milissegundos. A base Arcade cuida do
  // combate; a cena desloca o fundo, move serras e atualiza perigos e narrativa.
  update(time,delta){
    // call executa a atualização da base com esta cena como this. Para cada
    // serra, sin oscila em torno de originX com amplitude 55; o índice desloca
    // a fase da oscilação e body.reset atualiza a posição física.
    ArcadeScene.prototype.update.call(this,time,delta);this.far.tilePositionX=this.cameras.main.scrollX*.3;this.saws.forEach((saw,i)=>saw.body.reset(saw.originX+Math.sin(time/1200+i)*55,saw.y));this.hazards.update(time);this.narrative.update();
    if(this.finished||this.player.isDead()||this.director.wave||this.director.pending||this.director.enemies.length||this.boss)return;
    // Fora de encontros, encontra o último checkpoint alcançado por posição e onda.
    // A conclusão das ondas e a posição do jogador determinam a criação do chefe.
    const point=this.level.checkpoints.findLast(p=>this.player.x>=p.x&&this.director.index>=p.waves);if(point&&(!this.checkpoint||point.x>this.checkpoint.x))this.saveCheckpoint(point);
    if(this.director.complete&&this.player.x>16550)this.boss=new MillBoss(this,this.level.bossX,545);
  }
  // Registra a conclusão uma vez, pausa a física e prepara a entrada no núcleo.
  // Demonstração retorna ao menu e não grava o progresso da campanha.
  win(){if(this.finished)return;this.finished=true;this.physics.pause();this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);let next;if(!this.demo){this.saveCheckpoint({x:16500});next=initialCoreSnapshot(this.checkpoint);campaign.complete();saveCampaign(next,'core');}resultFrame(this,'SERRARIA CONCLUÍDA',this.demo?'DEMONSTRAÇÃO CONCLUÍDA':'Próximo destino: Núcleo da IA');if(!this.demo)button(this,640,390,'SEGUIR PARA O NÚCLEO',()=>{campaign.advance();this.scene.start('CoreScene',{snapshot:next});},430).forEach(o=>o.setScrollFactor(0).setDepth(31));button(this,640,this.demo?420:460,'VOLTAR AO MENU',()=>this.scene.start('MenuScene'),430).forEach(o=>o.setScrollFactor(0).setDepth(31));}
}
