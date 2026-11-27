import Phaser from 'phaser';
import {openGate} from '../systems/ObjectAnimations.js';

export default class ForestGate extends Phaser.GameObjects.Container {
  constructor(scene,x,y) {
    super(scene,x,y); scene.add.existing(this); this.setDepth(2); this.unlocked=false;
    const g=scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x24343c).fillRect(-105,-280,210,280);
    const door=scene.make.graphics({x:0,y:0,add:false});this.door=door;
    for(let i=0;i<8;i++) {
      door.fillStyle(i%2 ? 0x775435 : 0x926b42).fillRect(-85+i*22,-254,20,254);
      door.lineStyle(1,0xb48a54).lineBetween(-80+i*22,-230,-80+i*22,-20);
    }
    g.fillStyle(0x536872).fillRect(-109,-285,218,24).fillRect(-110,-265,22,265).fillRect(88,-265,22,265).fillRect(-88,-160,176,20).fillRect(-88,-46,176,16);
    door.fillStyle(0x536872).fillRect(-88,-160,176,20).fillRect(-88,-46,176,16);
    for(let i=0;i<7;i++) g.fillStyle(i%2?0x26343e:0xe59748).fillRect(-90+i*28,-280,24,13);
    g.fillStyle(0x142932).fillRect(-68,-124,54,45);
    this.panel=scene.add.rectangle(-41,-101,38,24,0x399bb5);
    this.lights=[-62,0,62].map(x=>scene.add.rectangle(x,-247,20,7,0xe59748));
    this.label=scene.add.text(0,-310,'PORTÃO • BLOQUEADO',{fontFamily:'monospace',fontSize:'17px',color:'#edb47b'}).setOrigin(0.5);
    this.add([g,door,this.panel,...this.lights,this.label]);
  }
  open(onComplete) { return openGate(this.scene,this,onComplete); }
  setProgress(count) {
    this.unlocked=count===3;
    this.lights.forEach((light,index)=>light.setFillStyle(index<count ? 0x8ce6a8 : 0xe59748));
    this.panel.setFillStyle(this.unlocked?0x8ce6a8:0x399bb5);
    this.label.setText(this.unlocked?'PORTÃO • LIBERADO':'PORTÃO • BLOQUEADO').setColor(this.unlocked?'#a5edbd':'#edb47b');
  }
  isNear(player) { return Math.abs(player.x-this.x)<120 && Math.abs(player.body.bottom-this.y)<70; }
  prompt() { return this.unlocked?'[E] ACESSAR SERRARIA':'[E] PORTÃO BLOQUEADO • ATIVE AS 3 REDES'; }
}
