import Phaser from 'phaser';
import {inputDevice} from '../systems/WoodInput.js';
export default class Chest extends Phaser.GameObjects.Container {
  constructor(scene, data, index) {
    super(scene, data.x, data.y); scene.add.existing(this); this.setDepth(2);
    Object.assign(this, { reward: data.reward, upgrade: data.upgrade, secret: Boolean(data.secret), opened: false, index });
    const g = scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x926239).fillRect(-27,-35,54,35);g.fillStyle(0x415966).fillRect(-28,-29,56,6).fillRect(-28,-9,56,5);
    this.lid = scene.add.rectangle(0,-38,58,9,0xb68750);
    this.lock = scene.add.rectangle(0,-23,9,14,0x6bd9fa);
    this.add([g,this.lid,this.lock]);
  }
  get activated() { return this.opened; }
  isNear(player) { return Math.abs(player.x-this.x)<65 && Math.abs(player.body.bottom-this.y)<50; }
  prompt() { return this.opened?'':'E — Abrir'; }
  interact() {
    if (this.opened) return '';
    this.opened=true;this.scene.player.powerUps.apply(this.reward);this.scene.player.powerUps.unlock(this.upgrade);this.lock.setFillStyle(0x93edb0);
    this.scene.tweens.add({targets:this.lid,y:-51,angle:-12,duration:220});
    this.scene.effects.emitParticleAt(this.x,this.y-35,8);
    if(this.secret)this.scene.missions.complete('secret');
    return this.upgrade ? {doubleCut:'Corte Duplo desbloqueado',doubleShot:'Disparo Duplo desbloqueado',overcharge:`Sobrecarga desbloqueada: segure ${inputDevice.current==='xbox'?'RT':'U'}`}[this.upgrade] : {repair:'Kit de reparo: +30 HP',shield:'Escudo tecnológico: 8 segundos',attack:'Corte aprimorado: 10 segundos'}[this.reward];
  }
}
