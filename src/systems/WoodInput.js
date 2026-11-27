// Shared actions are read once per frame. Phaser's gamepad plugin supplies the pad;
// keyboard input remains with the existing KeyboardPlugin and movement motor.
const DEAD_ZONE=0.35;
export const XBOX_BUTTONS=Object.freeze({jump:0,interact:1,fire:2,cut:3,aim:4,dash:5,slide:6,charge:7,pause:9});
export const inputDevice={current:'keyboard'};
const heldAcrossScenes=new WeakMap();

export default class WoodInput {
  constructor(scene){
    if(scene.woodInput)return scene.woodInput;
    this.scene=scene;this.current={};this.pressed={};this.released={};
    this.previous=heldAcrossScenes.get(scene.game)||{};
    this.onKeyboard=()=>{inputDevice.current='keyboard';};
    this.onPointer=()=>{inputDevice.current='keyboard';};
    scene.input.keyboard.on('keydown',this.onKeyboard);scene.input.on('pointerdown',this.onPointer);
    this.tick=this.update.bind(this);scene.events.on('preupdate',this.tick);
    scene.events.once('shutdown',()=>{scene.events.off('preupdate',this.tick);scene.input.keyboard.off('keydown',this.onKeyboard);scene.input.off('pointerdown',this.onPointer);scene.woodInput=null;});
    scene.woodInput=this;
  }
  update(){
    const pad=this.scene.game.woodPadReader?.()||this.scene.input.gamepad?.getAll()?.[0];
    if(this.hadPad&&!pad&&inputDevice.current==='xbox')inputDevice.current='keyboard';
    this.hadPad=Boolean(pad);
    const button=i=>Boolean(pad?.buttons?.[i]?.pressed||pad?.buttons?.[i]?.value>0.5);
    const axis=i=>{const a=pad?.axes?.[i];return typeof a==='number'?a:(a?.getValue?.()||0);};
    const x=axis(0),y=axis(1),n={left:x < -DEAD_ZONE||button(14),right:x>DEAD_ZONE||button(15),up:y < -DEAD_ZONE||button(12),down:y>DEAD_ZONE||button(13)};
    for(const [action,index] of Object.entries(XBOX_BUTTONS))n[action]=button(index);
    n.confirm=n.jump;n.back=n.interact;
    for(const key of Object.keys(n)){this.pressed[key]=n[key]&&!this.previous[key];this.released[key]=!n[key]&&Boolean(this.previous[key]);}
    if(Object.keys(n).some(key=>this.pressed[key])){inputDevice.current='xbox';this.scene.registry.get('audioManager')?.unlock();}
    this.current=n;this.previous=n;heldAcrossScenes.set(this.scene.game,n);
  }
  down(action){return Boolean(this.current[action]);}
  just(action){return Boolean(this.pressed[action]);}
  up(action){return Boolean(this.released[action]);}
  get device(){return inputDevice.current;}
}
