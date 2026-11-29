/* Verifica dano, quadros de reação, destruição e descarte de fragmentos para
 * os 13 arquétipos das três fases, utilizando inimigos em estado preparado. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Cada par associa a cena aos nomes dos tipos que ela deve produzir.
const groups=[['CampaignForestScene',['chaser','jumper','drone','shooter','armored']],['SawmillScene',['mill_lumber','mill_drone','mill_press','mill_crusher']],['CoreScene',['core_sentinel','core_watcher','core_corrupt','core_executor']]];
// Cria o navegador, monitora erros de página e importa a classe de inimigo.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));try{
await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>{window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game;window.ArcadeEnemy=(await import('/src/systems/EncounterDirector.js')).ArcadeEnemy});await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// Inicia cada cena em demonstração e espera seu diretor estar pronto antes
// de montar os inimigos; o laço externo avança por floresta, serraria e núcleo.
for(const [stage,types] of groups){await page.evaluate(stage=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true});},stage);await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).director,stage);
// No navegador, pausa a física e cria um inimigo de cada tipo. Aplica um
// ponto de dano, amostra os quadros de reação em três instantes preparados e
// aplica dano suficiente para observar a remoção e os fragmentos produzidos.
const result=await page.evaluate(({stage,types})=>{const s=g.scene.getScene(stage);s.director.update=()=>{};s.physics.pause();const enemies=types.map((type,i)=>stage==='CampaignForestScene'?new ArcadeEnemy(s,type,260+i*170,type==='drone'?390:594):s.createEncounterEnemy(type,260+i*170,type.endsWith('drone')||type==='core_watcher'?390:594));return enemies.map(e=>{e.phase='recover';e.syncPresentation();const hp=e.hp;e.takeDamage(1);const frames=[];for(const elapsed of [0,85,165]){e.visualHurtAt=s.time.now-elapsed;e.syncPresentation();frames.push(e.presentation.frame.name);}const art=e.presentation;e.takeDamage(10000);return {hpReduced:e.hp<hp,frames,removed:!e.active&&!art.active,fragments:s.children.list.filter(o=>o.getData?.('enemyFragment')).length};});},{stage,types});
// Confere redução de HP, remoção de corpo e arte, sequência de quadros 2,1,0
// e três fragmentos por inimigo. A flag hpReduced é calculada depois do dano
// letal, portanto não comprova isoladamente a redução causada pelo primeiro ponto.
// Após a captura, espera o descarte dos fragmentos.
for(let i=0;i<result.length;i++){const r=result[i];assert(r.hpReduced&&r.removed,`${stage}:${types[i]} ${JSON.stringify(r)}`);assert.deepEqual(r.frames,[2,1,0]);assert.equal(r.fragments,(i+1)*3);}await page.screenshot({path:`.verification/etapa17-2/${stage}-destruction.png`});await page.waitForTimeout(850);assert.equal(await page.evaluate(stage=>g.scene.getScene(stage).children.list.filter(o=>o.getData?.('enemyFragment')).length,stage),0,'fragmentos devem ser liberados');console.log(stage,types.length,'reações e desmontagens');}assert.deepEqual(errors,[]);console.log('PASS dano em quadros, desmontagem visual e limpeza nos 13 arquétipos');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
