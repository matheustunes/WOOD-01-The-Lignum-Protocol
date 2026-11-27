import ArcadeScene from './ArcadeScene.js';
import { CAMPAIGN_FOREST } from '../levels/campaignForest.js';
import { campaign } from '../systems/campaign.js';
import ForestVisualPrototype from '../systems/ForestVisualPrototype.js';
import { initialSnapshot,initialMillSnapshot,saveCampaign,normalizeSnapshot } from '../systems/CampaignSave.js';
import NarrativeEvents from '../systems/NarrativeEvents.js';
import {button,resultFrame} from '../systems/ui.js';

export default class CampaignForestScene extends ArcadeScene {
  constructor(){super('CampaignForestScene');}
  init(data={}){this.runData=data;}
  getLevel(){return CAMPAIGN_FOREST;}
  onPadBack(){if(this.finished)this.scene.start('MenuScene');}
  handleEscape(){this.overlayVisibility={narrative:this.narrative.panel.visible,hint:this.hint.visible,tips:this.interfaceTips.panel.visible};this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);this.scene.launch('CampaignPauseScene',{stageKey:this.sys.settings.key});this.scene.pause();}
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
  saveCheckpoint(point){
    const p=this.player;
    this.checkpoint={x:point.x,waves:this.director.index,hp:Math.max(50,p.hp),
      weapon:{double:this.weapon.double,spread:this.weapon.spread,rapidRemaining:Math.max(0,this.weapon.rapidUntil-p.now)},
      upgrades:[...p.powerUps.upgrades],shieldRemaining:Math.max(0,p.powerUps.shieldUntil-p.now),
      opened:this.chests.map(c=>c.opened),logs:this.logs.map(log=>!log.active),tutorial:this.interfaceTips.export()};
    if(!this.demo)campaign.checkpoint=this.checkpoint;
  }
  restoreCheckpoint(snapshot){
    const stage=this.sys.settings.key==='CoreScene'?'core':this.sys.settings.key==='SawmillScene'?'sawmill':'forest';
    snapshot=normalizeSnapshot(snapshot,stage);
    // Older saves may place WOOD inside a ground-level cover on respawn.
    const cover=this.level.covers.find(c=>snapshot.x+18>c.x&&snapshot.x-18<c.x+c.w);
    if(cover){const left=cover.x-19,right=cover.x+cover.w+19;snapshot={...snapshot,x:Math.abs(snapshot.x-left)<Math.abs(right-snapshot.x)?left:right};}
    this.interfaceTips.restore(snapshot.tutorial);
    this.checkpoint=snapshot;this.director.index=snapshot.waves;
    this.player.respawn({x:snapshot.x,y:620});this.player.hp=snapshot.hp;
    this.weapon.double=snapshot.weapon.double;this.weapon.spread=snapshot.weapon.spread;
    this.weapon.rapidUntil=this.player.now+snapshot.weapon.rapidRemaining;
    for(const upgrade of snapshot.upgrades)this.player.powerUps.unlock(upgrade);
    this.player.powerUps.shieldUntil=this.player.now+snapshot.shieldRemaining;
    this.chests.forEach((chest,i)=>{if(snapshot.opened[i]){chest.opened=true;chest.base.setFillStyle(0x455b4d);chest.lock.setFillStyle(0x92e8a8);chest.art?.setTint(0x789381).setAlpha(.7);}});
    this.logs.forEach((log,i)=>{if(snapshot.logs[i]){log.body.enable=false;log.destroy();}});
    this.cameras.main.centerOn(snapshot.x,360);
  }
  update(time,delta){
    super.update(time,delta);
    this.visualPrototype.update();
    this.narrative.update();
    if(this.finished||this.player.isDead()||this.director.wave||this.director.pending||this.director.enemies.length||this.boss)return;
    const point=this.level.checkpoints.findLast(p=>this.player.x>=p.x&&this.director.index>=p.waves);
    if(point&&(!this.checkpoint||point.x>this.checkpoint.x))this.saveCheckpoint(point);
  }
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
  win(){
    if(this.finished)return;this.finished=true;this.physics.pause();
    this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);
    let next;if(!this.demo){this.saveCheckpoint({x:20700});next=initialMillSnapshot(this.checkpoint);campaign.complete();saveCampaign(next,'sawmill');}
    resultFrame(this,'FLORESTA CONCLUÍDA',this.demo?'DEMONSTRAÇÃO CONCLUÍDA':'Próximo destino: Serraria Mecânica');
    if(!this.demo)button(this,640,390,'SEGUIR PARA A SERRARIA',()=>{campaign.advance();this.scene.start('SawmillScene',{snapshot:next});},430).forEach(o=>o.setScrollFactor(0).setDepth(31));
    button(this,640,this.demo?420:460,'VOLTAR AO MENU',()=>this.scene.start('MenuScene'),430).forEach(o=>o.setScrollFactor(0).setDepth(31));
  }
}
