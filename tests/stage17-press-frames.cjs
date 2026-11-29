/* Captura uma sequência temporal da prensa na serraria preparada, após
 * confirmar que texturas essenciais da fase estão carregadas. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const fs=require('node:fs'),assert=require('node:assert/strict');
// Abre Chrome automatizado, registra erros e cria a pasta das capturas.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('.verification/etapa17',{recursive:true});
// Carrega o jogo, aguarda o menu e inicia a serraria em demonstração.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));await page.evaluate(()=>{g.scene.stop('MenuScene');g.scene.start('SawmillScene',{demo:true});});await page.waitForFunction(()=>g.scene.isActive('SawmillScene')&&!!g.scene.getScene('SawmillScene').hazards);
// Confere fundo e plataforma, posiciona jogador e câmera e suspende o diretor
// para manter o perigo visível sem que os encontros interfiram na captura.
assert(await page.evaluate(()=>g.textures.exists('sawmill-background-v1')&&g.textures.exists('forest-platform-v1')),'texturas da fase não carregadas');await page.evaluate(()=>{const s=g.scene.getScene('SawmillScene');s.player.body.reset(3250,570);s.player.setVelocity(0);s.director.update=()=>{};s.cameras.main.stopFollow();s.cameras.main.centerOn(3350,360);s.narrative.seen.add('mill-wake');s.narrative.panel.setVisible(false);});
// Produz 20 imagens separadas por 125 ms; padStart mantém a ordem numérica
// dos nomes. Ao final, exige que não tenham ocorrido erros JavaScript.
for(let i=0;i<20;i++){await page.waitForTimeout(125);await page.screenshot({path:`.verification/etapa17/prensa-${String(i).padStart(2,'0')}.png`});}assert.deepEqual(errors,[]);console.log('PASS quadros reais da prensa capturados com texturas carregadas');
}catch(e){console.error('PRESS CAPTURE FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
