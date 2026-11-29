/* Dados de Serraria Mecânica. A cena constrói objetos e colisões a partir desta tabela;
 * alterar os dados não é necessário para entender os algoritmos que os consomem. */
// Coordenadas em pixels: a passagem inferior permanece acessível em toda a fase.
// Object.freeze impede alterações diretas nas propriedades do objeto principal.
// As coordenadas do mapa são expressas em pixels no mundo, não na tela física.
export const SAWMILL=Object.freeze({
  // width/height definem limites do mundo; bossX é a posição do chefe e
  // bossTrigger é consultado pela lógica Arcade compartilhada; SawmillScene
  // também possui sua própria condição de criação do chefe após x>16550.
  width:17600,height:720,bossTrigger:18000,bossX:17000,
  // Limites horizontais das seções, usados pela construção do fundo da cena.
  sections:[0,2200,4400,6600,8800,11000,13200,15400,17600],
  // Cada plataforma fornece x/y da origem e w de largura; a cena define a
  // espessura e cria separadamente sua aparência e corpo estático Arcade.
  platforms:[{x:650,y:530,w:220},{x:1150,y:465,w:220},{x:1800,y:520,w:180},{x:2650,y:500,w:240},{x:3400,y:450,w:230},{x:4100,y:530,w:220},{x:4900,y:480,w:220},{x:5750,y:520,w:230},{x:6400,y:460,w:220},{x:7390,y:530,w:230},{x:8170,y:475,w:220},{x:8750,y:520,w:200},{x:9750,y:455,w:240},{x:10600,y:530,w:230},{x:11400,y:470,w:220},{x:12300,y:520,w:240},{x:13200,y:460,w:220},{x:14100,y:530,w:220},{x:15000,y:470,w:240},{x:15900,y:520,w:220},{x:16600,y:490,w:180}],
  // Coberturas usam x, largura w e altura h; sua posição vertical é calculada
  // em relação ao chão no código que constrói as superfícies.
  covers:[{x:2050,w:65,h:50},{x:4450,w:65,h:52},{x:6750,w:65,h:50},{x:9050,w:65,h:52},{x:11300,w:65,h:50},{x:13700,w:65,h:52},{x:15500,w:65,h:50}],
  // Troncos trazem posição e hp inicial; recebem dano pelo sistema de combate.
  logs:[{x:3500,y:450,hp:60},{x:9900,y:455,hp:60},{x:14200,y:530,hp:60}],
  // Serras usam coordenadas x/y. chests lista posições e chaves de recompensa;
  // quando y é omitido, o construtor da cena usa a altura padrão do chão.
  saws:[{x:2900,y:596},{x:5600,y:596},{x:8400,y:596},{x:12200,y:596},{x:14800,y:596}],
  chests:[{x:1050,reward:'heal'},{x:3590,y:450,reward:'rapid'},{x:6200,reward:'shield'},{x:9200,reward:'heal'},{x:12500,y:520,reward:'double'},{x:15700,reward:'heal'}],
  // at é a posição horizontal que inicia o encontro; types define a ordem dos
  // inimigos, max limita simultâneos e interval é o atraso entre criações em ms.
  waves:[
    {at:450,types:['mill_lumber','mill_drone'],max:2,interval:1100},
    {at:2650,types:['mill_lumber','mill_crusher','mill_drone'],max:3,interval:1100},
    {at:4800,types:['mill_drone','mill_press','mill_lumber'],max:3,interval:1100},
    {at:7000,types:['mill_crusher','mill_drone','mill_lumber'],max:3,interval:1000},
    {at:9200,types:['mill_press','mill_lumber','mill_drone'],max:3,interval:1100},
    {at:11400,types:['mill_crusher','mill_press','mill_drone'],max:3,interval:1100},
    {at:13600,types:['mill_lumber','mill_crusher','mill_drone','mill_press'],max:3,interval:1100},
    {at:15700,types:['mill_drone','mill_lumber','mill_crusher'],max:3,interval:1100}
  ],
  // x identifica o ponto de retorno e waves informa quantas ondas devem ter
  // sido concluídas para ativá-lo e restaurar o índice de progressão.
  checkpoints:[{x:2300,waves:1},{x:6850,waves:3},{x:11200,waves:5},{x:15450,waves:7},{x:16500,waves:8}]
});
