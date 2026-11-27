import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';
export default class HazardManager {
  constructor(scene,level,player) {
    this.scene=scene;this.player=player;this.clock=0;
    this.items=level.hazards.map(data=>{
      const sprite=scene.physics.add.sprite(data.x,data.y,data.type==='saw'?'hazard-saw':data.type==='log'?'forest-wood':'hazard-electric').setDepth(2).setImmovable(true);
      sprite.body.setAllowGravity(false);
      if(data.type==='saw'){sprite.body.setCircle(24);sprite.play('saw-spin');}
      if(data.type==='log'){sprite.body.enable=false;scene.physics.add.collider(sprite,scene.levelManager.platforms);}
      const warning=scene.add.rectangle(data.x,data.type==='log'?590:data.y-50,12,12,0xe8a34a).setDepth(2).setVisible(data.type==='log');
      return {...data,sprite,warning,phase:'idle',remaining:0,live:data.type==='saw'};
    });
  }
  update(delta) {
    this.clock+=delta;
    for(const h of this.items){
      const relevant=Math.abs(this.player.x-h.x)<900;
      if(!relevant)continue;
      if(h.type==='saw'&&h.sprite.anims.isPaused)h.sprite.anims.resume();
      if(h.type==='electric'){
        const phase=this.clock%3200;h.live=phase>=2100;
        const color=h.live?0x69dfff:phase>=1400?0xe8a34a:0x395553;
        h.sprite.setTint(color);h.sprite.body.enable=h.live;
      }
      if(h.type==='log'){
        if(h.phase==='idle'&&Math.abs(this.player.x-h.x)<110&&this.player.body.bottom<720){h.phase='warning';h.remaining=700;h.warning.setFillStyle(0xff9c72);}
        if(h.phase==='warning'&&(h.remaining-=delta)<=0){soundEvent(this.scene,'hazard',{interval:600,volume:.65});h.phase='falling';h.live=true;h.sprite.body.enable=true;h.sprite.setImmovable(false);h.sprite.body.setAllowGravity(true);}
        if(h.phase==='falling'&&h.sprite.body.blocked.down){h.phase='spent';h.live=false;h.sprite.body.enable=false;h.sprite.setAlpha(.35);h.warning.setVisible(false);}
      }
    }
  }
  collide() {
    for(const h of this.items)if(h.live&&h.sprite.body.enable&&Math.abs(this.player.x-h.sprite.x)<250){
      this.scene.physics.overlap(this.player,h.sprite,()=>this.player.takeDamage(h.type==='log'?18:12,Math.sign(this.player.x-h.sprite.x)||-1));
    }
  }
}
