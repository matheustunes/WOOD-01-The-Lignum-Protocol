/* Testa esteira, serra, plataforma móvel e prensa da serraria com posições
 * preparadas; colisão e dano permanecem executados pela cena do jogo. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Cria Chrome automatizado e registra erros de página para a asserção final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run recebe um trecho de código do próprio teste e o executa na página com
// referências ao jogo e à cena da serraria; retorna o resultado ao Node.
const run=code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',code)(game,game.scene.getScene('SawmillScene'));},code);
// Carrega o jogo e inicia a serraria após o menu. Aguarda o sistema de perigos
// existir antes de reposicionar o jogador para os testes isolados.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));await run('game.scene.stop("MenuScene");game.scene.start("SawmillScene",{demo:true})');await page.waitForFunction(()=>!!window.testGame.scene.getScene('SawmillScene').hazards);
// Coloca WOOD na esteira, registra x e verifica deslocamento após a espera.
await run('s.director.index=8;s.player.body.reset(2500,570);s.player.setVelocity(0)');await page.waitForTimeout(600);let x=await run('return s.player.x');await page.waitForTimeout(750);assert((await run('return s.player.x'))>x+12,'esteira desloca WOOD');
// Amostras em vários instantes evitam concluir que um movimento periódico
// está parado quando duas observações coincidem na mesma posição.
// Posições iguais em dois instantes podem ocorrer em movimentos periódicos.
const samples=[];for(let i=0;i<7;i++){samples.push(await run('return {saw:s.saws[0].x,platform:s.hazards.movers[0].platform.y}'));await page.waitForTimeout(160);}const span=key=>Math.max(...samples.map(x=>x[key]))-Math.min(...samples.map(x=>x[key]));assert(span('saw')>1&&span('platform')>1,`serra e plataforma se movem: ${JSON.stringify(samples)}`);
// Prepara o jogador sob a prensa e aguarda a vida diminuir, comprovando dano.
await run('s.player.body.reset(3350,570);s.player.setVelocity(0)');await page.waitForTimeout(300);const hp=await run('return s.player.hp');await page.waitForFunction(hp=>window.testGame.scene.getScene('SawmillScene').player.hp<hp,hp,{timeout:8000});await page.screenshot({path:'.verification/etapa14-prensa.png'});
assert.deepEqual(errors,[]);console.log('PASS esteira, serra móvel, plataforma e prensa (posições preparadas)');
}catch(e){console.error('HAZARDS FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
