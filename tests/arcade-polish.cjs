// Testa parâmetros de movimentação, combo, escalonamento de ataques e mudança
// de fase do minichefe com preparação controlada dos alvos e da arena.
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre Chrome sem janela e coleta erros de página e mensagens de console.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run executa consultas na cena via Playwright; wait e key fornecem atrasos
 // e eventos de teclado com duração configurável em milissegundos.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('ArcadeScene'),arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms),key=(k,delay=60)=>page.keyboard.press(k,{delay});
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(650);
  // Compara velocidade e aceleração durante movimento e reversão; depois
  // verifica salto duplo, dash e a apresentação de aterrissagem.
  await page.keyboard.down('d');await wait(180);let p=await run('return {vx:s.player.body.velocity.x,ax:s.player.body.acceleration.x}');assert(p.vx>200&&p.ax===3100,JSON.stringify(p));
  await page.keyboard.up('d');await page.keyboard.down('a');await wait(45);assert.equal(await run('return s.player.body.acceleration.x'),-5200);await wait(220);assert((await run('return s.player.body.velocity.x'))<0);await page.keyboard.up('a');
  await key('Space',140);await key('w',100);assert.equal(await run('return s.player.jumps'),2);await key('k');assert(await run('return s.player.motor.dashing'));await wait(850);
  await key('Space',90);await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src),p=game.scene.getScene('ArcadeScene').player;return p.state==='LAND'&&p.visual.sprite.scaleY<1;},null,{timeout:2500});
  // Prepara a posição para acionar uma onda e aguarda o surgimento do inimigo.
  await run('s.player.motor.reset();s.player.body.reset(450,582);s.player.setVelocity(0)');await wait(1700);
  assert(await run('return s.director.enemies.length>0'));
  // Registra os valores recebidos por takeDamage do alvo preparado. Três
  // comandos J devem produzir a sequência de danos 20, 24 e 32.
  await run('const e=s.director.enemies[0];e.body.reset(565,580);e.hp=500;s.player.body.reset(510,582);s.player.facing=1;s.hits=[];const old=e.takeDamage.bind(e);e.takeDamage=n=>{s.hits.push(n);old(n)}');await wait(200);
  await key('j');await wait(100);await key('j');await wait(180);await key('j');await wait(600);assert.deepEqual(await run('return s.hits'),[20,24,32]);
  // A reserva de ataques aceita agora, recusa após 100 ms e aceita após 1000 ms.
  assert.deepEqual(await run('const n=s.time.now;s.director.nextAttackAt=0;return [s.director.reserveAttack(n),s.director.reserveAttack(n+100),s.director.reserveAttack(n+1000)]'),[true,false,true]);
  // Remove inimigos e prepara a arena para isolar a fase de pouca vida do chefe;
  // esta preparação não substitui uma travessia ou luta completas.
  await run('for(const e of s.director.enemies)e.destroy();s.director.enemies=[];s.director.wave=null;s.director.pending=0;s.director.index=s.level.waves.length;s.player.body.reset(s.level.bossX-200,582);s.player.setVelocity(0)');await wait(300);
  assert(await run('return !!s.boss&&s.boss.telegraph.commandBuffer.length>0'));await run('s.boss.phase="recover";s.boss.takeDamage(140);s.boss.phase="windup";s.boss.pattern=1;s.boss.until=s.time.now-1');await wait(80);
  assert(await run('return s.boss.hp===135&&s.boss.phase==="recover"&&s.boss.pattern===2'),'fase de pouca vida');
  assert.deepEqual(errors,[]);console.log('PASS: aceleração, reversão, salto duplo, dash, combo, ataques escalonados e segunda fase.');
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
