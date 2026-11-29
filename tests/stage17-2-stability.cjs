/* Mede a estabilidade das texturas compartilhadas da floresta original após
 * quatro ciclos preparados de entrada e retorno ao menu. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Cria o navegador automatizado e recolhe erros JavaScript na lista errors.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));try{
// Abre a URL fornecida, expõe a instância Phaser e aguarda o menu ficar ativo.
await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// Para as cenas ativas e inicia GameScene. Depois de aguardar o corpo do
// jogador, coleta e ordena as chaves, excluindo identificadores temporários com
// formato UUID. A primeira lista é referência para as demais comparações.
let baseline;for(let i=0;i<4;i++){await page.evaluate(()=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start('GameScene',{fromIntro:true});});await page.waitForFunction(()=>g.scene.isActive('GameScene')&&g.scene.getScene('GameScene').player?.body);await page.waitForTimeout(300);const keys=await page.evaluate(()=>g.textures.getTextureKeys().filter(k=>!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(k)).sort());if(!baseline)baseline=keys;else assert.deepEqual(keys,baseline);console.log('cycle',i+1,'shared textures',keys.length);await page.evaluate(()=>{g.scene.stop('GameScene');g.scene.start('MenuScene');});await page.waitForFunction(()=>g.scene.isActive('MenuScene'));}assert.deepEqual(errors,[]);console.log('PASS recursos compartilhados em quatro reinicios preparados');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
