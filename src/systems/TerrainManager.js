/* Camada decorativa do terreno da floresta original. Reutiliza desenho de
 * árvores e engrenagens e acompanha as plataformas definidas pelo mapa. */
import {drawTree,gear} from './ForestDecorations.js';
// Sua construção adiciona Graphics e emissores à cena; este arquivo não cria
// as plataformas físicas que o jogador utiliza para colisão.
export default class TerrainManager {
  // scene é a cena Phaser e level contém as plataformas em coordenadas de
  // mundo. depth negativo desenha as silhuetas atrás dos objetos principais.
  constructor(scene,level) {
    const g=scene.add.graphics().setDepth(-1);
    // Silhuetas de colinas e montanhas, madeira estrutural e caverna escavada.
    g.fillStyle(0x263f36).fillTriangle(790,1500,1780,410,2390,1500);
    g.fillStyle(0x182b2b).fillRect(2300,1040,1300,460);
    g.fillStyle(0x35453b).fillTriangle(2260,1280,2480,920,2660,1280).fillTriangle(3150,1280,3360,940,3610,1280);
    // Laço com passo de 240 pixels repete vigas e circuitos ao longo do túnel.
    for(let x=2370;x<3550;x+=240){
      g.fillStyle(0x694d36).fillRect(x,1050,18,230).fillRect(x-20,1040,230,22);
      g.lineStyle(3,0x886843).lineBetween(x+18,1100,x+70,1062);
      g.lineStyle(2,0x62b9ce).lineBetween(x,1075,x+210,1075);
      g.fillStyle(0x76dbed).fillRect(x+70,1067,20,9);
    }
    // Reutiliza drawTree em quatro posições para compor a área de copas.
    for(const x of [3650,4090,4530,4920])drawTree(g,x,1500,100,1100,false);
    // Percorre as plataformas; apenas wood e bridge recebem grades. O laço
    // interno avança 70 pixels por poste até o fim da largura da plataforma.
    for(const p of level.platforms){
      if(p.type==='wood'||p.type==='bridge'){
        g.lineStyle(4,0x786044).lineBetween(p.x,p.y-44,p.x+p.width,p.y-44);
        for(let x=p.x;x<p.x+p.width;x+=70){g.fillStyle(0x9b764b).fillRect(x,p.y-48,6,48);g.lineStyle(2,0x465b5e).lineBetween(x,p.y+26,x+20,p.y+65);}
      }
    }
    // Cada par é desestruturado em x/y. O laço interno desenha três toras com
    // espaçamento fixo usando círculos concêntricos para representar madeira.
    for(const [x,y]of[[600,1100],[1090,1000],[1970,640],[2450,1280],[3420,1280],[4850,560],[5900,1060]]){
      for(let i=0;i<3;i++){g.fillStyle(0x49372b).fillCircle(x+i*25,y-15,16);g.fillStyle(0xb68b57).fillCircle(x+i*25,y-15,11);g.lineStyle(2,0x765433).strokeCircle(x+i*25,y-15,6);}
    }
    // Posiciona equipamentos decorativos, suas engrenagens e um emissor de
    // debris; frequency/lifespan são intervalos em milissegundos no Phaser.
    for(const [x,y]of[[1510,760],[2600,1280],[3540,1280],[5760,1060]]){
      g.fillStyle(0x314b54).fillRect(x,y-125,95,125);g.fillStyle(0x7e5a39).fillRect(x+5,y-65,85,30);
      gear(g,x+67,y-95,21);g.fillStyle(0x75dfff).fillRect(x+12,y-110,18,7);
      scene.add.particles(x+35,y-50,'debris',{frequency:350,lifespan:700,speedY:{min:-30,max:-10},speedX:{min:-12,max:12},gravityY:50,scale:{start:.45,end:0},tint:0xc59b69}).setDepth(1);
    }
  }
}
