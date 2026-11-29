/* Inspeciona a apresentação dos 13 arquétipos em cenas preparadas: quadros de
 * movimento, preparação de ataque, golpe, dano e limpeza de objetos visuais. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
// Cada par contém a chave da cena e os tipos a serem criados nessa cena.
const groups=[['CampaignForestScene',['chaser','jumper','drone','shooter','armored']],['SawmillScene',['mill_lumber','mill_drone','mill_press','mill_crusher']],['CoreScene',['core_sentinel','core_watcher','core_corrupt','core_executor']]];
// Abre Chrome, recolhe erros e prepara o diretório de capturas.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('.verification/etapa17-2',{recursive:true});
// Importa jogo, classe de inimigo e configuração de animação no navegador.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>{window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game;window.ArcadeEnemy=(await import('/src/systems/EncounterDirector.js')).ArcadeEnemy;window.specs=(await import('/src/config/enemyMotion.js')).ENEMY_MOTION;});await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// Percorre as três fases; encerra cenas ativas e inicia cada demonstração.
for(const [stage,types] of groups){await page.evaluate(stage=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true});},stage);await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).director,stage);
// Pausa a física e prepara um inimigo por tipo em perseguição. postupdate
// sincroniza apresentação; as medidas retornadas permitem conferir textura e corpo.
const setup=await page.evaluate(({stage,types})=>{const s=g.scene.getScene(stage);s.director.update=()=>{};s.physics.pause();window.enemySet=types.map((type,i)=>{const e=stage==='CampaignForestScene'?new ArcadeEnemy(s,type,260+i*170,type==='drone'?390:594):s.createEncounterEnemy(type,260+i*170,type.endsWith('drone')||type==='core_watcher'?390:594);e.phase='chase';e.until=s.time.now+5000;e.body.blocked.down=true;e.setVelocityX(70);e.syncPresentation();return e;});window.syncSet=()=>window.enemySet.forEach(e=>e.active&&e.syncPresentation());s.events.on('postupdate',window.syncSet);return window.enemySet.map(e=>({key:e.presentation?.texture.key,hp:e.hp,width:e.body.width,height:e.body.height}));},{stage,types});
// Na floresta, a chave de configuração recebe prefixo forest_; nas demais
// fases o próprio tipo é a chave. Compara a textura de cada inimigo criado.
const expected=types.map(type=>stage==='CampaignForestScene'?`forest_${type}`:type);for(let i=0;i<types.length;i++)assert.equal(setup[i].key,await page.evaluate(type=>window.specs[type]?.key,expected[i]),`${stage}:${types[i]}`);
// Amostra quadros por 1100 ms com requestAnimationFrame e Set; exige pelo menos
// dois quadros distintos para cada arquétipo antes de capturar a tela.
// A função step aninhada percorre o conjunto de inimigos em cada quadro e
// adiciona o nome do quadro ao Set correspondente. Quando 1100 ms transcorrem,
// resolve devolve uma lista de quadros distintos para cada inimigo.
const seen=await page.evaluate(()=>new Promise(resolve=>{const sets=window.enemySet.map(()=>new Set()),start=performance.now();function step(){window.enemySet.forEach((e,i)=>sets[i].add(e.presentation.frame.name));if(performance.now()-start<1100)requestAnimationFrame(step);else resolve(sets.map(s=>[...s]));}requestAnimationFrame(step);}));seen.forEach((frames,i)=>assert(frames.length>=2,`${stage}:${types[i]} frames ${frames}`));await page.screenshot({path:`.verification/etapa17-2/${stage}-enemies.png`});
// Prepara fases de preparação e golpe, testa dano e destruição e remove o
// listener instalado. As asserções conferem quadros esperados e limpeza da arte.
const checks=await page.evaluate(stage=>{const s=g.scene.getScene(stage),out=window.enemySet.map(e=>{e.phase='windup';e.until=s.time.now+500;e.syncPresentation();const windup=e.presentation.frame.name;e.phase='strike';e.until=s.time.now+300;e.syncPresentation();const strike=e.presentation.frame.name;const hp=e.hp,art=e.presentation;e.takeDamage(1);const hurt=e.hp<hp;e.takeDamage(10000);return {windup,strike,hurt,enemy:e.active,art:art.active};});s.events.off('postupdate',window.syncSet);return out;},stage);for(const c of checks){assert.equal(c.windup,1);assert.equal(c.strike,3);assert(c.hurt&&!c.enemy&&!c.art,JSON.stringify(c));}console.log(stage,JSON.stringify({types,frames:seen,setup}));}
assert.deepEqual(errors,[]);console.log('PASS treze arquétipos: quadros, preparação, ataque, dano e limpeza em estado controlado');}catch(e){console.error('ENEMY ANIMATION FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
