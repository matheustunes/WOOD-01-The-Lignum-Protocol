/* Testa barreira, feixe e plataforma instável do núcleo em posições
 * preparadas, acompanhando dano e habilitação do corpo físico no navegador. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Inicia o navegador e coleta erros JavaScript durante a execução.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run executa na página trechos do teste com acesso à instância Phaser e à cena.
const run=code=>page.evaluate(code=>new Function('game','s',code)(window.testGame,window.testGame.scene.getScene('CoreScene')),code);
// Abre a URL fornecida e inicia CoreScene em demonstração após o menu.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>{window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));await run('game.scene.stop("MenuScene");game.scene.start("CoreScene",{demo:true})');await page.waitForFunction(()=>!!window.testGame.scene.getScene('CoreScene').hazards);
// Posiciona WOOD junto ao perigo, armazena HP e espera uma redução de vida.
await run('s.director.index=8;s.player.body.reset(3200,570);s.player.setVelocity(0)');await page.waitForTimeout(150);let hp=await run('return s.player.hp');await page.waitForFunction(hp=>window.testGame.scene.getScene('CoreScene').player.hp<hp,hp,{timeout:8000});await page.screenshot({path:'.verification/etapa15-barreira.png'});
// Repete a comparação de HP em outra posição para observar o feixe.
await run('s.player.body.reset(5400,570);s.player.setVelocity(0)');await page.waitForTimeout(1100);hp=await run('return s.player.hp');await page.waitForFunction(hp=>window.testGame.scene.getScene('CoreScene').player.hp<hp,hp,{timeout:9000});
// Um Set registra os valores booleanos observados em 30 amostras. O teste
// exige true e false para confirmar que o corpo da plataforma alternou estado.
let states=new Set();for(let i=0;i<30;i++){states.add(await run('return s.hazards.platforms[0].platform.body.enable'));await page.waitForTimeout(220)}assert(states.has(true)&&states.has(false),'plataforma alterna energia');assert.deepEqual(errors,[]);console.log('PASS barreira, feixe e plataforma instável (posições preparadas)');
}catch(e){console.error('HAZARDS15 FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
