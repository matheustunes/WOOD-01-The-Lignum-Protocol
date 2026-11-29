/* Capturas controladas do jogador, inimigos e minichefe. O teste prepara
 * entidades e cenas, por isso não representa uma travessia contínua. */
const {menuClick}=require('./menu-helper.cjs');
// Apresentação controlada: cena e entrada reais, com inimigos e chefe posicionados para inspeção visual.
const{chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Inicia navegador sem janela, prepara página no tamanho lógico e registra erros.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
// wait aguarda milissegundos; run executa a expressão recebida na página com
// referências ao jogo e à floresta da campanha.
const wait=ms=>page.waitForTimeout(ms),run=fn=>page.evaluate(async fn=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',fn)(game,game.scene.getScene('CampaignForestScene'));},fn);
// Abre o menu, entra em JOGAR e pula a introdução antes das capturas.
try{await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(500);await menuClick(page,'JOGAR');await wait(400);await page.keyboard.press('Escape');await wait(900);
// Verifica corpo e texturas antes de capturar repouso, corrida, corte e disparo.
assert(await run('return s.player.body.width===36&&s.player.body.height===76&&s.textures.exists("forest-machines-v1")&&s.textures.exists("forest-boss-housing-v1")'));await page.screenshot({path:'.verification/etapa125-idle.png'});
await page.keyboard.down('d');await wait(280);await page.screenshot({path:'.verification/etapa125-run.png'});await page.keyboard.up('d');await page.keyboard.press('j');await wait(100);await page.screenshot({path:'.verification/etapa125-corte.png'});await page.keyboard.down('l');await wait(180);await page.screenshot({path:'.verification/etapa125-plasma.png'});await page.keyboard.up('l');
// Prepara cinco arquétipos ao redor do jogador, verifica apresentação e corpos
// e registra a captura; essa criação controlada não valida o encontro normal.
const enemies=await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const{ArcadeEnemy}=await import('/src/systems/EncounterDirector.js');const s=game.scene.getScene('CampaignForestScene');s.director.enemies.forEach(e=>e.destroy());s.director.enemies=[];const kinds=['chaser','jumper','drone','shooter','armored'];for(let i=0;i<kinds.length;i++){const e=new ArcadeEnemy(s,kinds[i],s.player.x-200+i*100,kinds[i]==='drone'?480:594);s.director.enemies.push(e);e.syncPresentation();}return s.director.enemies.map(e=>({kind:e.kind,visual:Boolean(e.presentation),body:[e.body.width,e.body.height]}));});assert(enemies.every(e=>e.visual&&e.body[0]>0&&e.body[1]>0));await page.screenshot({path:'.verification/etapa125-inimigos.png'});
// Remove os inimigos preparados e cria um minichefe para examinar sua textura.
await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const{default:Boss}=await import('/src/entities/ArcadeMiniboss.js');const s=game.scene.getScene('CampaignForestScene');for(const e of s.director.enemies)e.destroy();s.director.enemies=[];s.boss=new Boss(s,s.player.x+400,545);});assert(await run('return s.boss.housing.texture.key==="forest-boss-housing-v1"'));await page.screenshot({path:'.verification/etapa125-minichefe.png'});
// Reinicia em pontos de demonstração para capturar meio e final da fase.
await run('s.scene.restart({demo:true,point:"middle"})');await wait(900);await page.screenshot({path:'.verification/etapa125-meio.png'});await run('s.scene.restart({demo:true,point:"boss"})');await wait(900);await page.screenshot({path:'.verification/etapa125-final.png'});assert.deepEqual(errors,[]);console.log('PASS controlled visual showcase; enemy bodies:',enemies);
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
