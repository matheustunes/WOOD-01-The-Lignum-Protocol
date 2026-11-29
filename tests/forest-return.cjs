/* Testa o caminho do portão de volta aos terminais da floresta original.
 * A travessia usa teclado, física e dano existentes, sem reposicionar o jogador. */
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Abre o navegador e registra erros. await mantém a sequência de comandos,
// e as asserções interrompem o teste quando o estado observado diverge.
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // Executa código na página com referências à cena e ao jogo. state consulta
 // posição, vida, chão, progresso e câmera; alive exige cena ativa e vida positiva.
 const run=code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game',code)(game.scene.getScene('GameScene'),game);},code);
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k,{delay:65});
 const state=()=>run('return {active:game.scene.isActive("GameScene"),x:s.player?.x,y:s.player?.y,hp:s.player?.hp,ground:s.player?.body?.blocked.down,feet:s.player?.body?.bottom,count:s.interactions?.count,checkpoint:s.checkpoints?.index,cameraY:s.cameras.main?.scrollY};');
 const alive=async()=>{const p=await state();assert(p.active&&p.hp>0,JSON.stringify(p));return p;};
 // Guarda o instante do último corte para limitar ataques durante o deslocamento.
 let lastAttack=0;
 // Recebe o destino horizontal em pixels. Mantém a tecla correspondente até
 // chegar à margem ou expirar o prazo e então confirma a distância restante.
 async function walk(x){
  const start=await alive(),direction=x>start.x?'d':'a';await page.keyboard.down(direction);
  const deadline=Date.now()+6500;
  while(Date.now()<deadline){const p=await alive();if(direction==='d'?p.x>=x-18:p.x<=x+18)break;
   if(Date.now()-lastAttack>470){await key('j');lastAttack=Date.now();}await wait(35);
  }
  await page.keyboard.up(direction);await wait(180);const p=await alive();assert(Math.abs(p.x-x)<75,`walk ${x}: ${JSON.stringify(p)}`);
 }
 // Espera contato inferior e compara os pés com a altura esperada; aceita
 // também uma plataforma móvel e lança erro se o tempo de espera terminar.
 async function land(feet){const deadline=Date.now()+2600;while(Date.now()<deadline){const p=await alive();if(p.ground){const moving=await run('return s.moving.some(surface=>Math.abs(s.player.body.bottom-surface.body.top)<4)');assert(Math.abs(p.feet-feet)<5||moving,`surface ${feet}: ${JSON.stringify(p)}`);return;}await wait(40);}throw Error('not landed '+JSON.stringify(await state()));}
 // Recebe destino, altura esperada e opção de salto duplo. Controla direção,
 // teclas e momentos de salto, dash ou ataque e confirma a aterrissagem.
 async function jump(x,feet,double=true){
  const direction=x>(await state()).x?'d':'a';await page.keyboard.down(direction);await page.keyboard.down('Space');let second=false,stopped=false,dashed=false,attacked=false;const began=Date.now();
  while(Date.now()-began<(double?680:400)){const p=await alive();if(!stopped&&(direction==='d'?p.x>=x-20:p.x<=x+20)){await page.keyboard.up(direction);stopped=true;}if(double&&!second&&Date.now()-began>=280){await page.keyboard.down('w');await page.keyboard.up('Space');second=true;}if(feet===680&&!attacked&&Date.now()-began>=210){await key('j');attacked=true;}if(feet===680&&!dashed&&Date.now()-began>=500){await key('k');dashed=true;}await wait(20);}
  await page.keyboard.up('Space');await page.keyboard.up('w');await page.keyboard.up(direction);await wait(180);
  if(Math.abs((await state()).x-x)>65)await walk(x);await land(feet);console.log('waypoint',await state());
 }
 // Acessa a URL do servidor e abre a floresta original. As chamadas seguintes
 // percorrem a fase, ativam terminais e registram capturas dos pontos de passagem.
 try{
  assert(process.env.WOOD_TEST_URL, 'Defina WOOD_TEST_URL para a URL informada pelo Vite');await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
  await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await key('Escape');await wait(750);
  await walk(320);await key('e');await jump(590,1100);await walk(650);await wait(250);assert.equal((await state()).checkpoint,0);
  await page.screenshot({path:'.verification/sector1.png'});
  await walk(740);await jump(1060,1000);await walk(1120);await jump(1245,880,false);
  await jump(1510,760);await jump(1870,640);await walk(2150);await key('e');assert.equal((await state()).count,1);
  await page.screenshot({path:'.verification/sector2.png'});
  await walk(2460);await walk(2360);await land(1280);await walk(2460);await wait(150);assert.equal((await state()).checkpoint,1);
  await walk(2520);await key('e');assert(await run('return s.player.powerUps.shield'));
  await walk(2670);await walk(2850);await land(1400);await key('e');assert(await run('return s.missions.get("secret").completed'));
  await jump(2980,1340,false);await jump(3130,1280,false);await walk(3350);await land(1280);await key('e');assert.equal((await state()).count,2);
  await page.screenshot({path:'.verification/sector3.png'});
  await walk(3500);await jump(3690,1160);await jump(3900,1040);await jump(4120,920);await jump(4340,800);await jump(4560,680);await jump(4800,560);
  await wait(250);assert.equal((await state()).checkpoint,2);
  await walk(4885);await key('e');await walk(5020);await key('e');assert.equal((await state()).count,3);
  await page.screenshot({path:'.verification/sector4.png'});
  await walk(5490);await land(1060);await key('e');await jump(5760,1060);await walk(6000);
  await page.screenshot({path:'.verification/sector5.png'});
  // Do portão, inicia o retorno em direção aos três terminais. Cada sequência
  // de destinos representa um trecho da rota física percorrido pelo teclado.
  await walk(5820);await jump(5630,1012);await walk(5420);await jump(5240,940);await jump(5390,820);await jump(5240,700);await jump(5090,560);await walk(5020);console.log('RETURN THIRD',await state());
  await walk(3350);await land(1280);console.log('RETURN SECOND',await state());
  await walk(3110);await walk(2850);await land(1400);await jump(2750,1280);await walk(2600);await jump(2700,1120);await jump(2590,1000);await jump(2470,880);await jump(2350,760);await jump(2250,640);await walk(2160);console.log('RETURN FIRST',await state());
  // Exige que a página não tenha registrado erros antes de relatar sucesso.
  // finally fecha o navegador mesmo se uma verificação ou deslocamento falhar.
  assert.deepEqual(errors,[]);console.log('PASS: gate to all three terminals via keyboard, normal HP and hazards.');
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});




