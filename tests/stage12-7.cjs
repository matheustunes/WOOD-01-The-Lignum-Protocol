/* Verifica visibilidade contextual da mira e persistência de tutorial,
 * melhorias e checkpoint após salvar e recarregar a campanha. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const {menuClick}=require('./menu-helper.cjs');
const assert=require('node:assert/strict');
// Cria Chrome, coleta exceções e define run para inspecionar a cena na página.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const run=code=>page.evaluate(async code=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',code)(game,game.scene.getScene('CampaignForestScene'));},code);
// Acessa o menu e inicia uma nova campanha, pulando a introdução com Escape.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>testGame.scene.isActive('MenuScene'));
await menuClick(page,'JOGAR');await menuClick(page,'NOVA CAMPANHA');await page.waitForFunction(()=>testGame.scene.isActive('IntroScene'));await page.keyboard.press('Escape');await page.waitForFunction(()=>testGame.scene.isActive('CampaignForestScene')&&!!testGame.scene.getScene('CampaignForestScene').player);
// Em repouso, o desenho da mira não deve possuir comandos ativos.
assert(await run('return game.scene.isActive("CampaignForestScene")'));assert.equal(await run('return s.gun.commandBuffer.length'),0,'indicador não deve aparecer em repouso');
// Segura I e exige desenho da mira; ao soltar, exige novamente o desenho vazio.
await page.keyboard.down('i');await page.waitForTimeout(150);assert((await run('return s.gun.commandBuffer.length'))>0,'indicador deve aparecer durante a mira');await page.keyboard.up('i');await page.waitForTimeout(150);assert.equal(await run('return s.gun.commandBuffer.length'),0);
// Prepara progresso do tutorial, onda, arma e baú; salva pelo menu de pausa.
await run('s.interfaceTips.seen.add("move");s.interfaceTips.completed.add("move");s.director.index=3;s.weapon.double=true;s.chests[0].opened=true;s.saveCheckpoint({x:7900})');await page.keyboard.press('Escape');await page.waitForTimeout(300);await page.mouse.click(640,265);await page.waitForTimeout(250);
// Preserva o texto exato do save, recarrega a página e verifica que não mudou.
const saved=await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1'));assert(saved);await page.reload();await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>testGame.scene.isActive('MenuScene'));
assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1')),saved);await menuClick(page,'JOGAR');await menuClick(page,'CONTINUAR');await page.waitForFunction(()=>testGame.scene.isActive('CampaignForestScene')&&!!testGame.scene.getScene('CampaignForestScene').player);
// Depois de Continuar, verifica posição, onda, melhoria, baú e tutorial; também
// confere que o snapshot inicial ainda é aceito pelo validador de saves.
assert(await run('return game.scene.isActive("CampaignForestScene")&&s.player.x>7800&&s.director.index===3&&s.weapon.double&&s.chests[0].opened&&s.interfaceTips.seen.has("move")&&s.interfaceTips.completed.has("move")'));assert(await page.evaluate(async()=>{const m=await import('/src/systems/CampaignSave.js');return m.validSnapshot(m.initialSnapshot());}));assert.deepEqual(errors,[]);console.log('PASS indicador de mira, tutorial persistido e compatibilidade de save anterior');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
