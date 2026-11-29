/* Teste de fumaça do Núcleo da IA e conclusão da campanha. Prepara cenas,
 * inimigos e posição do jogador para isolar sistemas; não é uma travessia completa. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome automatizado e registra erros da página. A função async usa await
// para aguardar as ações e verificações na ordem necessária.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Executa uma string no contexto da página, recebendo a instância do jogo e a
// cena CoreScene. O retorno de page.evaluate volta ao processo do teste.
const run=code=>page.evaluate(code=>new Function('game','s',code)(window.testGame,window.testGame.scene.getScene('CoreScene')),code);
// Abre a URL configurada, obtém o jogo exportado e inicia CoreScene após o menu.
// Aguarda sistemas da fase e captura a entrada para inspeção visual.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>{window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));await run('game.scene.stop("MenuScene");game.scene.start("CoreScene",{demo:false})');await page.waitForFunction(()=>{const s=window.testGame.scene.getScene('CoreScene');return window.testGame.scene.isActive('CoreScene')&&!!s.hazards&&!!s.narrative});await page.waitForTimeout(700);await page.screenshot({path:'.verification/etapa15-entrada.png'});
// Confere as oito ondas e verifica deslocamento por teclado e por controle
// simulado. As posições iniciais e os intervalos são comparados com assert.
assert.equal(await run('return s.level.waves.length'),8);const x=await run('return s.player.x');await page.keyboard.down('d');await page.waitForTimeout(450);await page.keyboard.up('d');assert((await run('return s.player.x'))>x+20);await page.evaluate(()=>{window.pad15={axes:[1,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};window.testGame.woodPadReader=()=>window.pad15});const padX=await run('return s.player.x');await page.waitForTimeout(250);assert((await run('return s.player.x'))>padX+15,'movimento com Gamepad simulado');await page.evaluate(()=>window.pad15.axes[0]=0);
// Cria os quatro tipos de inimigo do núcleo, captura e verifica suas texturas;
// depois os destrói para não interferirem na preparação isolada do chefe.
await run('s.testEnemies=["core_sentinel","core_watcher","core_corrupt","core_executor"].map((t,i)=>s.createEncounterEnemy(t,s.player.x+180+i*100,i===1?390:560))');await page.waitForTimeout(250);await page.screenshot({path:'.verification/etapa15-inimigos.png'});assert(await run('return s.testEnemies.every(e=>e.active&&e.presentation.texture.key==="core-enemies-v1")'));await run('s.testEnemies.forEach(e=>e.destroy())');
// Prepara o diretor e reposiciona o jogador na arena. Essa preparação evita
// a travessia e serve somente para verificar o surgimento do chefe.
await run('s.director.index=8;s.director.wave=null;s.director.enemies=[];s.player.body.reset(17500,570);s.player.setVelocity(0)');await page.waitForFunction(()=>!!window.testGame.scene.getScene('CoreScene').boss);await page.waitForTimeout(300);await page.screenshot({path:'.verification/etapa15-nexus-fase1.png'});
// Aplica dano em recuperação para confirmar a passagem à segunda fase.
await run('s.boss.phase="recover";s.boss.takeDamage(200)');assert.equal(await run('return s.boss.stage'),2);await page.screenshot({path:'.verification/etapa15-nexus-fase2.png'});
// Repete a preparação para verificar a terceira fase do chefe.
await run('s.boss.phase="recover";s.boss.takeDamage(200)');assert.equal(await run('return s.boss.stage'),3);await page.waitForTimeout(200);await page.screenshot({path:'.verification/etapa15-nexus-fase3.png'});
// Conclui o confronto por dano controlado, abre o encerramento e verifica no
// localStorage o registro de vitória e a ordem das fases concluídas.
await run('s.boss.phase="recover";s.boss.takeDamage(999)');await page.waitForFunction(()=>window.testGame.scene.getScene('CoreScene').finished);await page.mouse.click(640,420);await page.waitForFunction(()=>window.testGame.scene.isActive('EndingScene'));await page.waitForTimeout(500);await page.screenshot({path:'.verification/etapa15-encerramento.png'});const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')));assert.equal(saved.status,'victory');assert.deepEqual(saved.completed,['forest','sawmill','core']);
// Avança o encerramento, retorna ao menu, recarrega e confere persistência.
// Depois verifica a confirmação de nova campanha e a remoção do save anterior.
for(let i=0;i<4;i++){await page.keyboard.press('Enter');await page.waitForTimeout(200)}await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene')&&!!window.testGame.scene.getScene('MenuScene').menuEntries?.length);await page.reload();await page.evaluate(async()=>{window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene')&&!!window.testGame.scene.getScene('MenuScene').menuEntries?.length);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')).status),'victory');await page.keyboard.press('Enter');await page.waitForFunction(()=>window.testGame.scene.getScene('MenuScene').menuEntries?.some(e=>e.label.text==='CONFIRMAR'));assert(await page.evaluate(()=>Boolean(localStorage.getItem('wood01.campaign.v1'))));await page.keyboard.press('Enter');await page.waitForFunction(()=>window.testGame.scene.isActive('IntroScene'));assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1')),null);assert.deepEqual(errors,[]);console.log('PASS cena, três fases, conclusão persistente, créditos, retorno e confirmação de nova campanha (preparação controlada)');
// catch informa falhas e finally fecha o navegador. A rejeição externa define
// código de saída diferente de zero para que a automação reconheça o erro.
}catch(e){console.error('STAGE15 FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
