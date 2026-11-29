// Apenas apresentação: a entidade de combate e sua área de colisão são removidas imediatamente.
// Os fragmentos reutilizam a spritesheet existente de quatro quadros e são gerenciados pela cena e pelos tweens.
// Recebe a entidade e sua configuração de movimento. A cena fornece a fábrica
// de sprites e os tweens; esta função não altera vida, dano nem corpo físico.
export function shatterEnemy(enemy,motion){
  const art=enemy.presentation,scene=enemy.scene;
  // O encadeamento opcional trata arte ausente. Sem arte ativa, configuração ou
  // textura correspondente, retorna antes de tentar recortar quadros inexistentes.
  if(!art?.active||!motion||art.texture.key!==motion.key)return;
  // air, heavy e rolling escolhem variações conforme o tipo do inimigo. Boolean
  // normaliza o indicador de voo; as comparações estritas produzem true ou false.
  const air=Boolean(motion.air),heavy=enemy.kind==='armored',rolling=enemy.millType==='mill_crusher';
  // Cada subarray contém topo, altura e direção horizontal de um recorte. A
  // desestruturação no laço separa esses três valores para criar cada fragmento.
  const strips=[[0,242,-1],[242,241,1],[483,241,0]];
  for(const [top,height,side] of strips){
    // O sprite usa a textura e quadro atuais. Origem, escala, inversão e depth
    // acompanham a arte anterior; setCrop limita a área visível do quadro.
    const piece=scene.add.sprite(art.x,art.y,art.texture.key,art.frame.name).setOrigin(art.originX,art.originY).setScale(art.scaleX,art.scaleY).setFlipX(art.flipX).setDepth(art.depth).setCrop(0,top,543,height);
    piece.setData('enemyFragment',true);
    // dx usa o sinal do lado e uma distância dependente do tipo. dy escolhe
    // deslocamento vertical para voo ou para as faixas superiores e inferiores.
    const dx=side*(rolling?48:heavy?18:30),dy=air?-34+top/30:top<242?-24:28;
    // O tween interpola posição, rotação e alpha ao longo de 440 ou 560 ms.
    // onUpdate escolhe um quadro a partir do progresso 0..1; onComplete destrói
    // o fragmento para que o efeito temporário não acumule objetos na cena.
    scene.tweens.add({targets:piece,x:piece.x+dx,y:piece.y+dy,angle:side*(heavy?12:28),alpha:0,duration:heavy?560:440,ease:'Cubic.easeOut',onUpdate:tween=>{if(piece.active)piece.setFrame([2,3,1,0][Math.min(3,Math.floor(tween.progress*4))]);},onComplete:()=>piece.destroy()});
  }
}
