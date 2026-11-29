// Testa entrada, disparos, melhorias, chefe e reinício no protótipo. Usa
// reposicionamento e estados preparados para isolar diversos componentes.
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // A URL do Vite é obrigatória. O navegador sem janela registra erros para
 // verificação ao final; os caminhos podem ser configurados por ambiente.
 assert(process.env.WOOD_TEST_URL,'Defina WOOD_TEST_URL');const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run executa código no navegador com cena e jogo; place prepara corpo e
 // velocidade, enquanto key simula uma tecla com duração em milissegundos.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game','arg',code)(game.scene.getScene('ArcadeScene'),game,arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms),key=(k,delay=60)=>page.keyboard.press(k,{delay});
 const place=async(x,y)=>{await run('s.player.motor.reset();s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0)',{x,y});await wait(250);};
 try{
  await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
  await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('ArcadeScene'));await wait(600);
  // Movimento e fogo contínuo devem produzir avanço e projéteis reutilizados;
  // o grupo aliado deve manter capacidade de 42 objetos.
  await page.keyboard.down('d');await page.keyboard.down('l');await wait(500);
  let state=await run('return {x:s.player.x,shots:s.plasma.friendly.countActive(true),pool:s.plasma.friendly.getLength()}');assert(state.x>170&&state.shots>=2&&state.pool===42,JSON.stringify(state));
  await page.keyboard.up('d');await page.keyboard.up('l');await wait(250);
  // I combina mira para cima com disparo; ao pressionar direita também,
  // verifica componentes vertical e horizontal de um disparo diagonal.
  await page.keyboard.down('i');await page.keyboard.down('l');await wait(200);
  assert(await run('return s.plasma.friendly.getChildren().some(b=>b.active&&b.body.velocity.y< -700&&Math.abs(b.body.velocity.x)<2)'));
  await page.keyboard.down('d');await wait(200);assert(await run('return s.plasma.friendly.getChildren().some(b=>b.active&&b.body.velocity.x>400&&b.body.velocity.y< -400)'));
  await page.keyboard.up('i');await page.keyboard.up('d');await page.keyboard.up('l');await key('Space',150);await page.keyboard.down('l');await wait(180);assert(await run('return !s.player.body.blocked.down&&s.plasma.friendly.countActive(true)>0'));await page.keyboard.up('l');
  // Posiciona junto de cada baú para isolar as recompensas: tiro/corte duplos,
  // tiro rápido, espalhamento/sobrecarga e cura. Depois segura U para carregar.
  const chests=await run('return s.chests.map(c=>({x:c.x,y:c.y}))');
  await place(chests[0].x,chests[0].y-38);await key('e');assert(await run('return s.weapon.double&&s.chests[0].opened&&s.player.powerUps.has("doubleCut")'));
  await place(chests[1].x,chests[1].y-38);await key('e');assert(await run('return s.weapon.rapidUntil>s.player.now&&s.chests[1].opened'));
  await place(chests[2].x,chests[2].y-38);await key('e');assert(await run('return s.weapon.spread&&s.chests[2].opened&&s.player.powerUps.has("overcharge")'));
  await run('s.player.hp=40');await place(chests[3].x,chests[3].y-38);await key('e');assert.equal(await run('return s.player.hp'),80);
  await key('u',800);await wait(100);assert(await run('return s.player.overchargeReadyAt>s.player.now'),'sobrecarga desbloqueada');
  // Verificação isolada do chefe: usa dano direto em estados preparados e
  // também dispara plasma real para verificar a janela de vulnerabilidade.
  // A arena é preparada após remover a onda; isso não testa uma travessia até o
  // chefe. Verifica proteção durante windup e dano real por plasma na recuperação.
  await run('for(const e of s.director.enemies)e.destroy();s.director.enemies=[];s.director.wave=null;s.director.pending=0;s.director.index=s.level.waves.length');const bossX=await run('return s.level.bossX');await place(bossX-200,582);await wait(250);
  assert(await run('return !!s.boss'));await page.screenshot({path:'.verification/arcade-boss.png'});await run('s.boss.phase="windup";s.boss.until=s.time.now+5000');const initial=await run('return s.boss.hp');await run('s.boss.takeDamage(30)');assert.equal(await run('return s.boss.hp'),initial,'core protegido');await run('s.boss.until=s.time.now+100');
  await wait(1500);assert.equal(await run('return s.boss.phase'),'recover');await page.keyboard.down('l');await wait(600);await page.keyboard.up('l');assert((await run('return s.boss.hp'))<initial,'dano real de plasma');
  // Dano preparado encerra o chefe e o clique reinicia; dano letal preparado
  // testa Game Over e novo reinício com vida restaurada.
  await run('s.boss.phase="recover";s.boss.takeDamage(999)');await wait(1100);assert(await run('return s.finished'));await page.mouse.click(640,365);await wait(600);assert.equal(await run('return s.finished'),false);
  await run('s.player.powerUps.shieldUntil=0;s.player.takeDamage(999,0,true)');await wait(1200);assert(await run('return s.finished&&s.player.isDead()'));await page.mouse.click(640,365);await wait(600);assert(await run('return !s.finished&&s.player.hp===100'));
  assert.deepEqual(errors,[]);console.log('PASS: arcade input, pooled shooting, chest upgrades, boss damage/victory, death/retry.');
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
