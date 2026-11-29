/* Inspeciona quadros e transições dos três chefes em cenas preparadas. As
 * capturas registram apresentação, mas não substituem uma luta completa. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict'),fs=require('node:fs');
// Inicia o navegador, recolhe erros e cria o diretório de capturas de teste.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));fs.mkdirSync('.verification/etapa17-2',{recursive:true});
// sample recebe a chave da cena e retorna uma promessa. requestAnimationFrame
// recolhe nomes de quadros por 650 ms; Set mantém apenas valores distintos.
// Em cada chamada de step, escolhe art no núcleo ou housing nas outras fases.
// Ao fim do intervalo, resolve converte o Set em array para a asserção externa.
const sample=key=>page.evaluate(key=>new Promise(resolve=>{const seen=new Set(),start=performance.now();function step(){const s=g.scene.getScene(key),boss=s.boss,art=key==='CoreScene'?boss.art:boss.housing;seen.add(art.frame.name);if(performance.now()-start<650)requestAnimationFrame(step);else resolve([...seen]);}requestAnimationFrame(step);}),key);
// Abre a página, importa a instância do jogo e aguarda o menu ficar ativo.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// Percorre cena e posição de cada chefe. O teste prepara as ondas concluídas e
// reposiciona o jogador antes de aguardar a criação do chefe correspondente.
for(const [stage,x] of [['CampaignForestScene',20950],['SawmillScene',16600],['CoreScene',17500]]){await page.evaluate(({stage,x})=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true});window.bossX=x;},{stage,x});await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).director,stage);await page.evaluate(stage=>{const s=g.scene.getScene(stage);s.director.index=s.level.waves.length;s.director.wave=null;s.director.pending=0;s.director.enemies=[];s.player.body.reset(window.bossX,570);s.player.setVelocity(0);},stage);await page.waitForFunction(stage=>!!g.scene.getScene(stage).boss,stage);
// Centraliza a câmera, confere a chave da spritesheet e exige ao menos dois
// quadros diferentes antes de salvar capturas em instantes sucessivos.
const first=await page.evaluate(stage=>{const s=g.scene.getScene(stage),b=s.boss;s.cameras.main.stopFollow();s.cameras.main.centerOn(b.x-150,360);return {key:(stage==='CoreScene'?b.art:b.housing).texture.key,hp:b.hp,phase:b.phase};},stage);assert.equal(first.key,stage==='CoreScene'?'nexus-defense-anim-v1':stage==='SawmillScene'?'mill-02-anim-v1':'forest-saw-anim-v1');const frames=await sample(stage);assert(frames.length>=2,`${stage} sem quadros distintos: ${frames}`);await page.screenshot({path:`.verification/etapa17-2/${stage}-boss.png`});for(let i=0;i<3;i++){await page.waitForTimeout(150);await page.screenshot({path:`.verification/etapa17-2/${stage}-boss-frame-${i}.png`});}
// No núcleo, aplica dano em recuperação para atravessar as fases 2 e 3 e
// confere a textura e os quadros. Nas outras cenas, verifica a vida resultante.
if(stage==='CoreScene'){for(const expected of [2,3]){await page.evaluate(()=>{const b=g.scene.getScene('CoreScene').boss;b.phase='recover';b.takeDamage(200);});assert.equal(await page.evaluate(()=>g.scene.getScene('CoreScene').boss.stage),expected);const state=await page.evaluate(()=>g.scene.getScene('CoreScene').boss.art.texture.key);assert.equal(state,expected===2?'nexus-manifest-anim-v1':'nexus-collapse-anim-v1');const f=await sample('CoreScene');assert(f.length>=2,`manifestacao sem quadros: ${f}`);await page.screenshot({path:`.verification/etapa17-2/nexus-stage-${expected}.png`});}}
else if(stage==='SawmillScene'){await page.evaluate(()=>{const b=g.scene.getScene('SawmillScene').boss;b.phase='recover';b.takeDamage(200);});assert.equal(await page.evaluate(()=>g.scene.getScene('SawmillScene').boss.hp),180);}
else{await page.evaluate(()=>{const b=g.scene.getScene('CampaignForestScene').boss;b.phase='recover';b.takeDamage(200);});assert.equal(await page.evaluate(()=>g.scene.getScene('CampaignForestScene').boss.hp),135);}
console.log(stage,JSON.stringify({first,frames}));}
assert.deepEqual(errors,[]);console.log('PASS quadros dos tres chefes e transicoes em estado preparado');}catch(e){console.error('BOSS ANIMATION FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
