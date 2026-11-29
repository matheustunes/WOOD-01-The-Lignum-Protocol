/* Percurso da floresta original usando entradas de teclado e física do jogo.
 * O teste observa estado pelo navegador; não reposiciona o personagem. */
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run consulta a GameScene dentro da aba; state devolve posição, vida,
 // contato com o chão, terminais, checkpoint e posição vertical da câmera.
 const run=code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game',code)(game.scene.getScene('GameScene'),game);},code);
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k,{delay:65});
 // WOOD_SKIP escolhe quais índices serão ignorados inicialmente. Set facilita
 // verificar pertencimento; expected acompanha quantos terminais foram ativados.
 const skip=new Set((process.env.WOOD_SKIP||'1,2,3').split(',').map(Number));let expected=0;
 // Na ida, ativa apenas índices fora de skip; na volta, recover ativa apenas
 // os esquecidos. Cada função compara a contagem real com expected.
 async function terminal(n){if(!skip.has(n)){await key('e');expected++;}assert.equal((await state()).count,expected);}
 // recover recebe o número do terminal omitido. Se ele estiver no conjunto
 // skip, envia E e incrementa a contagem esperada; a asserção compara o
 // progresso observado na cena, inclusive quando não há terminal a recuperar.
 async function recover(n){if(skip.has(n)){await key('e');expected++;}assert.equal((await state()).count,expected);}
 const state=()=>run('return {active:game.scene.isActive("GameScene"),x:s.player?.x,y:s.player?.y,hp:s.player?.hp,ground:s.player?.body?.blocked.down,feet:s.player?.body?.bottom,count:s.interactions?.count,checkpoint:s.checkpoints?.index,cameraY:s.cameras.main?.scrollY};');
 // alive falha se a cena deixou de estar ativa ou a vida zerou, evitando
 // interpretar uma derrota como travessia bem-sucedida.
 const alive=async()=>{const p=await state();assert(p.active&&p.hp>0,JSON.stringify(p));return p;};
 let lastAttack=0;
 // Mantém a direção até perto de x ou até o prazo de 6500 ms. Durante a
 // caminhada, pressiona J em intervalos para enfrentar inimigos pelo controle.
 async function walk(x){
  const start=await alive(),direction=x>start.x?'d':'a';await page.keyboard.down(direction);
  const deadline=Date.now()+6500;
  while(Date.now()<deadline){const p=await alive();if(direction==='d'?p.x>=x-18:p.x<=x+18)break;
   if(Date.now()-lastAttack>470){await key('j');lastAttack=Date.now();}await wait(35);
  }
  await page.keyboard.up(direction);await wait(180);const p=await alive();assert(Math.abs(p.x-x)<75,`walk ${x}: ${JSON.stringify(p)}`);
 }
 // Aguarda contato com solo e compara a base do corpo com feet, em pixels.
 // Uma plataforma móvel também é aceita quando está sob os pés.
 async function land(feet){const deadline=Date.now()+2600;while(Date.now()<deadline){const p=await alive();if(p.ground){const moving=await run('return s.moving.some(surface=>Math.abs(s.player.body.bottom-surface.body.top)<4)');const crate=feet===1060&&p.x>=5580&&p.x<=5695&&Math.abs(p.feet-1012)<5;assert(Math.abs(p.feet-feet)<5||moving||crate,`surface ${feet}: ${JSON.stringify(p)}`);return;}await wait(40);}throw Error('not landed '+JSON.stringify(await state()));}
 // Mantém a direção e Space; quando double é verdadeiro, pressiona W depois
 // de 280 ms. A chegada é confirmada por land usando a altura esperada.
 async function jump(x,feet,double=true){
  const direction=x>(await state()).x?'d':'a';await page.keyboard.down(direction);await page.keyboard.down('Space');let second=false,stopped=false,dashed=false,attacked=false;const began=Date.now();
  while(Date.now()-began<(double?680:400)){const p=await alive();if(!stopped&&(direction==='d'?p.x>=x-20:p.x<=x+20)){await page.keyboard.up(direction);stopped=true;}if(double&&!second&&Date.now()-began>=280){await page.keyboard.down('w');await page.keyboard.up('Space');second=true;}if(feet===680&&!attacked&&Date.now()-began>=210){await key('j');attacked=true;}if(feet===680&&!dashed&&Date.now()-began>=500){await key('k');dashed=true;}await wait(20);}
  await page.keyboard.up('Space');await page.keyboard.up('w');await page.keyboard.up(direction);await wait(180);
  if(Math.abs((await state()).x-x)>65)await walk(x);await land(feet);console.log('waypoint',await state());
 }
 // O servidor Vite deve estar ativo na URL informada. A navegação seleciona
 // a floresta original e pula a introdução antes do primeiro ponto de controle.
 try{
  assert(process.env.WOOD_TEST_URL, 'Defina WOOD_TEST_URL para a URL informada pelo Vite');await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
  await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await key('Escape');await wait(750);
  // Cada conjunto de walk/jump e interações segue uma seção do mapa, confere
  // checkpoint ou terminal e registra imagens nas posições previstas.
  await walk(320);await key('e');await jump(590,1100);await walk(650);await wait(250);assert.equal((await state()).checkpoint,0);
  await page.screenshot({path:'.verification/sector1.png'});
  await walk(740);await jump(1060,1000);await walk(1120);await jump(1245,880,false);
  await jump(1510,760);await jump(1870,640);await walk(2150);await terminal(1);
  await page.screenshot({path:'.verification/sector2.png'});
  await walk(2460);await walk(2360);await land(1280);await walk(2460);await wait(150);assert.equal((await state()).checkpoint,1);
  await walk(2520);await key('e');assert(await run('return s.player.powerUps.shield'));
  await walk(2670);await walk(2850);await land(1400);await key('e');assert(await run('return s.missions.get("secret").completed'));
  await jump(2980,1340,false);await jump(3130,1280,false);await walk(3350);await land(1280);await terminal(2);
  await page.screenshot({path:'.verification/sector3.png'});
  await walk(3500);await jump(3690,1160);await jump(3900,1040);await jump(4120,920);await jump(4340,800);await jump(4560,680);await jump(4800,560);
  await wait(250);assert.equal((await state()).checkpoint,2);
  await walk(4885);await key('e');await walk(5020);await terminal(3);
  await page.screenshot({path:'.verification/sector4.png'});
  await walk(5490);await land(1060);await key('e');await jump(5760,1060);await walk(6000);
  await page.screenshot({path:'.verification/sector5.png'});
  // Ao chegar com terminais pendentes, exige portão bloqueado. A rota seguinte
  // percorre as plataformas de retorno e recupera os índices selecionados.
  await key('e');await wait(300);assert.equal((await state()).count,expected);assert.equal(await run('return s.interactions.gate.unlocked'),false);assert((await state()).active);
  await walk(5820);await jump(5630,1012);await walk(5420);await jump(5240,940);await jump(5390,820);await jump(5240,700);await jump(5090,560);await walk(5020);await recover(3);
  // Só visita trechos adicionais quando o primeiro ou segundo terminal foi
  // omitido; depois volta à copa e ao portão com expected igual a três.
  if(skip.has(1)||skip.has(2)){await walk(3350);await land(1280);await recover(2);}
  if(skip.has(1)){
    await walk(3110);await walk(2850);await land(1400);await jump(2750,1280);await walk(2600);await jump(2700,1120);await jump(2590,1000);await jump(2470,880);await jump(2350,760);await jump(2250,640);await walk(2160);await recover(1);
    await walk(2460);await walk(2360);await land(1280);await walk(2670);await walk(2850);await land(1400);await jump(2980,1340,false);await jump(3130,1280,false);
  }
  assert.equal(expected,3);
  if(skip.has(1)||skip.has(2)){await walk(3500);await jump(3690,1160);await jump(3900,1040);await jump(4120,920);await jump(4340,800);await jump(4560,680);await jump(4800,560);}
  await walk(5490);await land(1060);await jump(5760,1060);await walk(6000);await key('e');await wait(900);assert(await run('return game.scene.isActive("VictoryScene")'));
  assert.deepEqual(errors,[]);console.log('PASS: skipped terminals '+[...skip]+'; return and victory via keyboard.');
 // Fecha o navegador e registra erros mesmo se uma asserção interromper a rota.
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});



