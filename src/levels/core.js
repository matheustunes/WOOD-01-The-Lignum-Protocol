/* Dados de Núcleo da IA. A cena constrói objetos e colisões a partir desta tabela;
 * alterar os dados não é necessário para entender os algoritmos que os consomem. */
// As rotas elevadas são opcionais; o chão mantém os encontros acessíveis.
// Object.freeze impede alterações diretas nas propriedades do objeto principal.
// As coordenadas do mapa são expressas em pixels no mundo, não na tela física.
export const CORE=Object.freeze({
  // width/height definem limites do mundo; bossX é a posição do chefe e
  // bossTrigger é consultado pela lógica Arcade compartilhada; CoreScene
  // também possui sua própria condição de criação do chefe após x>17450.
  width:18600,height:720,bossTrigger:19000,bossX:18000,
  // Limites horizontais das seções, usados pela construção do fundo da cena.
  sections:[0,2300,4600,6900,9200,11500,13800,16100,18600],
  // Cada plataforma fornece x/y da origem e w de largura; a cena define a
  // espessura e cria separadamente sua aparência e corpo estático Arcade.
  platforms:[{x:720,y:520,w:210},{x:1350,y:460,w:210},{x:2070,y:520,w:190},{x:2900,y:485,w:220},{x:3640,y:445,w:210},{x:4380,y:510,w:210},{x:5200,y:470,w:200},{x:6000,y:520,w:220},{x:6800,y:450,w:220},{x:7600,y:510,w:210},{x:8400,y:465,w:210},{x:9250,y:520,w:200},{x:10050,y:450,w:220},{x:10900,y:510,w:200},{x:11700,y:470,w:210},{x:12500,y:520,w:210},{x:13350,y:450,w:220},{x:14200,y:510,w:210},{x:15000,y:470,w:210},{x:15800,y:520,w:200},{x:16700,y:465,w:210},{x:17500,y:510,w:190}],
  // Coberturas usam x, largura w e altura h; sua posição vertical é calculada
  // em relação ao chão no código que constrói as superfícies.
  covers:[{x:2500,w:60,h:48},{x:4700,w:60,h:48},{x:7100,w:60,h:48},{x:9600,w:60,h:48},{x:12000,w:60,h:48},{x:14600,w:60,h:48},{x:16900,w:60,h:48}],
  // Troncos trazem posição e hp inicial; recebem dano pelo sistema de combate.
  logs:[{x:3690,y:445,hp:60},{x:10100,y:450,hp:60},{x:15100,y:470,hp:60}],
  // Serras usam coordenadas x/y. chests lista posições e chaves de recompensa;
  // quando y é omitido, o construtor da cena usa a altura padrão do chão.
  saws:[],chests:[{x:1050,reward:'heal'},{x:3900,reward:'shield'},{x:6200,reward:'rapid'},{x:9500,reward:'heal'},{x:12700,reward:'shield'},{x:16300,reward:'heal'}],
  // at é a posição horizontal que inicia o encontro; types define a ordem dos
  // inimigos, max limita simultâneos e interval é o atraso entre criações em ms.
  waves:[
    {at:450,types:['core_corrupt','core_watcher'],max:2,interval:1100},
    {at:2800,types:['core_sentinel','core_corrupt','core_watcher'],max:3,interval:1100},
    {at:5100,types:['core_watcher','core_executor','core_corrupt'],max:3,interval:1100},
    {at:7400,types:['core_sentinel','core_watcher','core_corrupt'],max:3,interval:1100},
    {at:9700,types:['core_executor','core_corrupt','core_watcher'],max:3,interval:1100},
    {at:12000,types:['core_sentinel','core_executor','core_watcher'],max:3,interval:1100},
    {at:14300,types:['core_corrupt','core_sentinel','core_watcher','core_executor'],max:3,interval:1100},
    {at:16400,types:['core_watcher','core_corrupt','core_sentinel'],max:3,interval:1100}
  ],
  // x identifica o ponto de retorno e waves informa quantas ondas devem ter
  // sido concluídas para ativá-lo e restaurar o índice de progressão.
  checkpoints:[{x:2600,waves:1},{x:7200,waves:3},{x:11800,waves:5},{x:16200,waves:7},{x:17400,waves:8}]
});
