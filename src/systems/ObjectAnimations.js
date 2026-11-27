// Frames de teste derivados somente das texturas procedurais locais existentes.
function sheet(scene,key,source,width,height,count,paint) {
  if(scene.textures.exists(key))return;
  const texture=scene.textures.createCanvas(key,width*count,height),ctx=texture.context;
  const image=scene.textures.get(source).getSourceImage();
  for(let i=0;i<count;i++){
    ctx.save();ctx.translate(i*width,0);ctx.imageSmoothingEnabled=false;paint(ctx,image,i);ctx.restore();
    texture.add(i,0,i*width,0,width,height);
  }
  texture.refresh();
}
function register(scene,key,texture,start,end,fps,repeat=-1) {
  if(!scene.anims.exists(key))scene.anims.create({key,frames:scene.anims.generateFrameNumbers(texture,{start,end}),frameRate:fps,repeat});
}
export function registerObjectAnimations(scene) {
  sheet(scene,'robot-frames','robot',44,52,7,(ctx,image,i)=>{
    ctx.drawImage(image,0,0);ctx.clearRect(0,43,44,9);ctx.fillStyle='#182832';
    const stride=[-2,0,2,0][i%4];ctx.fillRect(6+stride,43,12,9);ctx.fillRect(26-stride,43,12,9);
    if(i>=4){ctx.fillStyle='#a3dfff';ctx.fillRect(34,18+(i-4)*4,10,5);}
  });
  sheet(scene,'drone-frames','drone',56,34,4,(ctx,image,i)=>{
    ctx.drawImage(image,0,0);ctx.clearRect(0,0,56,10);ctx.fillStyle='#94b8c2';const rotor=[18,10,4,10][i];
    ctx.fillRect(9-rotor/2,5,rotor,3);ctx.fillRect(47-rotor/2,5,rotor,3);ctx.fillStyle=i%2?'#aaf3ff':'#348bb8';ctx.fillRect(23,25,10,5);
  });
  sheet(scene,'saw-frames','hazard-saw',48,48,8,(ctx,image,i)=>{ctx.translate(24,24);ctx.rotate(i*Math.PI/16);ctx.drawImage(image,-24,-24);});
  sheet(scene,'platform-frames','forest-wood',96,32,4,(ctx,image,i)=>{ctx.drawImage(image,0,0);ctx.fillStyle='#263c47';ctx.fillRect(28,23,40,7);ctx.fillStyle='#75deff';ctx.fillRect(30+i*9,25,7,3);});
  register(scene,'robot-walk','robot-frames',0,3,10);register(scene,'robot-attack','robot-frames',4,6,10,0);
  register(scene,'drone-fly','drone-frames',0,3,14);register(scene,'saw-spin','saw-frames',0,7,18);
  register(scene,'platform-operate','platform-frames',0,3,6);
}

// Tweens existentes são mantidos para objetos compostos, sem mudar seus corpos.
export function activateTerminal(scene,terminal) {
  scene.tweens.add({targets:terminal.screen,alpha:.35,duration:100,yoyo:true,repeat:2,onComplete:()=>terminal.screen.setAlpha(1)});
}
export function openGate(scene,gate,onComplete) {
  if(!gate.unlocked||gate.opening)return false;
  gate.opening=true;
  scene.tweens.add({targets:gate.door,y:-250,alpha:.2,duration:650,ease:'Sine.easeInOut',onComplete});
  return true;
}
