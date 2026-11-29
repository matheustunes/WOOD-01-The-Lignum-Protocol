// Teste integrado da floresta original com posições e estados preparados para
// isolar itens, checkpoints, perigos, inimigos, plataformas e reinícios.
const {menuClick}=require('./menu-helper.cjs');
const{chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
(async()=>{
 // Abre Chrome automatizado e coleta erros de página e console.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run executa consultas no contexto da cena; place prepara posição e para o
 // corpo. stats conta objetos, corpos, listeners e temporizadores para comparar ciclos.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game','arg',code)(game.scene.getScene('GameScene'),game,arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k,{delay:65});
 const place=async(x,y)=>{await run('s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0);s.player.setAccelerationX(0);',{x,y});await wait(220);};
 const stats=()=>run('let count=0;function visit(o){count++;o.list?.forEach(visit);}s.children.list.forEach(visit);return {count,static:s.physics.world.staticBodies.size,dynamic:s.physics.world.bodies.size,world:s.physics.world.listenerCount("worldstep"),completed:s.missions.listenerCount("completed"),timers:s.time._active.length+s.time._pendingInsertion.length};');
 // Navega pelas opções técnicas até a floresta original e pula a introdução.
 const play=async()=>{await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await key('Escape');await wait(700);};
 try{
  assert(process.env.WOOD_TEST_URL, 'Defina WOOD_TEST_URL para a URL informada pelo Vite');await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await play();
  // Guarda uma referência da cena inicial e verifica o limite vertical do mundo.
  const initial=await stats();assert.equal(await run('return s.physics.world.bounds.height'),1500);
  // Prepara dano e posições para testar cura uma vez, checkpoints, interação,
  // escudo e pausa. O relógio do jogador não deve avançar enquanto a cena pausa.
  await run('s.player.takeDamage(50);');await place(320,1062);await key('e');assert.equal(await run('return s.player.hp'),80);await key('e');assert.equal(await run('return s.player.hp'),80);
  await place(640,1062);assert.equal(await run('return s.checkpoints.index'),0);
  await place(2160,602);await key('e');assert.equal(await run('return s.interactions.count'),1);
  await place(2520,1242);await key('e');assert(await run('return s.player.powerUps.shield'));assert.equal(await run('return s.player.takeDamage(20)'),false);
  await key('Escape');const now=await run('return s.player.now');await wait(450);assert.equal(await run('return s.player.now'),now);await key('Escape');await wait(8300);assert.equal(await run('return s.player.powerUps.shield'),false);
  assert.equal(await run('return s.checkpoints.index'),1);
  // Uma queda deve aplicar penalidade e retornar ao checkpoint, preservando
  // terminais e baús abertos anteriormente.
  const hp=await run('return s.player.hp');await place(2970,1450);assert.equal(await run('return s.player.hp'),hp-15);assert(await run('return Math.abs(s.player.x-2460)<2'));
  assert.equal(await run('return s.interactions.count'),1);assert(await run('return s.chests[0].opened&&s.chests[1].opened'));
  // O baú secreto completa missão e ativa bônus temporário; os blocos seguintes
  // testam dano ao inimigo, expiração do bônus e aquisição de outro reforço.
  await place(2850,1362);await key('e');assert(await run('return s.missions.get("secret").completed'));assert(await run('return s.player.powerUps.attack'));
  // Prepara um robô com 70 HP e usa J. O primeiro golpe deve deixá-lo com
  // 28 HP no estado preparado; o golpe seguinte deve conceder 100 pontos.
  await run('s.enemies.items[1].body.reset(2400,614)');await place(2010,602);
  await run('s.enemies.items[1].body.reset(s.player.x+68,614);s.enemies.items[1].hp=70;s.player.facing=1');
  assert(await run('return s.player.now>=s.player.hurtUntil'), 'WOOD deve estar recuperado antes do teste de ataque');
  await key('j');await wait(210);
  assert.equal(await run('return s.enemies.items[1].hp'),28);await wait(450);await key('j');await wait(350);assert.equal(await run('return s.score'),100);
  await wait(10400);assert.equal(await run('return s.player.powerUps.attack'),false);assert.equal(await run('return s.player.powerUps.damage'),20);
  await place(4920,522);await key('e');assert(await run('return s.player.powerUps.attack'));assert.equal(await run('return s.player.powerUps.damage'),30);
  // Plataforma horizontal carrega WOOD e a vertical mantém o apoio durante a subida.
  await run('s.player.body.reset(s.moving[0].x,s.moving[0].body.top-45);s.player.setVelocity(0);');await wait(320);
  const rx=await run('return s.player.x');await wait(1000);assert(await run('return Math.abs(s.player.x-arg)>25',rx));
  assert(await run('return Math.abs(s.player.body.bottom-s.moving[0].body.top)<5'));
  await run('s.player.body.reset(s.moving[1].x,s.moving[1].body.top-45);s.player.setVelocity(0);');await wait(350);const ry=await run('return s.player.y');await wait(900);assert(await run('return Math.abs(s.player.y-arg)>15',ry));
  assert(await run('return Math.abs(s.player.body.bottom-s.moving[1].body.top)<6'));
  // Serra e ciclo elétrico, protegidos apenas durante o teste de ciclos.
  await wait(1100);const beforeSaw=await run('return s.player.hp');await place(1310,842);assert(await run('return s.player.hp<arg',beforeSaw));
  await run('s.player.powerUps.apply("shield")');await place(3180,1242);const phases=new Set();for(let i=0;i<18;i++){phases.add(await run('return s.hazards.items[2].sprite.tintTopLeft'));await wait(200);}assert(phases.size>=3);
  await place(1730,602);assert.equal(await run('return s.hazards.items[3].phase'),'warning');await wait(650);await place(1870,602);await wait(900);assert.equal(await run('return s.hazards.items[3].phase'),'spent');
  // Drone patrulha/detecta; destruição contribui para a missão opcional.
  await place(4340,762);await wait(350);assert(await run('return Math.abs(s.enemies.items[2].body.velocity.x)>0'));
  await run('s.enemies.items[2].takeDamage(999);s.enemies.items[0].takeDamage(999);');await wait(350);assert.equal(await run('return s.score'),350);assert(await run('return s.missions.get("machines").completed'));
  // Dano letal preparado abre Game Over; o botão deve reiniciar com vida cheia.
  // Três ciclos adicionais comparam stats para detectar acúmulo de recursos.
  await run('s.player.powerUps.shieldUntil=0;s.player.takeDamage(999,0,true);');await wait(1100);assert(await run('return game.scene.isActive("GameOverScene")'));
  await page.mouse.click(640,380,{delay:50});await wait(650);assert(await run('return game.scene.isActive("GameScene")'));assert.deepEqual(await stats(),initial);
  for(let i=0;i<3;i++){await key('Escape');await page.mouse.click(640,420,{delay:50});await wait(180);await play();assert.deepEqual(await stats(),initial);assert.equal(await run('return s.interactions.count'),0);assert(await run('return s.chests.every(c=>!c.opened)'));}
  assert.deepEqual(errors,[]);console.log('PASS systems: chests once, repair clamp, shield duration/pause, attack bonus/expiry, checkpoints/penalty/progress preservation, secret, moving platforms/riding, saw/electric cycle/falling log, robots/drone/score, optional missions, GameOver/retry, three clean restarts.',initial);
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});





