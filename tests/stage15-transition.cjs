/* Verifica compatibilidade de saves, transição preparada da serraria ao núcleo,
 * transferência de melhorias, salvamento e recuperação após derrota. */
const {menuClick}=require('./menu-helper.cjs');const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome automatizado e recolhe erros da página para a verificação final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run executa código de preparação no navegador; scene aguarda a fase indicada
// possuir corpo do jogador, arma e narrativa antes de o teste prosseguir.
const run=code=>page.evaluate(code=>new Function('game',code)(window.__woodTestGame),code);const scene=key=>page.waitForFunction(key=>{const g=window.__woodTestGame,s=g?.scene.getScene(key);return g?.scene.isActive(key)&&!!s?.player?.body&&!!s.weapon&&!!s.narrative},key);
// Prepara dois saves anteriores em awaiting-stage e exige que sejam aceitos.
// Em seguida grava um estado inicial da serraria e usa Continuar após recarregar.
try{await page.goto(process.env.WOOD_TEST_URL);assert(await page.evaluate(async()=>{const m=await import('/src/systems/CampaignSave.js');localStorage.setItem('wood01.campaign.v1',JSON.stringify({version:1,currentId:'forest',status:'awaiting-stage',completed:['forest'],checkpoint:null}));const a=m.loadCampaign();localStorage.setItem('wood01.campaign.v1',JSON.stringify({version:1,currentId:'sawmill',status:'awaiting-stage',completed:['forest','sawmill'],checkpoint:null}));const b=m.loadCampaign();m.saveCampaign(m.initialMillSnapshot(),'sawmill');return a?.currentId==='forest'&&b?.currentId==='sawmill'}),'compatibilidade dos saves anteriores');await page.reload();await menuClick(page,'CONTINUAR');await scene('SawmillScene');
// Prepara melhorias e HP, chama win e confere se o save resultante aponta ao
// núcleo com os mesmos valores transferíveis.
await run('const s=game.scene.getScene("SawmillScene");s.weapon.double=true;s.player.powerUps.unlock("overcharge");s.player.hp=72;s.win()');let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')));assert.equal(saved.currentId,'core');assert.equal(saved.checkpoint.hp,72);assert(saved.checkpoint.weapon.double&&saved.checkpoint.upgrades.includes('overcharge'));
// Entra no núcleo e verifica os dados no jogador e na arma da cena.
await page.mouse.click(640,390);await scene('CoreScene');assert(await run('const s=game.scene.getScene("CoreScene");return s.player.hp===72&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
// Prepara checkpoint, abre pausa e aciona salvar pela interface; a leitura do
// localStorage deve indicar núcleo e a coordenada solicitada.
await run('const s=game.scene.getScene("CoreScene");s.director.index=3;s.saveCheckpoint({x:7200})');await page.keyboard.press('Escape');await page.waitForFunction(()=>window.__woodTestGame.scene.isActive('CampaignPauseScene'));await page.mouse.click(640,265);await page.waitForTimeout(250);saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')));assert.equal(saved.currentId,'core');assert.equal(saved.checkpoint.x,7200);
// Recarrega e usa Continuar, conferindo posição, índice das ondas e melhorias.
await page.reload();await menuClick(page,'CONTINUAR');await scene('CoreScene');assert(await run('const s=game.scene.getScene("CoreScene");return s.player.x>7100&&s.director.index===3&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
// Provoca derrota, seleciona continuar do checkpoint e verifica retorno vivo
// com o progresso esperado. finally fecha o navegador em sucesso ou falha.
await run('game.scene.getScene("CoreScene").player.takeDamage(999,0,true)');await page.waitForFunction(()=>{const s=window.__woodTestGame.scene.getScene('CoreScene'),e=s.woodNavigation?.entries.find(e=>e.text.text==='CONTINUAR DO CHECKPOINT');return s.finished&&!!e&&s.input._list.includes(e.hit)});await page.mouse.click(640,335);await page.waitForFunction(()=>{const s=window.__woodTestGame.scene.getScene('CoreScene');return !s.finished&&s.player?.hp>0&&s.player.x>7100});assert(await run('const s=game.scene.getScene("CoreScene");return s.director.index===3&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
assert.deepEqual(errors,[]);console.log('PASS transição, transferência, save e recuperação após morte (preparação controlada)');
}catch(e){console.error('TRANSITION15 FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
