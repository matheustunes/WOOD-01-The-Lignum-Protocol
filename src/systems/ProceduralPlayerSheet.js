/* Gera texturas de reserva para WOOD desenhando formas no Graphics do Phaser.
 * As dimensões e os intervalos das animações vêm da configuração compartilhada. */
import { WOOD_SHEET, BASE_WOOD_ANIMATIONS as WOOD_ANIMATIONS } from '../config/animationConfig.js';

// Arte de teste autoral em blocos; não é um spritesheet artístico definitivo.
// Recebe Graphics, nome do estado, índice local e quantidade de quadros.
// Desenha um quadro procedural; não altera a física nem o estado do personagem.
export function drawWoodFrame(g, state, frame, count) {
  // phase normaliza o índice usando count-1; max(1,...) evita divisão por zero.
  // Arrays de posições e o resto (%) repetem passos, respiração e altura conforme
  // o quadro; ternários escolhem valores diferentes para cada estado visual.
  const phase = frame / Math.max(1, count - 1);
  const stride = state === 'RUN' ? [-3, -5, -3, 0, 3, 5, 3, 0][frame % 8] : 0;
  const breath = state === 'IDLE' ? [0, -1, 0, 1][frame % 4] : 0;
  const lift = state === 'JUMP' ? [2, 5, 3][frame % 3] : state === 'FALL' ? 2 + frame : 0;
  const arm = state === 'RUN' ? -stride : state === 'JUMP' ? -5 : state === 'FALL' ? 3 : 0;
  // save preserva a transformação de desenho. translateCanvas posiciona a arte;
  // na derrota, phase também interpola rotação e escala antes do desenho.
  g.save();
  g.translateCanvas(80 - (state === 'DEAD' ? 30 * phase : 0), 96 - (state === 'DEAD' ? 10 * phase : 0));
  if (state === 'DEAD') { g.rotateCanvas(Math.PI / 2 * phase); g.scaleCanvas(1 - .25 * phase, 1 - .25 * phase); }
  g.translateCanvas(-32, -80);
  // A arrow function abrevia retângulos coloridos: arredonda x/y e encaminha
  // cor e dimensões ao Graphics. As chamadas seguintes desenham partes do corpo.
  const r = (color, x, y, w, h) => g.fillStyle(color).fillRect(Math.round(x), Math.round(y), w, h);
  const head = state === 'HURT' ? [0, -2, -1][frame % 3] : breath;
  r(0x18232c,16,7+head,30,30);r(0x8399a5,18,5+head,26,17);r(0xe98b35,20,3+head,22,7);
  r(0x26343e,15,16+head,33,6);r(state==='DEAD'&&frame>4?0x345362:0x1689db,23,12+head,24,8);r(0x9eeaff,25,12+head,20,3);
  if(state==='IDLE')r(0xd4faff,26+frame,13+head,3,2);
  r(0xc99a76,24,22+head,18,10);r(0x4b3831,25,28+head,16,5);
  r(0x26343e,12,33+breath,38,28);r(0xe98b35,10,33+arm,14,12);r(0xe98b35,38,33-arm,14,12);
  r(0xc9742b,22,35+breath,18,18);r(0xf6b554,23,36+breath,4,14);r(0x8a6550,29,38+breath,5,12);
  r(0xa8bac2,14,45+arm,8,12);r(0xa8bac2,42,44-arm,8,12);r(0x111d26,13,54+arm,10,8);r(0x111d26,42,53-arm,11,9);r(0x8f9fa6,21,54,22,5);
  // O array contém as duas posições de perna e deslocamentos opostos. A
  // desestruturação extrai x e offset; stepLift escolhe a elevação por quadro.
  for(const [x,offset] of [[20,stride],[35,-stride]]){
    const stepLift=state==='RUN'?(x===20?[0,1,3,1,0,0,0,0]:[0,0,0,0,0,1,3,1])[frame%8]:lift;
    r(0x243440,x+offset,59-stepLift,10,13);r(0x71848c,x+offset,61-stepLift,10,5);
    r(0x101b24,x-2+offset,71-stepLift,15,9);r(0xe98b35,x-2+offset,71-stepLift,15,3);
  }
  // No ataque, os arrays fornecem extensão e altura por quadro e alguns quadros
  // acrescentam o arco de energia. Caso contrário, desenha a ferramenta em repouso.
  if(state==='ATTACK'){
    const extension=[-8,-4,24,30,12,0][frame%6], y=[36,32,40,45,49,54][frame%6];
    r(0x8399a5,44,y,14+Math.max(0,extension),7);r(0x986a3e,49+extension,y,10,6);
    r(0x728995,56+extension,y-5,5,15);r(0x1689db,59+extension,y-10,4,24);r(0xb7f4ff,60+extension,y-8,2,20);
    if(frame===2||frame===3){r(0x1689db,60+extension,y-12,14,3);r(0xb7f4ff,61+extension,y-9,13,2);}
  }else{
    r(0x986a3e,49,54-arm,10,6);r(0x728995,56,49-arm,5,15);r(0x1689db,59,45-arm,4,22);r(0xb7f4ff,60,47-arm,2,18);
  }
  // restore devolve a transformação anterior para que desenhos posteriores não
  // herdem a translação, escala ou rotação aplicadas a este quadro.
  g.restore();
}

// Recebe a cena e usa um Graphics temporário, sem adicioná-lo à lista visual.
// Só gera texturas ausentes, permitindo reutilizar recursos já carregados.
export function createPlayerTextures(scene) {
  const g=scene.make.graphics({x:0,y:0,add:false});
  // Gera uma textura simples de repouso a partir do primeiro quadro e limpa o
  // desenho temporário antes de montar a folha de animação.
  if(!scene.textures.exists('wood-idle')){
    g.save().translateCanvas(-48,-16);drawWoodFrame(g,'IDLE',0,4);g.restore();g.generateTexture('wood-idle',64,84);g.clear();
  }
  if(!scene.textures.exists(WOOD_SHEET.key)){
    // reduce encontra o maior índice final entre as animações. O valor inicial
    // zero cobre lista vazia; start + count representa o final exclusivo.
    const total=Object.values(WOOD_ANIMATIONS).reduce((max,animation)=>Math.max(max,animation.start+animation.count),0);
    // O laço externo visita cada estado e o interno cada quadro. O resto por
    // columns encontra a coluna; floor(index/columns) encontra a linha da folha.
    for(const [state,animation]of Object.entries(WOOD_ANIMATIONS))for(let i=0;i<animation.count;i++){
      const index=animation.start+i;g.save().translateCanvas((index%WOOD_SHEET.columns)*WOOD_SHEET.frameWidth,Math.floor(index/WOOD_SHEET.columns)*WOOD_SHEET.frameHeight);drawWoodFrame(g,state,i,animation.count);g.restore();
    }
    // A desestruturação renomeia largura e altura para w/h. generateTexture
    // grava a folha; ceil arredonda a quantidade de linhas para cima.
    const {frameWidth:w,frameHeight:h,columns}=WOOD_SHEET;
    g.generateTexture(WOOD_SHEET.key,columns*w,Math.ceil(total/columns)*h);
    const texture=scene.textures.get(WOOD_SHEET.key);
    // Registra a região de cada quadro por índice e atualiza a textura para que
    // o Animation Manager possa consultá-la. destroy libera o Graphics temporário.
    for(let i=0;i<total;i++)texture.add(i,0,(i%columns)*w,Math.floor(i/columns)*h,w,h);
    texture.refresh();
  }
  g.destroy();
}
