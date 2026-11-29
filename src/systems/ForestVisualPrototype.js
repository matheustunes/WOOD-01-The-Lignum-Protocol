// Camada visual sem corpos físicos ou movimento de objetos da jogabilidade.
// A arte permanece atrás das plataformas, inimigos e disparos.
// Componente de apresentação composto pela cena da campanha; seus objetos não
// recebem corpos Arcade e, portanto, não mudam movimento nem colisões.
export default class ForestVisualPrototype {
  // scene fornece câmera, texturas, fábrica de objetos, tweens e dados do mapa.
  // As referências ficam em this para que update desloque as camadas por quadro.
  constructor(scene){
    this.scene=scene;this.layers=[];
    // exists consulta o gerenciador de texturas. Se qualquer imagem faltar, o
    // retorno antecipado evita criar TileSprites com recursos inexistentes.
    if(!scene.textures.exists('forest-poc-distant')||!scene.textures.exists('forest-poc-mid'))return;
    // Duas camadas do tamanho da tela são reutilizadas ao longo do cenário.
    const width=1280;
    // TileSprite repete uma textura dentro da área dada em pixels. Origin(0)
    // ancora no canto superior esquerdo; scrollFactor(0) fixa o objeto à câmera.
    // Depth negativo o coloca atrás da jogabilidade; alpha controla transparência.
    this.far=scene.add.tileSprite(0,0,width,620,'forest-poc-distant').setOrigin(0).setScrollFactor(0).setDepth(-1.8).setAlpha(.82);
    // setTileScale ajusta o tamanho da textura repetida sem alterar a área do
    // objeto. O retângulo semitransparente forma um véu entre as duas camadas.
    this.far.setTileScale(.86,.86);
    this.veil=scene.add.rectangle(0,0,width,620,0x0a2025,.32).setOrigin(0).setScrollFactor(0).setDepth(-1.7);
    this.mid=scene.add.tileSprite(0,0,width,620,'forest-poc-mid').setOrigin(0).setScrollFactor(0).setDepth(-1.6).setAlpha(.48);
    this.mid.setTileScale(.68,.68);
    // Graphics acumula formas desenhadas na ordem das chamadas. As cores são
    // valores hexadecimais e as opacidades baixas produzem iluminação discreta.
    const light=this.light=scene.add.graphics().setScrollFactor(0).setDepth(-1.5);
    light.fillStyle(0x9de2d2,.045).fillTriangle(340,0,510,0,760,570).fillTriangle(900,0,990,0,1240,570);
    light.fillStyle(0x96cbbc,.055).fillRect(0,535,width,55);
    // Destaca superfícies existentes na abertura sem alterar os corpos físicos.
    // As linhas seguem as coordenadas dos dados do mapa. Para cada plataforma,
    // x até x+w determina a borda; para coberturas, 620-h encontra seu topo.
    const edges=this.edges=scene.add.graphics().setDepth(.2);
    edges.lineStyle(2,0xa4d3a1,.62).lineBetween(0,620,scene.level.width,620);
    for(const p of scene.level.platforms)edges.lineStyle(2,0x9ab9a2,.72).lineBetween(p.x,p.y,p.x+p.w,p.y);
    for(const p of scene.level.covers)edges.lineStyle(2,0x9ab9a2,.72).lineBetween(p.x,620-p.h,p.x+p.w,620-p.h);
    // Um conjunto limitado de partículas ambientais fica atrás dos sprites do jogo.
    // O laço cria 12 partículas visuais. O resto (%) distribui posições e cores;
    // o tween interpola transparência e altura, retorna com yoyo e repete sem fim.
    for(let i=0;i<12;i++){
      const mote=scene.add.circle(40+i*103,170+(i*83)%360,2,i%3?0x96d7b8:0xb9d9cc,.38).setScrollFactor(0).setDepth(-1.4);
      scene.tweens.add({targets:mote,alpha:.08,y:mote.y-20,duration:2100+(i%4)*350,yoyo:true,repeat:-1});
    }
  }
  // Chamado pela cena durante seus quadros. Se as texturas não existiam, far
  // não foi criada e o retorno evita acesso inválido.
  update(){
    if(!this.far)return;
    // scrollX é o deslocamento horizontal da câmera em pixels. Multiplicadores
    // distintos deslocam o padrão das duas camadas a velocidades diferentes,
    // criando profundidade sem mover seus corpos ou a posição do jogador.
    const x=this.scene.cameras.main.scrollX;
    this.far.tilePositionX=x*.42;this.mid.tilePositionX=x*.2;
  }
}
