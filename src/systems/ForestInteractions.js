import Phaser from 'phaser';
import Terminal from '../entities/Terminal.js';
import ForestGate from '../entities/ForestGate.js';
import {inputDevice} from './WoodInput.js';

export default class ForestInteractions {
  constructor(scene,level,player,missions) {
    this.scene=scene; this.player=player; this.missions=missions;
    this.terminals=level.terminals.map((p,i)=>new Terminal(scene,p.x,p.y,i+1,missions));
    this.gate=new ForestGate(scene,level.gate.x,level.gate.y);
    this.interactives=[...this.terminals,...scene.chests,this.gate];
    this.key=scene.input.keyboard.addKey('E');
    this.hint=scene.add.text(1256,696,'',{fontFamily:'monospace',fontSize:'13px',color:'#d6f5ed',backgroundColor:'#10272e',padding:{x:8,y:6},wordWrap:{width:310},align:'right'}).setOrigin(1,1).setScrollFactor(0).setDepth(12).setVisible(false);
  }
  get count() { return this.missions.get('restore').progress; }
  notify(text) { this.scene.notifications.show(text); }
  update(delta) {
    const pressed=Phaser.Input.Keyboard.JustDown(this.key)||this.player.inputActions.just('interact');
    const nearby=this.player.isDead()?null:this.interactives.find(object=>object.isNear(this.player));
    this.hint.setVisible(Boolean(nearby && nearby!==this.gate && !nearby.activated));
    const state=nearby===this.gate?this.gate.unlocked:nearby?.activated;
    if(nearby){const prompt=nearby.prompt();const label=inputDevice.current==='xbox'?prompt.replace(/^E\b/,'B'):prompt;if(this.hint.text!==label)this.hint.setText(label);}
    this.lastNearby=nearby;this.lastState=state;
    if(!nearby)return;
    if(!pressed)return;
    if(nearby===this.gate) {
      if(!this.gate.unlocked) this.notify(`ACESSO BLOQUEADO • REDES ${this.count}/3`);
      else {
        this.player.startInteraction();
        this.gate.open(()=>{
          this.missions.complete('gate');this.missions.complete('forest');
          this.scene.scene.start('VictoryScene', { missionSummary: this.missions.current });
        });
      }
    } else {
      if(nearby.activated)return;
      this.player.startInteraction();
      this.notify(nearby.interact()); this.gate.setProgress(this.count);
    }
  }
}
