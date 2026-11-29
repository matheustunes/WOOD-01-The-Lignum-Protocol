/* Verifica transição preparada da floresta para a serraria, transferência de
 * melhorias e HP, salvamento, recarga e recuperação de checkpoint após derrota. */
const {menuClick}=require('./menu-helper.cjs');const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Inicia Chrome automatizado e reúne erros de página para a verificação final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run executa no navegador um trecho do teste com a instância do jogo importada.
const run=code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game',code)(game);},code);
// Aguarda a cena identificada estar ativa e possuir corpo, arma e narrativa.
const scene=key=>page.waitForFunction(key=>{const game=window.__woodTestGame,s=game?.scene.getScene(key);return game?.scene.isActive(key)&&!!s?.player?.body&&!!s.weapon&&!!s.narrative;},key);
// Acessa o menu, entra na campanha, pula a introdução e espera a floresta.
try{await page.goto(process.env.WOOD_TEST_URL);await menuClick(page,'JOGAR');await page.waitForFunction(()=>window.__woodTestGame.scene.isActive('IntroScene')&&!!window.__woodTestGame.scene.getScene('IntroScene').onKey);await page.keyboard.press('Escape');await scene('CampaignForestScene');
// Prepara HP, disparo duplo e sobrecarga e chama win. O save esperado deve
// apontar para a serraria e carregar os valores transferíveis do checkpoint.
console.log('forest ready',await run('const s=game.scene.getScene("CampaignForestScene");return {active:game.scene.isActive("CampaignForestScene"),weapon:!!s.weapon,player:!!s.player,narrative:!!s.narrative}'));await run('const s=game.scene.getScene("CampaignForestScene");s.weapon.double=true;s.player.powerUps.unlock("overcharge");s.player.hp=73;s.win()');await page.waitForTimeout(250);let save=await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')));assert.equal(save.currentId,'sawmill');assert.equal(save.checkpoint.hp,73);assert(save.checkpoint.upgrades.includes('overcharge')&&save.checkpoint.weapon.double);
// Seleciona a continuação e verifica na cena seguinte a recuperação dos valores.
await page.mouse.click(640,390);await scene('SawmillScene');assert(await run('const s=game.scene.getScene("SawmillScene");return s.player.hp===73&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
// Prepara um checkpoint antigo, salva pela interface de pausa e confirma que
// a coordenada migrada é gravada no armazenamento local.
await run('const s=game.scene.getScene("SawmillScene");s.director.index=3;s.saveCheckpoint({x:6800});');await page.keyboard.press('Escape');await page.waitForFunction(()=>{const g=window.__woodTestGame,s=g.scene.getScene('CampaignPauseScene');return g.scene.isActive('CampaignPauseScene')&&s.woodNavigation?.entries.some(e=>e.text.text==='SALVAR PROGRESSO'&&s.input._list.includes(e.hit));});await page.mouse.click(640,265);await page.waitForFunction(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')||'{}').checkpoint?.x===6850);save=await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')));assert.equal(save.currentId,'sawmill');assert.equal(save.checkpoint.x,6850);
// Recarrega a página e usa Continuar; verifica posição, ondas e melhorias.
await page.reload();await menuClick(page,'CONTINUAR');await scene('SawmillScene');assert(await run('const s=game.scene.getScene("SawmillScene");return s.player.x>6700&&s.director.index===3&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
// Provoca derrota em estado preparado, usa a opção de checkpoint e verifica
// que o jogador retorna vivo com progresso e melhorias preservados.
await run('game.scene.getScene("SawmillScene").player.takeDamage(999,0,true)');await page.waitForFunction(()=>{const s=window.__woodTestGame.scene.getScene('SawmillScene'),e=s.woodNavigation?.entries.find(e=>e.text.text==='CONTINUAR DO CHECKPOINT');return s.finished&&!!e&&s.input._list.includes(e.hit)});await page.mouse.click(640,335);await page.waitForFunction(()=>{const s=window.__woodTestGame.scene.getScene('SawmillScene');return !s.finished&&s.player?.hp>0&&s.player.x>6700});assert(await run('const s=game.scene.getScene("SawmillScene");return s.director.index===3&&s.weapon.double&&s.player.powerUps.has("overcharge")'));
assert.deepEqual(errors,[]);console.log('PASS transição, transferência e recuperação do checkpoint (preparação controlada)');
}catch(e){console.error('TRANSITION FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
