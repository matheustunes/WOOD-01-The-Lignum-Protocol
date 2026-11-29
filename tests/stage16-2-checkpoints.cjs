/* Prepara checkpoints antigos da serraria e do núcleo para verificar se a
 * restauração reposiciona o jogador fora de coberturas ao nível do chão. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Inicia o navegador e armazena erros de página para verificação posterior.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Importa a instância do jogo na página e aguarda o menu antes dos cenários.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// A desestruturação extrai o nome da cena e o conjunto de coordenadas antigas.
// Cada cena é iniciada em demonstração para isolar restauração e colisões.
for(const [stage,points] of [['SawmillScene',[6800,15500]],['CoreScene',[2550]]]){
await page.evaluate(stage=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true});},stage);await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).checkpoint===false&&!!g.scene.getScene(stage).player,stage);
// Para cada coordenada, grava e restaura o checkpoint preparado. Compara os
// limites esquerdo e direito do corpo com os da cobertura e exige que o corpo
// esteja inteiramente de um lado; também confirma a posição armazenada.
for(const x of points){const result=await page.evaluate(({stage,x})=>{const s=g.scene.getScene(stage);s.saveCheckpoint({x});const snapshot=s.checkpoint;s.restoreCheckpoint(snapshot);const cover=s.level.covers.find(c=>x+18>c.x&&x-18<c.x+c.w);return {old:x,newX:s.player.x,bodyLeft:s.player.body.left,bodyRight:s.player.body.right,coverLeft:cover.x,coverRight:cover.x+cover.w,stored:s.checkpoint.x};},{stage,x});assert(result.bodyRight<=result.coverLeft||result.bodyLeft>=result.coverRight,JSON.stringify(result));assert.equal(result.newX,result.stored);console.log(stage,JSON.stringify(result));}}
assert.deepEqual(errors,[]);console.log('PASS checkpoint antigo reposicionado fora da cobertura em estados preparados');}catch(e){console.error(e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
