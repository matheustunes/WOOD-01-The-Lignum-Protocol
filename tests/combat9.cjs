/* Testa combate da floresta original usando navegador e entradas de teclado;
 * posições, alvos e alguns estados são preparados diretamente para isolamento. */
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 assert(process.env.WOOD_TEST_URL,'Defina WOOD_TEST_URL');
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run executa um trecho dentro da aba com a GameScene; place reposiciona o
 // corpo para isolar cada caso e espera a física estabilizar antes da entrada.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game','arg',code)(game.scene.getScene('GameScene'),game,arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms),key=(k,delay=65)=>page.keyboard.press(k,{delay});
 const place=async(x,y)=>{await run('s.player.motor.reset();s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0);s.player.setAccelerationX(0)',{x,y});await wait(250);};
 try{
  await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>testGame.scene.isActive('MenuScene'));await page.evaluate(()=>{testGame.scene.stop('MenuScene');testGame.scene.start('GameScene',{fromIntro:true});});await page.waitForFunction(()=>testGame.scene.isActive('GameScene')&&!!testGame.scene.getScene('GameScene').player?.body);await wait(700);
  // Verifica plasma para a esquerda, rejeição por cadência e disparo durante
  // salto. As asserções consultam velocidades e quantidade de projéteis ativos.
  await place(600,1062);await run('s.player.facing=-1');await key('l');assert(await run('return s.plasma.group.getChildren().some(p=>p.active&&p.body.velocity.x<0)'));
  const ready=await run('return s.plasma.readyAt');await key('l');assert.equal(await run('return s.plasma.readyAt'),ready,'cadência limitada');
  await wait(600);await key('Space',120);await key('l');assert(await run('return !s.player.body.blocked.down && s.plasma.group.countActive(true)>0'),'disparo no salto');await wait(700);
  console.log('log body',await run('const b=s.logs[0].body;return {x:b.x,y:b.y,w:b.width,h:b.height}'));
  // Três cortes separados devem reduzir o tronco de 60 para 40, depois 20 e
  // finalmente destruí-lo, sem aplicar dano repetido no mesmo golpe.
  await place(160,862);await run('s.player.facing=-1');await key('j');await wait(300);
  assert.equal(await run('return s.logs[0].hp'),40,'primeiro corte: dano único');
  await wait(400);await key('j');await wait(300);assert.equal(await run('return s.logs[0].hp'),20);
  await wait(400);await key('j');await wait(300);assert.equal(await run('return s.logs[0].active'),false,'tronco destruído');
  // Abre baús preparados e verifica as três melhorias no gerenciador do jogador.
  await place(320,1062);await key('e');assert(await run('return s.player.powerUps.has("doubleCut")'));
  await place(2520,1242);await key('e');assert(await run('return s.player.powerUps.has("doubleShot")'));
  await place(4920,522);await key('e');assert(await run('return s.player.powerUps.has("overcharge")'));
  // Prepara vida e posição do inimigo para medir dano do disparo duplo e do
  // corte duplo com entradas reais; a vida elevada isola a medição do impacto.
  await place(640,1062);await run('s.enemies.items[0].body.reset(810,1070);s.enemies.items[0].hp=1000;s.enemies.items[0].patrolData.min=810;s.enemies.items[0].patrolData.max=810;s.player.facing=1');
  await key('l');await wait(500);const afterShot=await run('return s.enemies.items[0].hp');assert(afterShot<=970,'disparo duplo deve atingir o inimigo');
  await place(700,1062);await run('s.enemies.items[0].body.reset(770,1070);s.enemies.items[0].hp=1000;s.player.facing=1;s.player.powerUps.attackUntil=0');await key('j');await wait(350);
  const cut=await run('return s.enemies.items[0].hp');assert(cut<=972&&cut>=970,`corte duplo: ${cut}`);
  // Segura U por 800 ms, reposiciona o alvo antes da liberação e exige 60 de
  // dano e um prazo de recarga futura para o golpe de sobrecarga.
  await run('s.enemies.items[0].body.reset(1100,950);s.enemies.items[0].hp=1000');await wait(600);await place(700,1062);await run('s.player.facing=1');await page.keyboard.down('u');await wait(800);await run('s.enemies.items[0].body.reset(770,1070)');await page.keyboard.up('u');await wait(350);
  assert.equal(await run('return s.enemies.items[0].hp'),940,'sobrecarga causa 60');assert(await run('return s.player.overchargeReadyAt>s.player.now'));
  // A queda testa preservação das melhorias. Em seguida força várias tentativas
  // para verificar limite de 12 projéteis e sua remoção por alcance ou cenário.
  await place(4800,522);await run('s.player.body.reset(5230,1450);s.player.setVelocity(0)');await wait(300);assert(await run('return s.player.powerUps.has("doubleCut")&&s.player.powerUps.has("doubleShot")&&s.player.powerUps.has("overcharge")&&s.chests[0].opened'));
  await place(500,1062);assert(await run('s.plasma.group.clear(true,true);s.player.facing=1;for(let i=0;i<6;i++){s.plasma.readyAt=0;if(!s.plasma.fire())return false;}s.plasma.readyAt=0;return s.plasma.group.countActive(true)===12&&!s.plasma.fire()'));
  await wait(1300);assert.equal(await run('return s.plasma.group.countActive(true)'),0,'projéteis são removidos por alcance ou cenário');
  assert.deepEqual(errors,[]);console.log('PASS combate: tronco, melhorias, plasma duplo, corte duplo, sobrecarga e checkpoint.');
 // Registra erros coletados e fecha o navegador mesmo quando uma asserção falha.
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
