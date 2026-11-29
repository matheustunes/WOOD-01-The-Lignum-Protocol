/* Dados de primeira fase da campanha. A cena constrói objetos e colisões a partir desta tabela;
 * alterar os dados não é necessário para entender os algoritmos que os consomem. */
// Percurso separado de ação: as coordenadas indicam o topo e a esquerda das plataformas.
// Object.freeze impede alterações diretas nas propriedades do objeto principal.
// As coordenadas do mapa são expressas em pixels no mundo, não na tela física.
export const CAMPAIGN_FOREST = Object.freeze({
  // width/height definem limites do mundo; bossX é a posição do chefe e
  // bossTrigger é uma coordenada consultada pela cena como parte da progressão.
  width: 22000, height: 720, bossTrigger: 20900, bossX: 21500,
  // Limites horizontais das seções, usados pela construção do fundo da cena.
  sections: [0, 2400, 5100, 7900, 10600, 13500, 16400, 19500, 22000],
  // Cada plataforma fornece x/y da origem e w de largura; a cena define a
  // espessura e cria separadamente sua aparência e corpo estático Arcade.
  platforms: [
    {x:780,y:540,w:210},{x:1220,y:480,w:200},{x:1800,y:535,w:220},
    {x:2730,y:530,w:230},{x:3160,y:460,w:260},{x:3670,y:515,w:230},{x:4220,y:455,w:220},{x:4780,y:535,w:230},
    {x:5400,y:530,w:220},{x:5860,y:455,w:240},{x:6410,y:520,w:230},{x:6970,y:470,w:220},{x:7520,y:535,w:220},
    {x:8260,y:530,w:220},{x:8670,y:465,w:230},{x:9210,y:520,w:240},{x:9790,y:465,w:220},
    {x:11000,y:535,w:220},{x:11500,y:460,w:230},{x:12100,y:520,w:230},{x:12700,y:460,w:220},
    {x:13900,y:530,w:220},{x:14500,y:455,w:240},{x:15100,y:520,w:230},{x:15700,y:470,w:220},
    {x:17100,y:535,w:220},{x:17700,y:465,w:230},{x:18300,y:520,w:240},{x:18900,y:465,w:220},
    {x:20100,y:500,w:210},{x:20650,y:460,w:220},{x:21150,y:515,w:190},
  ],
  // Coberturas usam x, largura w e altura h; sua posição vertical é calculada
  // em relação ao chão no código que constrói as superfícies.
  covers: [{x:2180,w:60,h:50},{x:4550,w:60,h:54},{x:6250,w:60,h:50},{x:7350,w:60,h:54},{x:9520,w:60,h:50},{x:11900,w:60,h:54},{x:14800,w:60,h:50},{x:18020,w:60,h:54}],
  // Troncos trazem posição e hp inicial; recebem dano pelo sistema de combate.
  logs: [{x:3260,y:460,hp:60},{x:8760,y:465,hp:60},{x:12200,y:520,hp:60},{x:18400,y:520,hp:60}],
  // Serras usam coordenadas x/y. chests lista posições e chaves de recompensa;
  // quando y é omitido, o construtor da cena usa a altura padrão do chão.
  saws: [{x:6100,y:596},{x:7540,y:596},{x:12400,y:596},{x:15400,y:596}],
  chests: [
    {x:950,reward:'double'}, {x:4400,reward:'rapid'}, {x:8700,y:465,reward:'spread'},
    {x:10100,reward:'heal'}, {x:13200,reward:'shield'}, {x:16100,reward:'heal'}, {x:19500,reward:'heal'},
  ],
  // at é a posição horizontal que inicia o encontro; types define a ordem dos
  // inimigos, max limita simultâneos e interval é o atraso entre criações em ms.
  waves: [
    {at:450,types:['chaser','chaser','jumper'],max:3,interval:850},
    {at:2750,types:['drone','drone','shooter'],max:3,interval:950},
    {at:5350,types:['jumper','chaser','shooter'],max:3,interval:900},
    {at:8050,types:['shooter','armored','drone'],max:3,interval:1000},
    {at:10800,types:['jumper','drone','shooter'],max:3,interval:900},
    {at:13600,types:['chaser','armored','drone'],max:3,interval:950},
    {at:16600,types:['shooter','jumper','armored','drone'],max:3,interval:950},
    {at:19300,types:['drone','chaser','shooter'],max:3,interval:900},
  ],
  // x identifica o ponto de retorno e waves informa quantas ondas devem ter
  // sido concluídas para ativá-lo e restaurar o índice de progressão.
  checkpoints: [
    {x:2450,waves:1}, {x:7900,waves:3}, {x:13500,waves:5}, {x:19200,waves:7}, {x:20700,waves:8},
  ],
});
