/* Verifica arte e interação de baú e tronco na campanha usando posições
 * preparadas, com teclas de interação e ataque reais no navegador. */
﻿const {menuClick}=require('./menu-helper.cjs');
// Posição do jogador preparada; interações, áreas de colisão e dano funcionam normalmente.
const{chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Inicia o navegador e coleta erros JavaScript; wait e run auxiliam a espera
// e a inspeção da cena dentro da página.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
const wait=ms=>page.waitForTimeout(ms),run=code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s',code)(game.scene.getScene('CampaignForestScene'));},code);
// Abre o jogo e entra na campanha após o menu e a introdução.
try{await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(400);await menuClick(page,'JOGAR');await wait(400);await page.keyboard.press('Escape');await wait(900);
// Posiciona o jogador junto ao primeiro baú, aciona E e exige abertura,
// melhoria de disparo e mudança visual da arte.
await run('s.player.body.reset(950,582);s.player.setVelocity(0)');await wait(350);assert(await run('return !!s.chests[0].art&&!s.chests[0].opened'));await page.keyboard.press('e',{delay:80});await wait(150);const chest=await run('return {opened:s.chests[0].opened,double:s.weapon.double,alpha:s.chests[0].art.alpha,x:s.player.x,feet:s.player.body.bottom,y:s.chests[0].y}');assert(chest.opened&&chest.double&&chest.alpha<1,JSON.stringify(chest));
// Prepara a posição junto ao tronco, verifica arte e largura do corpo e
// executa quatro cortes. A asserção final exige que o tronco fique inativo.
await run('s.player.body.reset(3315,422);s.player.setVelocity(0);s.player.facing=-1');await wait(400);assert(await run('return s.logs[0].picture&&s.logs[0].body.width===48'));for(let i=0;i<4;i++){await page.keyboard.press('j',{delay:80});await wait(500);}const log=await run('return {active:s.logs[0].active,hp:s.logs[0].hp,x:s.player.x,y:s.player.y,dead:s.player.isDead(),facing:s.player.facing}');assert(!log.active,JSON.stringify(log));assert.deepEqual(errors,[]);console.log('PASS campaign chest and destructible log artwork with real interaction and hits');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
