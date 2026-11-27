// Presentation only. This layer creates no physics bodies and does not move
// any gameplay object. All art stays behind platforms, enemies and shots.
export default class ForestVisualPrototype {
  constructor(scene){
    this.scene=scene;this.layers=[];
    if(!scene.textures.exists('forest-poc-distant')||!scene.textures.exists('forest-poc-mid'))return;
    // Two viewport-sized layers are reused across the entire world.
    const width=1280;
    this.far=scene.add.tileSprite(0,0,width,620,'forest-poc-distant').setOrigin(0).setScrollFactor(0).setDepth(-1.8).setAlpha(.82);
    this.far.setTileScale(.86,.86);
    this.veil=scene.add.rectangle(0,0,width,620,0x0a2025,.32).setOrigin(0).setScrollFactor(0).setDepth(-1.7);
    this.mid=scene.add.tileSprite(0,0,width,620,'forest-poc-mid').setOrigin(0).setScrollFactor(0).setDepth(-1.6).setAlpha(.48);
    this.mid.setTileScale(.68,.68);
    const light=this.light=scene.add.graphics().setScrollFactor(0).setDepth(-1.5);
    light.fillStyle(0x9de2d2,.045).fillTriangle(340,0,510,0,760,570).fillTriangle(900,0,990,0,1240,570);
    light.fillStyle(0x96cbbc,.055).fillRect(0,535,width,55);
    // Highlight only existing surfaces in the opening; the physics bodies stay untouched.
    const edges=this.edges=scene.add.graphics().setDepth(.2);
    edges.lineStyle(2,0xa4d3a1,.62).lineBetween(0,620,scene.level.width,620);
    for(const p of scene.level.platforms)edges.lineStyle(2,0x9ab9a2,.72).lineBetween(p.x,p.y,p.x+p.w,p.y);
    for(const p of scene.level.covers)edges.lineStyle(2,0x9ab9a2,.72).lineBetween(p.x,620-p.h,p.x+p.w,620-p.h);
    // A small bounded set of atmospheric motes, all behind gameplay sprites.
    for(let i=0;i<12;i++){
      const mote=scene.add.circle(40+i*103,170+(i*83)%360,2,i%3?0x96d7b8:0xb9d9cc,.38).setScrollFactor(0).setDepth(-1.4);
      scene.tweens.add({targets:mote,alpha:.08,y:mote.y-20,duration:2100+(i%4)*350,yoyo:true,repeat:-1});
    }
  }
  update(){
    if(!this.far)return;
    const x=this.scene.cameras.main.scrollX;
    this.far.tilePositionX=x*.42;this.mid.tilePositionX=x*.2;
  }
}
