import {soundEvent} from './AudioManager.js';
import {decorateMovingPlatforms} from './HazardVisuals.js';
export default class CoreHazards{
  constructor(scene){this.scene=scene;this.graph=scene.add.graphics().setDepth(1);this.fields=[{x:3200,offset:0},{x:7800,offset:800},{x:12600,offset:1600},{x:15300,offset:2100}];this.beams=[{x:5400,offset:400},{x:10300,offset:1600},{x:14900,offset:800}];
    if(scene.textures.exists('hazard-emitter-art-v1')){for(const field of this.fields)field.art=scene.add.image(field.x,595,'hazard-emitter-art-v1').setDisplaySize(65,55).setDepth(1.1);for(const beam of this.beams)beam.art=[-125,125].map(dx=>scene.add.image(beam.x+dx,576,'hazard-emitter-art-v1').setDisplaySize(38,68).setDepth(1.1));}
    this.platforms=[{x:5650,y:400},{x:13000,y:390}].map(data=>{const platform=scene.physics.add.image(data.x,data.y,'forest-wood').setDisplaySize(180,22).setImmovable(true).setDepth(2);platform.body.setAllowGravity(false);scene.physics.add.collider(scene.player,platform);return {...data,platform};});
    decorateMovingPlatforms(scene,this.platforms);
  }
  update(time){const s=this.scene,p=s.player,g=this.graph;g.clear();
    for(const f of this.fields){const cycle=(time+f.offset)%4200,warning=cycle<900,active=cycle>=900&&cycle<1800;if(active&&!f.sounding&&Math.abs(p.x-f.x)<700)soundEvent(s,'energy',{interval:600,volume:.65});f.sounding=active;g.fillStyle(0x354744).fillRoundedRect(f.x-30,600,60,20,4).fillStyle(0x78543c).fillRect(f.x-24,603,48,9).fillStyle(active?0x9affef:0x61948d).fillRect(f.x-14,606,28,3);if(warning||active){this.drawEnergy(g,f.x,430,f.x,620,warning,active,time);if(active&&Math.abs(p.x-f.x)<35&&p.body.bottom>430)p.takeDamage(10,Math.sign(p.x-f.x)||-1);}}
    for(const b of this.beams){const cycle=(time+b.offset)%5000,warning=cycle<1000,active=cycle>=1000&&cycle<1450;if(active&&!b.sounding&&Math.abs(p.x-b.x)<700)soundEvent(s,'energy',{interval:600,volume:.65});b.sounding=active;for(const dx of [-125,125]){g.fillStyle(0x304642).fillRoundedRect(b.x+dx-10,552,20,48,4).fillStyle(0x80563e).fillRect(b.x+dx-6,557,12,36).fillStyle(active?0xffa18b:0x74b1a5).fillCircle(b.x+dx,576,4);}if(warning||active){this.drawEnergy(g,b.x-115,576,b.x+115,576,warning,active,time,true);if(active&&Math.abs(p.x-b.x)<130&&p.body.top<587&&p.body.bottom>565)p.takeDamage(12,Math.sign(p.x-b.x)||-1);}}
    for(const item of this.platforms){const cycle=(time+item.x)%5000;const enabled=cycle<3800;item.platform.setAlpha(enabled?(cycle>3000?.55:1):.18);item.platform.body.enable=enabled;}
  }
  drawEnergy(g,x1,y1,x2,y2,warning,active,time,horizontal=false){
    const color=active?(horizontal?0xff655f:0x70e8e3):0xffb05e;
    g.lineStyle(active?(horizontal?20:36):3,color,active?.22:.55).lineBetween(x1,y1,x2,y2);
    g.lineStyle(active?3:1,active?0xe3fff7:0xffd18b,.9);const count=10;g.beginPath().moveTo(x1,y1);for(let i=1;i<count;i++){const t=i/count,wave=Math.sin(time/130+i*2.3)*(active?7:3);g.lineTo(x1+(x2-x1)*t+(horizontal?0:wave),y1+(y2-y1)*t+(horizontal?wave:0));}g.lineTo(x2,y2).strokePath();
  }
}
