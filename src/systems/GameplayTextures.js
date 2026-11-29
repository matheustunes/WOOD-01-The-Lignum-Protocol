/* Gera texturas procedurais compartilhadas por plataformas, perigos, inimigos
 * e disparos. A função recebe uma cena e registra recursos no Texture Manager. */
export default function createGameplayTextures(scene) {
  // Graphics é criado fora da lista de exibição com add:false e reutilizado
  // para compor cada imagem. As dimensões dos desenhos são em pixels.
  const g=scene.make.graphics({x:0,y:0,add:false});
  g.fillStyle(0x34372c).fillRect(0,0,96,96);
  // O contador distribui marcas de rocha com multiplicação e resto por 90;
  // i%3 escolhe a cor e i%8 varia a largura das marcas.
  for(let i=0;i<18;i++){g.fillStyle(i%3?0x4a4231:0x27362e).fillRect((i*29)%90,(i*17)%90,8+i%8,3);}
  g.lineStyle(2,0x625038).lineBetween(12,0,19,35).lineBetween(19,35,8,64).lineBetween(76,18,65,57);
  // generateTexture grava uma imagem pela chave; clear prepara o mesmo objeto
  // para o desenho seguinte, sem apagar a textura já registrada.
  g.generateTexture('forest-rock',96,96);g.clear();
  g.fillStyle(0x81969d).fillCircle(24,24,20);
  // π/6 radianos por passo distribui doze dentes em uma volta; cos/sin
  // convertem ângulo em deslocamentos horizontal e vertical ao redor do centro.
  for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillStyle(0xc7d3d2).fillRect(22+Math.cos(a)*20,22+Math.sin(a)*20,6,6);}
  g.fillStyle(0x253c45).fillCircle(24,24,9);g.fillStyle(0xe99c44).fillCircle(24,24,4);g.generateTexture('hazard-saw',48,48);g.clear();
  // A faixa elétrica é uma textura branca que poderá receber aparência pela
  // entidade que a utiliza; em seguida são desenhadas texturas de robô e drone.
  g.fillStyle(0xffffff).fillRect(0,0,110,10);g.generateTexture('hazard-electric',110,10);g.clear();
  g.fillStyle(0x273a45).fillRect(6,5,32,39);g.fillStyle(0xc77b39).fillRect(9,8,26,26);
  g.fillStyle(0x7edcff).fillRect(13,12,18,5);g.fillStyle(0x9aafb5).fillRect(0,25,10,12).fillRect(35,23,9,17);
  g.fillStyle(0x182832).fillRect(6,43,12,9).fillRect(26,43,12,9);g.generateTexture('robot',44,52);g.clear();
  g.fillStyle(0x617c86).fillRect(8,12,40,16).fillRect(0,5,18,5).fillRect(38,5,18,5);
  g.fillStyle(0xe99c44).fillRect(16,15,24,9);g.fillStyle(0x78deff).fillRect(23,25,10,6);g.generateTexture('drone',56,34);g.clear();
  // Usa a mesma dimensão de 5 × 5 dos detritos para preservar os corpos dos projéteis.
  g.fillStyle(0xffffff,.25).fillRect(1,0,3,5).fillRect(0,1,5,3);
  g.fillStyle(0xffffff,.8).fillRect(1,1,3,3);g.fillStyle(0xffffff).fillRect(1,2,3,1);
  // Registra o projétil de 5×5 pixels e libera o Graphics de trabalho. As
  // texturas permanecem no gerenciador mesmo depois de g.destroy().
  g.generateTexture('plasma-bolt',5,5);g.destroy();
}
