import MillEnemy from './MillEnemy.js';
const BASE={core_sentinel:'mill_press',core_watcher:'mill_drone',core_corrupt:'mill_lumber',core_executor:'mill_press'};
const FRAME={core_sentinel:0,core_watcher:1,core_corrupt:2,core_executor:3};
export default class CoreEnemy extends MillEnemy{
  constructor(scene,type,x,y){super(scene,BASE[type],x,y);this.coreType=type;this.hp=type==='core_executor'?110:type==='core_sentinel'?90:type==='core_watcher'?40:55;
    if(this.presentation&&scene.textures.exists('core-enemies-v1'))this.presentation.setTexture('core-enemies-v1',FRAME[type]).setDisplaySize(type==='core_executor'?116:100,type==='core_executor'?94:76);
  }
  updateEnemy(now){const previous=this.phase;super.updateEnemy(now);if(this.dead)return;
    if(this.coreType==='core_sentinel'&&previous==='windup'&&this.phase==='strike'){const p=this.scene.player;this.scene.plasma.enemyShot(this.x,this.y,p.x-this.x,p.y-this.y,260);}
    if(this.coreType==='core_corrupt'&&this.phase==='strike')this.setVelocityX(Math.sign(this.scene.player.x-this.x||1)*255);
    if(this.coreType==='core_executor'&&this.phase==='strike'&&!this.coreImpact){this.coreImpact=true;this.scene.combatEffects.impact(this.x,this.y,true);}else if(this.phase!=='strike')this.coreImpact=false;
  }
}
