// Presentation only: the combat entity and its hitbox are removed immediately.
// Pieces reuse the existing four-frame sheet and are owned by the scene/tween manager.
export function shatterEnemy(enemy,motion){
  const art=enemy.presentation,scene=enemy.scene;
  if(!art?.active||!motion||art.texture.key!==motion.key)return;
  const air=Boolean(motion.air),heavy=enemy.kind==='armored',rolling=enemy.millType==='mill_crusher';
  const strips=[[0,242,-1],[242,241,1],[483,241,0]];
  for(const [top,height,side] of strips){
    const piece=scene.add.sprite(art.x,art.y,art.texture.key,art.frame.name).setOrigin(art.originX,art.originY).setScale(art.scaleX,art.scaleY).setFlipX(art.flipX).setDepth(art.depth).setCrop(0,top,543,height);
    piece.setData('enemyFragment',true);
    const dx=side*(rolling?48:heavy?18:30),dy=air?-34+top/30:top<242?-24:28;
    scene.tweens.add({targets:piece,x:piece.x+dx,y:piece.y+dy,angle:side*(heavy?12:28),alpha:0,duration:heavy?560:440,ease:'Cubic.easeOut',onUpdate:tween=>{if(piece.active)piece.setFrame([2,3,1,0][Math.min(3,Math.floor(tween.progress*4))]);},onComplete:()=>piece.destroy()});
  }
}
