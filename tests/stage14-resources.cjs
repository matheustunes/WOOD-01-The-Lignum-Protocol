/* Verifica a estabilidade de recursos da fase Serraria Mecânica em quatro entradas
 * preparadas no navegador. Compara texturas e corpos físicos entre os ciclos. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome sem interface com Playwright. Os caminhos podem ser fornecidos
// por variáveis de ambiente; pageerror registra exceções de JavaScript.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Acessa o servidor já iniciado e importa a instância Phaser pelo módulo da
// página. waitForFunction aguarda o menu antes de preparar a primeira entrada.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>{window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));
// A cada repetição, para o menu, inicia a fase de demonstração e aguarda uma
// nova instância dos perigos. A primeira medição vira referência; deepEqual
// exige que as seguintes tenham a mesma contagem antes de retornar ao menu.
let baseline;for(let i=0;i<4;i++){await page.evaluate(()=>{const g=window.testGame;window.previousHazards=g.scene.getScene('SawmillScene').hazards;g.scene.stop('MenuScene');g.scene.start('SawmillScene',{demo:true})});await page.waitForFunction(()=>{const s=window.testGame.scene.getScene('SawmillScene');return window.testGame.scene.isActive('SawmillScene')&&!!s.hazards&&s.hazards!==window.previousHazards});const stats=await page.evaluate(()=>{const g=window.testGame,s=g.scene.getScene('SawmillScene');return {textures:g.textures.getTextureKeys().length,static:s.physics.world.staticBodies.size,dynamic:s.physics.world.bodies.size}});if(!baseline)baseline=stats;else assert.deepEqual(stats,baseline);await page.evaluate(()=>{const g=window.testGame;g.scene.stop('SawmillScene');g.scene.start('MenuScene')});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));}
// Além das contagens, exige que não tenham ocorrido erros de página. finally
// fecha o navegador mesmo quando uma asserção ou espera lança exceção.
assert.deepEqual(errors,[]);console.log('PASS recursos da serraria em quatro entradas',baseline);
}catch(e){console.error('RESOURCE FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
