import ArcadeScene from './ArcadeScene.js';
import CampaignForestScene from './CampaignForestScene.js';
import {CORE} from '../levels/core.js';
import {createMillEnemyTextures} from '../entities/MillEnemy.js';
import CoreEnemy from '../entities/CoreEnemy.js';
import LignumBoss from '../entities/NexusBoss.js';
import CoreHazards from '../systems/CoreHazards.js';
import NarrativeEvents from '../systems/NarrativeEvents.js';
import {button,resultFrame} from '../systems/ui.js';
import {campaign} from '../systems/campaign.js';
import {initialCoreSnapshot,saveVictory} from '../systems/CampaignSave.js';

class CoreNarrative extends NarrativeEvents{
  update(){const p=this.scene.player;if(!this.seen.has('core-wake'))this.show('core-wake','WOOD-01','As raízes estão ligadas ao coração de LIGNUM. Ainda posso libertá-las.');else if(!this.seen.has('core-record')&&p.x>7200&&!this.scene.director.wave)this.show('core-record','LIGNUM','Eu preservei os dados. A floresta era apenas matéria.');else if(!this.seen.has('core-boss')&&p.x>17000&&!this.scene.director.wave)this.show('core-boss','WOOD-01','Uma floresta viva não pertence a ninguém.');const now=this.scene.time.now;if(this.panel.visible){this.panel.setAlpha(Math.max(0,Math.min(1,(now-this.started)/180,(this.until-now)/250)));if(now>=this.until)this.panel.setVisible(false);else if(this.text.text.length<this.message.length)this.text.setText(this.message.slice(0,Math.floor((now-this.started)/24)));}}
}
export default class CoreScene extends CampaignForestScene{
  constructor(){super();this.sys.settings.key='CoreScene';}
  getLevel(){return CORE;}
  createEncounterEnemy(type,x,y){return new CoreEnemy(this,type,x,y);}
  create(){ArcadeScene.prototype.create.call(this);createMillEnemyTextures(this);
    this.far=this.add.tileSprite(0,0,1280,620,'core-background-v1').setOrigin(0).setScrollFactor(0).setDepth(-1.8).setAlpha(.86).setTileScale(.8,1);
    this.add.rectangle(0,0,1280,620,0x1a1019,.25).setOrigin(0).setScrollFactor(0).setDepth(-1.7);
    this.near=this.add.graphics().setScrollFactor(.5,0).setDepth(-1.55);for(let x=80;x<this.level.width;x+=340){this.near.lineStyle(4,0x5b3437,.45).lineBetween(x,0,x+20,170).lineBetween(x+20,170,x+75,210);this.near.lineStyle(2,0x73cac3,.4).lineBetween(x+20,170,x+75,210);}
    this.glow=this.add.rectangle(640,310,1280,620,0xff3838,0).setScrollFactor(0).setDepth(-1.4);
    this.hazards=new CoreHazards(this);this.narrative=new CoreNarrative(this);this.demo=Boolean(this.runData.demo);
    this.checkpoint=this.demo?null:initialCoreSnapshot(this.runData.transfer);if(this.runData.snapshot)this.restoreCheckpoint(this.runData.snapshot);else if(this.runData.transfer)this.restoreCheckpoint(this.checkpoint);
  }
  update(time,delta){ArcadeScene.prototype.update.call(this,time,delta);this.far.tilePositionX=this.cameras.main.scrollX*.3;this.hazards.update(time);this.narrative.update();if(this.boss?.stage===3)this.glow.setAlpha(.035+.025*Math.sin(time/350));
    if(this.finished||this.player.isDead()||this.director.wave||this.director.pending||this.director.enemies.length||this.boss)return;
    const point=this.level.checkpoints.findLast(p=>this.player.x>=p.x&&this.director.index>=p.waves);if(point&&(!this.checkpoint||point.x>this.checkpoint.x))this.saveCheckpoint(point);
    if(this.director.complete&&this.player.x>17450)this.boss=new LignumBoss(this,this.level.bossX,545);
  }
  win(){if(this.finished)return;this.finished=true;this.physics.pause();this.narrative.panel.setVisible(false);this.hint.setVisible(false);this.hintFrame.setVisible(false);this.interfaceTips.panel.setVisible(false);if(!this.demo){campaign.complete();saveVictory();}resultFrame(this,'NÚCLEO LIBERTADO',this.demo?'DEMONSTRAÇÃO CONCLUÍDA':'LIGNUM FOI DERROTADO');button(this,640,420,this.demo?'VOLTAR AO MENU':'CONTINUAR',()=>this.scene.start(this.demo?'MenuScene':'EndingScene'),430).forEach(o=>o.setScrollFactor(0).setDepth(31));}
}
