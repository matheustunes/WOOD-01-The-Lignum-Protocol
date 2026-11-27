import AnimationController from './AnimationController.js';
import {WOOD_SHEET} from '../config/animationConfig.js';
export {createPlayerTextures} from './ProceduralPlayerSheet.js';
const FIRE_STATES=new Set(['IDLE','BRAKE','WALK','RUN','START_RUN','JUMP_START','JUMP_RISE','DOUBLE_JUMP','FALL','WALL_JUMP']);

// Sprite de apresentação separado: nenhum frame modifica o corpo Arcade de WOOD.
export default class PlayerVisual {
  constructor(scene) {
    this.sprite=scene.add.sprite(0,0,WOOD_SHEET.key,0).setDepth(3).setOrigin(WOOD_SHEET.pivotX/WOOD_SHEET.frameWidth,WOOD_SHEET.pivotY/WOOD_SHEET.frameHeight);
    this.fireSprite=scene.textures.exists('wood-plasma-fire-v1')?scene.add.sprite(0,0,'wood-plasma-fire-v1',0).setOrigin(230/543,522/724).setDepth(3).setScale(70/330).setVisible(false):null;
    this.chargeFX=scene.add.graphics().setDepth(4);
    this.controller=new AnimationController(this.sprite);this.jumpRestart=false;
  }
  update(player,time) {
    this.controller.setState(player.state,this.jumpRestart&&['JUMP_START','JUMP_RISE','DOUBLE_JUMP','WALL_JUMP'].includes(player.state));this.jumpRestart=false;
    let sx=1,sy=1,angle=0;
    if(player.state==='LAND'){const t=Math.max(0,(player.motor.landUntil-time)/160);sx=1+.08*t;sy=1-.16*t;}
    if(player.motor.sliding&&player.state!=='DEATH'){sx=1.12;sy=.48;}
    if(player.state==='DASH'){sx=1.12;sy=.86;angle=player.facing*6;}
    if(player.state==='BRAKE')angle=-player.facing*5;
    if(player.state==='ATTACK_2')angle=-player.facing*4;
    if(player.state==='ATTACK_3')angle=player.facing*5;
    // Short firing recoil is visual only and does not override attack or movement states.
    if(time<(player.scene.recoilUntil??0)&&!player.combo.active&&!player.motor.dashing)angle-=player.facing*3;
    const footOffset=38*(1-sy);
    this.sprite.setScale(sx,sy).setAngle(angle).setPosition(Math.round(player.x),Math.round(player.y+footOffset)).setFlipX(player.facing<0);
    this.sprite.setAlpha(!player.isDead()&&time<player.invulnerableUntil&&Math.floor(time/70)%2?.4:1);
    this.sprite.setTint(player.state==='HURT'?0xff9c91:player.powerUps.shield?0x9cddff:player.powerUps.attack?0xb3eaff:0xffffff);
    const fire=this.fireSprite,remaining=(player.scene.recoilUntil??0)-time;
    const aimingUp=Boolean(player.scene.aimKey&&(player.scene.aimKey.isDown||player.inputActions.down('aim')));
    const horizontal=(player.keys.right.isDown||player.arrows.right.isDown||player.inputActions.down('right')?1:0)-(player.keys.left.isDown||player.arrows.left.isDown||player.inputActions.down('left')?1:0);
    const fireKey=aimingUp?(horizontal?'wood-plasma-diagonal-v1':'wood-plasma-up-v1'):'wood-plasma-fire-v1';
    const firing=Boolean(fire&&player.scene.textures.exists(fireKey)&&remaining>0&&remaining<=90&&!player.combo.active&&!player.motor.dashing&&!player.motor.sliding&&FIRE_STATES.has(player.state));
    const split=firing&&player.state!=='IDLE'&&player.state!=='BRAKE';
    this.sprite.setVisible(!firing||split);
    if(split)this.sprite.setCrop(0,68,160,44);else if(this.sprite.isCropped)this.sprite.setCrop();
    if(fire){fire.setVisible(firing);if(firing){if(fire.texture.key!==fireKey)fire.setTexture(fireKey,0);fire.setFrame(Math.min(3,Math.floor((90-remaining)/22.5))).setPosition(Math.round(player.x),Math.round(player.y+37)).setFlipX(aimingUp&&horizontal?horizontal<0:player.facing<0).setAlpha(this.sprite.alpha).setTint(this.sprite.tintTopLeft);if(split)fire.setCrop(0,0,543,400);else if(fire.isCropped)fire.setCrop();}}
    const g=this.chargeFX;g.clear();
    if(player.chargeStarted!==null&&!player.isDead()){
      const progress=Math.min(1,Math.max(0,(time-player.chargeStarted)/700)),x=player.body.center.x+player.facing*24,y=player.body.center.y,phase=time/220,r=6+progress*7;
      g.lineStyle(2,progress>=1?0xffc57c:0x73e7f2,.45+progress*.25).beginPath().arc(x,y,r,phase,phase+2.4).strokePath();
      g.fillStyle(progress>=1?0xffc57c:0x9cf5ff,.75).fillCircle(x+Math.cos(phase)*r,y+Math.sin(phase)*r,2);
    }
  }
  destroy() { this.controller.destroy();this.chargeFX?.destroy();this.fireSprite?.destroy();this.sprite.destroy(); }
}
