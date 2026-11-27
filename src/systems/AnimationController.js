import { WOOD_ANIMATIONS, WOOD_SHEET } from '../config/animationConfig.js';

export function registerPlayerAnimations(scene) {
  for(const animation of Object.values(WOOD_ANIMATIONS))if(!scene.anims.exists(animation.key)){
    scene.anims.create({key:animation.key,frames:scene.anims.generateFrameNumbers(WOOD_SHEET.key,animation.frames?{frames:animation.frames}:{start:animation.start,end:animation.start+animation.count-1}),frameRate:animation.fps,repeat:animation.repeat});
  }
}

export default class AnimationController {
  constructor(sprite) {
    this.sprite=sprite;this.state=null;this.transitions=0;this.completed=null;
    this.onComplete=()=>{this.completed=this.state;};sprite.on('animationcomplete',this.onComplete);
  }
  setState(state, restart=false) {
    if(this.state==='DEATH'&&state!=='DEATH')return;
    if(this.state===state&&!restart)return;
    this.state=state;this.completed=null;this.transitions++;
    this.sprite.play(WOOD_ANIMATIONS[state].key);
  }
  get frameIndex() { return Math.max(0,(this.sprite.anims.currentFrame?.index??1)-1); }
  get attackActive() { return Boolean(this.state?.startsWith('ATTACK_')&&this.sprite.anims.isPlaying&&WOOD_ANIMATIONS[this.state].activeFrames.includes(this.frameIndex)); }
  isComplete(state) { return this.state===state&&(this.completed===state||!this.sprite.anims.isPlaying); }
  destroy() { this.sprite.off('animationcomplete',this.onComplete); }
}
