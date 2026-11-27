// Presentation follows the existing physics bodies and never participates in collisions.
export function decorateMovingPlatforms(scene,items){
  if(!scene.textures.exists('forest-platform-v1'))return;
  for(const item of items){const p=item.platform;p.setVisible(false);item.art=scene.add.tileSprite(p.x,p.y,180,22,'forest-platform-v1').setDepth(2);}
  const sync=()=>{for(const item of items){const p=item.platform;item.art.setPosition(p.x,p.y).setAlpha(p.alpha).setVisible(p.active);}};
  scene.events.on('postupdate',sync);scene.events.once('shutdown',()=>scene.events.off('postupdate',sync));
}
