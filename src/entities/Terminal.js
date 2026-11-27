import Phaser from 'phaser';
import {activateTerminal} from '../systems/ObjectAnimations.js';

export default class Terminal extends Phaser.GameObjects.Container {
  constructor(scene, x, y, index, missions) {
    super(scene, x, y);
    scene.add.existing(this); this.setDepth(2);
    this.index = index; this.missions = missions;
    const g = scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x775232).fillRect(-25,-74,50,74);
    g.fillStyle(0xb88a53).fillRect(-21,-71,5,66);
    g.fillStyle(0x3a505b).fillRect(-29,-68,58,48).fillRect(-31,-8,62,8);
    g.fillStyle(0x122936).fillRect(-22,-61,44,34);
    this.screen = scene.add.rectangle(0,-44,32,20,0x61d8ff);
    this.light = scene.add.rectangle(19,-15,5,5,0xe59748);
    this.label = scene.add.text(0,-92,`REDE 0${index}`,{fontFamily:'monospace',fontSize:'14px',color:'#a0c2c0'}).setOrigin(0.5);
    this.add([g,this.screen,this.light,this.label]);
  }
  isNear(player) { return Math.abs(player.x-this.x)<85 && Math.abs(player.body.bottom-this.y)<65; }
  get activated() { return this.missions.hasContribution('restore', `terminal-${this.index}`); }
  interact() {
    if (this.activated) return 'Terminal já conectado à rede.';
    if (!this.missions.updateProgress('restore', `terminal-${this.index}`)) return 'Terminal indisponível.';
    this.screen.setFillStyle(0x8ce6a8); this.light.setFillStyle(0x8ce6a8);
    this.label.setText(`REDE 0${this.index} • ON`).setColor('#a5edbd');
    activateTerminal(this.scene,this);
    return `TERMINAL 0${this.index} CONECTADO`;
  }
  prompt() { return this.activated ? '' : 'E — Ativar'; }
}
