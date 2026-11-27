import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';

export default class DestructibleLog extends Phaser.GameObjects.Container {
  constructor(scene, {x,y,hp=60}) {
    super(scene,x,y);scene.add.existing(this);scene.physics.add.existing(this,true);
    this.maxHP=this.hp=hp;this.isWood=true;
    if(['CampaignForestScene','SawmillScene','CoreScene'].includes(scene.sys.settings.key)&&scene.textures.exists('forest-log-v1')){this.picture=scene.add.image(0,0,'forest-log-v1').setOrigin(.5,1).setDisplaySize(48,100);this.add(this.picture);}
    this.art=scene.add.graphics();this.add(this.art);this.draw();
    this.body.setSize(48,100).setOffset(8,-68);this.setDepth(2);
    scene.physics.add.collider(scene.player,this);
  }
  draw() {
    const g=this.art;g.clear();if(!this.picture){g.fillStyle(0x80532e).fillRoundedRect(-24,-100,48,100,10);g.lineStyle(3,0xc8955a).strokeRoundedRect(-24,-100,48,100,10);}
    if(this.hp<this.maxHP){g.lineStyle(3,0x30241c).lineBetween(-9,-82,5,-62).lineBetween(5,-62,-8,-40);}
    if(this.hp<=this.maxHP/2)g.lineBetween(5,-62,17,-49).lineBetween(-8,-40,5,-16);
  }
  takeDamage(amount) {
    if(!this.active||this.hp<=0)return;
    soundEvent(this.scene,'wood');this.hp=Math.max(0,this.hp-amount);this.scene.combatEffects.wood(this.x,this.y-50);
    if(!this.hp){soundEvent(this.scene,'break');this.body.enable=false;this.scene.effects.emitParticleAt(this.x,this.y-50,12);this.destroy();}
    else this.draw();
  }
}
