/* Testa entrada de Gamepad simulada no menu, introdução, movimento, salto,
 * disparo, pausa, tutorial e alternância para teclado.  * O roteiro usa uma sequência de menu da etapa em que foi escrito; mudanças
 * posteriores nessa navegação podem impedir que ele alcance os casos testados.
 */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Abre Chrome e guarda exceções de página. run consulta o jogo no navegador.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
const run=fn=>page.evaluate(async fn=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game',fn)(game);},fn);
// Simula pressionar e soltar um botão por índice, aguardando o jogo atualizar.
const button=async index=>{await page.evaluate(i=>window.fakePad.buttons[i].pressed=true,index);await page.waitForTimeout(350);await page.evaluate(i=>window.fakePad.buttons[i].pressed=false,index);await page.waitForTimeout(250);};
// Aguarda o menu e instala fakePad como leitor de controle do jogo.
try{await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.isActive('MenuScene')&&game.scene.getScene('MenuScene').menuEntries?.length;});
await page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);window.fakePad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};game.woodPadReader=()=>window.fakePad;});
// A confirma entrada e B pula a introdução para começar a campanha.
await button(0);await page.waitForTimeout(600);assert(await run('return game.scene.isActive("IntroScene")'));await button(1);await page.waitForTimeout(900);assert(await run('return game.scene.isActive("CampaignForestScene")'));
// Um eixo em 0,2 deve ficar na zona morta; em 0,9 deve produzir deslocamento.
let x=await run('return game.scene.getScene("CampaignForestScene").player.x');await page.evaluate(()=>window.fakePad.axes[0]=.2);await page.waitForTimeout(200);assert(Math.abs((await run('return game.scene.getScene("CampaignForestScene").player.x'))-x)<2,'zona morta');
await page.evaluate(()=>window.fakePad.axes[0]=.9);await page.waitForTimeout(350);assert((await run('return game.scene.getScene("CampaignForestScene").player.x'))>x+15,'movimento');await page.evaluate(()=>window.fakePad.axes[0]=0);
// Verifica salto com A, disparo com X e depois pausa e retomada com Start/B.
await button(0);assert(await run('return game.scene.getScene("CampaignForestScene").player.jumps>0'),'salto');await page.evaluate(()=>window.fakePad.buttons[2].pressed=true);await page.waitForTimeout(200);assert(await run('return game.scene.getScene("CampaignForestScene").plasma.friendly.countActive(true)>0'),'disparo');await page.evaluate(()=>window.fakePad.buttons[2].pressed=false);
await button(9);assert(await run('return game.scene.isPaused("CampaignForestScene")&&game.scene.isActive("CampaignPauseScene")'),'pausa');await button(1);assert(await run('return game.scene.isActive("CampaignForestScene")'),'retomada');
// Confere progresso da dica e dispositivo; ao reapresentá-la, procura os
// símbolos de analógico e depois verifica mudança para teclado ao pressionar D.
const tip=await run('const s=game.scene.getScene("CampaignForestScene");return {progress:s.interfaceTips.export(),device:s.player.inputActions.device}');assert(tip.progress.seen.includes('move'));assert.equal(tip.device,'xbox');
await run('const tips=game.scene.getScene("CampaignForestScene").interfaceTips;tips.seen.delete("move");tips.active=null');await page.waitForTimeout(250);assert((await run('return game.scene.getScene("CampaignForestScene").interfaceTips.keys.text')).includes('ANALÓGICO'),'símbolos Xbox');
await page.keyboard.press('d');await page.waitForTimeout(120);assert.equal(await run('return game.scene.getScene("CampaignForestScene").player.inputActions.device'),'keyboard','alternância teclado');
assert.deepEqual(errors,[]);console.log('PASS Gamepad simulado: menu, introdução, zona morta, movimento, salto, tiro, pausa e alternância');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
