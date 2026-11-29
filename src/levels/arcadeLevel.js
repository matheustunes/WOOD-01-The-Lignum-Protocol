/* Dados de protótipo separado de ação. A cena constrói objetos e colisões a partir desta tabela;
 * alterar os dados não é necessário para entender os algoritmos que os consomem. */
// Coordenadas exclusivas da cena experimental; a floresta original não usa este mapa.
// Object.freeze impede alterações diretas nas propriedades do objeto principal.
// As coordenadas do mapa são expressas em pixels no mundo, não na tela física.
export const ARCADE_LEVEL=Object.freeze({
  // width/height definem limites do mundo; bossX é a posição do chefe e
  // bossTrigger é uma coordenada consultada pela cena como parte da progressão.
  width:14000,height:720,bossX:13550,bossTrigger:13000,
  // Limites horizontais das seções, usados pela construção do fundo da cena.
  sections:[0,2200,4500,7000,9000,12000,14000],
  // Cada plataforma fornece x/y da origem e w de largura; a cena define a
  // espessura e cria separadamente sua aparência e corpo estático Arcade.
  platforms:[
    {x:740,y:540,w:210},{x:1150,y:485,w:200},{x:1700,y:545,w:200},
    {x:2350,y:530,w:230},{x:2750,y:460,w:260},{x:3180,y:515,w:230},{x:3660,y:455,w:220},{x:4100,y:535,w:230},
    {x:4600,y:530,w:220},{x:5000,y:455,w:240},{x:5450,y:520,w:230},{x:6000,y:470,w:220},{x:6500,y:535,w:220},
    {x:7100,y:530,w:220},{x:7510,y:465,w:230},{x:7970,y:520,w:240},{x:8460,y:465,w:220},
    {x:9180,y:535,w:220},{x:9600,y:460,w:230},{x:10070,y:520,w:230},{x:10550,y:460,w:220},{x:11000,y:530,w:220},
    {x:12350,y:500,w:210},{x:12800,y:460,w:220},{x:13200,y:515,w:190},
  ],
  // Coberturas usam x, largura w e altura h; sua posição vertical é calculada
  // em relação ao chão no código que constrói as superfícies.
  covers:[{x:2030,w:60,h:50},{x:4000,w:60,h:54},{x:4890,w:60,h:50},{x:5810,w:60,h:54},{x:7840,w:60,h:50},{x:9490,w:60,h:54},{x:10870,w:60,h:50}],
  // Troncos trazem posição e hp inicial; recebem dano pelo sistema de combate.
  logs:[{x:2850,y:460,hp:60},{x:7600,y:465,hp:60},{x:10160,y:520,hp:60}],
  // Serras usam coordenadas x/y. chests lista posições e chaves de recompensa;
  // quando y é omitido, o construtor da cena usa a altura padrão do chão.
  saws:[{x:5230,y:596},{x:6170,y:596},{x:10240,y:596}],
  chests:[{x:720,reward:'double'},{x:3650,reward:'rapid'},{x:7550,y:465,reward:'spread'},{x:9050,reward:'heal'},{x:6850,reward:'heal'}],
  // at é a posição horizontal que inicia o encontro; types define a ordem dos
  // inimigos, max limita simultâneos e interval é o atraso entre criações em ms.
  waves:[
    {at:400,types:['chaser','chaser','jumper'],max:3,interval:850},
    {at:2350,types:['drone','drone','shooter'],max:3,interval:950},
    {at:4700,types:['jumper','chaser','shooter'],max:3,interval:900},
    {at:7100,types:['shooter','armored','drone'],max:3,interval:1000},
    {at:9450,types:['jumper','drone','shooter','armored'],max:3,interval:900},
  ],
});
