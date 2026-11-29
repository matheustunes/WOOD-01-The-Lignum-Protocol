/* Verifica a abertura da floresta, texturas de fundo e dimensões do corpo.
 * Opcionalmente captura uma situação de combate com entradas de teclado. */
const {menuClick}=require('./menu-helper.cjs');
const { chromium } = require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
// Função assíncrona: cria navegador e página, coleta erros e usa await para
// manter a ordem das ações e verificações.
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 // Requer a URL do servidor, aguarda MenuScene, seleciona JOGAR e pula a
 // introdução antes de esperar a cena da floresta e o corpo do jogador.
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);
  await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
  await page.waitForTimeout(300);await menuClick(page,'JOGAR');await page.waitForTimeout(400);await page.keyboard.press('Escape');await page.waitForFunction(async()=>{const g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game;return g.scene.isActive('CampaignForestScene')&&Boolean(g.scene.getScene('CampaignForestScene').player?.body);});await page.waitForTimeout(500);
  // evaluate lê texturas, corpo, gravidade, plataformas e cenas dentro da página.
  // Optional chaining evita acessar propriedades de um objeto ausente.
  const state=await page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const s=game.scene.getScene('CampaignForestScene');return {assets:['forest-poc-distant','forest-poc-mid'].map(k=>s.textures.exists(k)),body:{width:s.player?.body?.width,height:s.player?.body?.height},gravity:s.physics.world?.gravity.y,platforms:s.level?.platforms.length,player:s.player?.x,active:game.scene.isActive('CampaignForestScene'),menu:game.scene.isActive('MenuScene')};});
  // A variável de ambiente determina se os fundos devem existir; o tamanho do
  // corpo e a gravidade são verificados independentemente dessa opção.
  if(process.env.WOOD_VISUAL_EXPECT==='1')assert(state.assets.every(Boolean),JSON.stringify(state));
  assert.deepEqual(state.body,{width:36,height:76});assert.equal(state.gravity,1100);
  // Cria o diretório de capturas se necessário e salva a imagem antes/depois.
  fs.mkdirSync('.verification',{recursive:true});await page.screenshot({path:`.verification/etapa12-${process.env.WOOD_VISUAL_EXPECT==='1'?'depois':'antes'}.png`});
  // No modo com arte esperada, movimenta e dispara por teclado para capturar
  // combate depois que o diretor criar inimigos.
  if(process.env.WOOD_VISUAL_EXPECT==='1'){
   await page.keyboard.down('d');await page.waitForTimeout(1350);await page.keyboard.up('d');
   await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('CampaignForestScene').director.enemies.length>0;});
   await page.keyboard.down('d');await page.keyboard.down('l');await page.waitForTimeout(550);await page.screenshot({path:'.verification/etapa12-combate.png'});await page.keyboard.up('l');await page.keyboard.up('d');
  }
  // Exige ausência de erros capturados. finally fecha o navegador mesmo em falha;
  // o catch externo registra o erro e define código de saída diferente de zero.
  assert.deepEqual(errors,[]);console.log('PASS visual assets and unchanged player body:',state);
 } finally {if(errors.length)console.error('browser errors',errors);await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
