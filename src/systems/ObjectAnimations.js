// Frames de teste derivados somente das texturas procedurais locais existentes.
// Cria uma folha em Canvas com count quadros de width por height pixels.
// scene fornece texturas; key nomeia a folha, source identifica a imagem base
// e paint é um callback que desenha cada quadro no contexto 2D.
function sheet(scene,key,source,width,height,count,paint) {
  // A verificação evita recriar uma textura compartilhada entre cenas.
  if(scene.textures.exists(key))return;
  // createCanvas reserva a largura total dos quadros lado a lado. O contexto
  // permite desenhar na imagem, e getSourceImage recupera a textura de origem.
  const texture=scene.textures.createCanvas(key,width*count,height),ctx=texture.context;
  const image=scene.textures.get(source).getSourceImage();
  // Para cada índice, save preserva o estado do contexto e translate desloca a
  // origem até a célula correspondente. paint desenha esse quadro; restore evita
  // que o deslocamento e outras alterações afetem o quadro seguinte.
  for(let i=0;i<count;i++){
    ctx.save();ctx.translate(i*width,0);ctx.imageSmoothingEnabled=false;paint(ctx,image,i);ctx.restore();
    // add registra a região do quadro na textura para o Animation Manager.
    // A região começa em i*width, no topo, e tem as dimensões configuradas.
    texture.add(i,0,i*width,0,width,height);
  }
  // refresh comunica ao Phaser as alterações feitas diretamente no Canvas.
  texture.refresh();
}
// Registra uma animação por chave se ela ainda não existir. start e end são
// índices inclusivos, fps define quadros por segundo e repeat=-1 repete sem fim.
function register(scene,key,texture,start,end,fps,repeat=-1) {
  if(!scene.anims.exists(key))scene.anims.create({key,frames:scene.anims.generateFrameNumbers(texture,{start,end}),frameRate:fps,repeat});
}
// Chamado durante o carregamento. Cria quadros procedurais de robô, drone,
// serra e plataforma e depois associa seus intervalos a nomes de animação.
export function registerObjectAnimations(scene) {
  // O callback desenha a imagem base e redesenha pés em posições alternadas;
  // nos índices de ataque, acrescenta um detalhe luminoso com altura variável.
  sheet(scene,'robot-frames','robot',44,52,7,(ctx,image,i)=>{
    ctx.drawImage(image,0,0);ctx.clearRect(0,43,44,9);ctx.fillStyle='#182832';
    const stride=[-2,0,2,0][i%4];ctx.fillRect(6+stride,43,12,9);ctx.fillRect(26-stride,43,12,9);
    if(i>=4){ctx.fillStyle='#a3dfff';ctx.fillRect(34,18+(i-4)*4,10,5);}
  });
  // O índice escolhe a largura dos rotores e alterna a cor de uma luz do drone.
  sheet(scene,'drone-frames','drone',56,34,4,(ctx,image,i)=>{
    ctx.drawImage(image,0,0);ctx.clearRect(0,0,56,10);ctx.fillStyle='#94b8c2';const rotor=[18,10,4,10][i];
    ctx.fillRect(9-rotor/2,5,rotor,3);ctx.fillRect(47-rotor/2,5,rotor,3);ctx.fillStyle=i%2?'#aaf3ff':'#348bb8';ctx.fillRect(23,25,10,5);
  });
  // Para a serra, translate move a origem ao centro e rotate gira em radianos;
  // a folha da plataforma desloca um indicador luminoso a cada quadro.
  sheet(scene,'saw-frames','hazard-saw',48,48,8,(ctx,image,i)=>{ctx.translate(24,24);ctx.rotate(i*Math.PI/16);ctx.drawImage(image,-24,-24);});
  sheet(scene,'platform-frames','forest-wood',96,32,4,(ctx,image,i)=>{ctx.drawImage(image,0,0);ctx.fillStyle='#263c47';ctx.fillRect(28,23,40,7);ctx.fillStyle='#75deff';ctx.fillRect(30+i*9,25,7,3);});
  // Os intervalos e taxas abaixo definem caminhada, ataque e animações em laço.
  // O ataque usa repeat=0, enquanto os demais preservam o padrão de repetição.
  register(scene,'robot-walk','robot-frames',0,3,10);register(scene,'robot-attack','robot-frames',4,6,10,0);
  register(scene,'drone-fly','drone-frames',0,3,14);register(scene,'saw-spin','saw-frames',0,7,18);
  register(scene,'platform-operate','platform-frames',0,3,6);
}

// Tweens existentes são mantidos para objetos compostos, sem mudar seus corpos.
// Recebe cena e terminal. O tween interpola alpha da tela por 100 ms, retorna
// com yoyo e repete; ao concluir, o callback restaura a opacidade para 1.
export function activateTerminal(scene,terminal) {
  scene.tweens.add({targets:terminal.screen,alpha:.35,duration:100,yoyo:true,repeat:2,onComplete:()=>terminal.screen.setAlpha(1)});
}
// Só inicia se o portão estiver liberado e ainda não estiver abrindo. Retorna
// false em caso de bloqueio ou true após agendar o tween, cujo callback opcional
// é executado pelo Phaser quando a porta termina de se mover.
export function openGate(scene,gate,onComplete) {
  if(!gate.unlocked||gate.opening)return false;
  gate.opening=true;
  scene.tweens.add({targets:gate.door,y:-250,alpha:.2,duration:650,ease:'Sine.easeInOut',onComplete});
  return true;
}
