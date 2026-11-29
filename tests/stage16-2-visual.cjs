// Inspeciona texturas e suporte de baús nas três fases e grava capturas. Usa
// cenas e posições preparadas; não equivale a uma travessia ou avaliação humana.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));const dir='.verification/stage16-2';fs.mkdirSync(dir,{recursive:true});
// Abre a URL configurada, obtém a instância do jogo e aguarda o menu antes de
// iniciar diretamente cada fase em modo de demonstração.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));
// Percorre serraria, floresta e núcleo, encerrando cenas ativas antes da próxima.
for(const stage of ['SawmillScene','CampaignForestScene','CoreScene']){
 await page.evaluate(stage=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true})},stage);await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).chests,stage);
 // filter devolve as chaves ausentes; o array vazio confirma que as texturas
 // escolhidas existem no gerenciador. Não verifica sua qualidade visual.
 const textures=await page.evaluate(stage=>{const s=g.scene.getScene(stage);return ['forest-platform-v1','forest-chest-v1',stage==='SawmillScene'?'sawmill-background-v1':stage==='CoreScene'?'core-background-v1':'forest-poc-distant'].filter(key=>!s.textures.exists(key));},stage);assert.deepEqual(textures,[],`${stage}: missing textures`);
 // Para cada baú, procura chão, plataforma ou cobertura na mesma altura com
 // largura suficiente. É uma verificação de dados, não uma prova de colisão real.
 const report=await page.evaluate(stage=>{const s=g.scene.getScene(stage),level=s.level;return level.chests.map(c=>{const y=c.y??620;return {x:c.x,y,support:y===620||level.platforms.some(p=>c.x-26>=p.x&&c.x+26<=p.x+p.w&&p.y===y)||level.covers.some(p=>c.x-26>=p.x&&c.x+26<=p.x+p.w&&620-p.h===y)};});},stage);assert(report.every(c=>c.support),`${stage}: ${JSON.stringify(report)}`);
 // Seleciona pontos para capturas. O teste reposiciona o jogador, interrompe
 // o diretor e centraliza a câmera para registrar cada local isoladamente.
 const points=stage==='SawmillScene'?[500,2450,3590,6200,9200,12500,15700,17000]:[500,Math.floor((await page.evaluate(stage=>g.scene.getScene(stage).level.width,stage))/2)];
 for(const x of points){await page.evaluate(({stage,x})=>{const s=g.scene.getScene(stage);s.player.body.reset(x,570);s.player.setVelocity(0);s.director.update=()=>{};s.cameras.main.stopFollow();s.cameras.main.centerOn(x,360);}, {stage,x});await page.waitForTimeout(250);await page.screenshot({path:`${dir}/${stage}-${x}.png`});}
 // Registra sequências de quadros parado e em movimento para inspeção posterior
 // de possíveis piscadas; as imagens precisam de avaliação visual.
 if(stage==='SawmillScene'){
   for(let i=0;i<10;i++){await page.waitForTimeout(100);await page.screenshot({path:`${dir}/frames-${String(i).padStart(2,'0')}.png`});}
   await page.evaluate(()=>{const s=g.scene.getScene('SawmillScene');s.player.body.reset(3000,570);s.cameras.main.startFollow(s.player,true,.12,.12);});await page.keyboard.down('d');
   for(let i=0;i<10;i++){await page.waitForTimeout(100);await page.screenshot({path:`${dir}/moving-${String(i).padStart(2,'0')}.png`});}await page.keyboard.up('d');
 }
 console.log(stage,JSON.stringify(report));
}
// Falha se houver erro de página; finally fecha o navegador mesmo após exceção.
assert.deepEqual(errors,[]);console.log('PASS visual surface audit; screenshots captured with repositioned player');
}catch(e){console.error('VISUAL FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
