/* Teste de fumaça da serraria com navegador automatizado. Prepara cenas e
 * posições para isolar sistemas; não representa uma travessia completa. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Função assíncrona: await espera cada operação do navegador. Lança Chrome
// sem janela, cria uma página 1280×720 e registra erros JavaScript para o final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run executa código no contexto da página. Importa a instância exportada pelo
// módulo principal e fornece game à função criada a partir da string do teste.
const run=code=>page.evaluate(async code=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game',code)(game);},code);
// Abre a URL fornecida no ambiente e aguarda o menu antes de mudar a cena.
// try/finally garante o fechamento do navegador mesmo se uma asserção falhar.
try{await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.isActive('MenuScene');});
// Inicia a serraria em demonstração e aguarda o corpo do jogador. A captura
// registra a aparência inicial; a preparação não comprova o percurso anterior.
await run('game.scene.stop("MenuScene");game.scene.start("SawmillScene",{demo:true})');await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return !!game.scene.getScene('SawmillScene').player?.body;});await page.waitForTimeout(700);await page.screenshot({path:'.verification/etapa14-entrada.png'});
// Lê posição, quantidade de ondas, texturas e prensas. assert interrompe o
// teste quando os valores observados não correspondem ao cenário esperado.
let state=await run('const s=game.scene.getScene("SawmillScene");return {x:s.player.x,waves:s.level.waves.length,textures:["mill_lumber","mill_drone","mill_press","mill_crusher"].every(k=>s.textures.exists(k)),hazards:s.hazards.presses.length};');assert.equal(state.waves,8);assert(state.textures);assert.equal(state.hazards,4);
// Pressiona e solta a tecla de movimento e compara a nova posição com a inicial.
await page.keyboard.down('d');await page.waitForTimeout(650);await page.keyboard.up('d');assert((await run('return game.scene.getScene("SawmillScene").player.x'))>state.x+30);
// Instala um leitor de controle simulado na instância do jogo e verifica o
// deslocamento horizontal; ao final retorna o eixo a zero.
await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);window.pad14={axes:[1,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};game.woodPadReader=()=>window.pad14;});const padStart=await run('return game.scene.getScene("SawmillScene").player.x');await page.waitForTimeout(450);assert((await run('return game.scene.getScene("SawmillScene").player.x'))>padStart+15,'movimento com Gamepad simulado');await page.evaluate(()=>window.pad14.axes[0]=0);
// Cria os quatro tipos para verificar presença e textura, captura a tela e
// destrói as entidades de teste antes de preparar a arena.
await run('const s=game.scene.getScene("SawmillScene");s.testEnemies=["mill_lumber","mill_drone","mill_press","mill_crusher"].map((t,i)=>s.createEncounterEnemy(t,s.player.x+180+i*100,i===1?390:560))');await page.waitForTimeout(250);await page.screenshot({path:'.verification/etapa14-inimigos.png'});assert(await run('return game.scene.getScene("SawmillScene").testEnemies.every(e=>e.active&&e.texture.key===e.millType)'));await run('game.scene.getScene("SawmillScene").testEnemies.forEach(e=>e.destroy())');
// Prepara a posição e o diretor de encontros para acessar a arena isoladamente;
// essa alteração deliberada não valida a movimentação até o chefe.
await run('const s=game.scene.getScene("SawmillScene");s.director.index=8;s.director.wave=null;s.director.enemies=[];s.player.body.reset(16600,570);s.player.setVelocity(0)');await page.waitForTimeout(500);await page.screenshot({path:'.verification/etapa14-arena.png'});assert(await run('return !!game.scene.getScene("SawmillScene").boss'));
// Verifica pausa e retomada com Escape, consultando os estados das cenas.
await page.keyboard.press('Escape');await page.waitForTimeout(250);assert(await run('return game.scene.isActive("CampaignPauseScene")&&game.scene.isPaused("SawmillScene")'));await page.keyboard.press('Escape');await page.waitForTimeout(250);assert(await run('return game.scene.isActive("SawmillScene")'));
// Coloca o chefe em recuperação e aplica dano controlado para verificar a
// transição de fase e a conclusão; isso não testa a luta completa por entradas.
await run('const s=game.scene.getScene("SawmillScene");s.boss.phase="recover";s.boss.takeDamage(200)');assert(await run('const b=game.scene.getScene("SawmillScene").boss;return b.hp===b.maxHP/2&&b.phase==="windup"'),'segunda fase');await page.screenshot({path:'.verification/etapa14-chefe-fase2.png'});await run('const b=game.scene.getScene("SawmillScene").boss;b.phase="recover";b.takeDamage(999)');await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('SawmillScene').finished;});
// Exige ausência de erros de página antes de relatar sucesso. O bloco catch
// informa o erro e finally fecha o navegador mesmo quando o teste falha.
assert.deepEqual(errors,[]);console.log('PASS inicialização isolada, movimento, inimigos, arena, pausa e duas fases do chefe (preparação controlada)');
}catch(e){console.error('STAGE14 FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
