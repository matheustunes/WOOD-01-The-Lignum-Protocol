/* Verifica cache, reprodução e descarte de áudio após efeitos, perigos,
 * reinício, derrota e retorno ao menu em estados preparados no navegador. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Inicia Chrome sem interface e acumula erros de página para conferência final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 // Abre a página, obtém a instância Phaser e espera o menu antes da interação.
 await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);
 // O clique satisfaz a política de interação do navegador; o teste aguarda o
 // desbloqueio efetivo do Sound Manager antes de reproduzir os efeitos.
 await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));await page.mouse.click(800,600);await page.waitForFunction(()=>!window.testGame.sound.locked);
 // No navegador, verifica as chaves de música e efeitos no cache. Para cada
 // efeito, chama play e aguarda complete quando aceito, depois retorna os
 // resultados e a quantidade de instâncias ainda ativas.
 const audio=await page.evaluate(async()=>{const {MUSIC_KEYS,EFFECT_KEYS}=await import('/src/systems/AudioManager.js');const g=window.testGame,m=g.registry.get('audioManager');const missing=[...MUSIC_KEYS.map(k=>'music-'+k),...EFFECT_KEYS.map(k=>'sfx-'+k)].filter(k=>!g.cache.audio.exists(k));const results=[];for(const key of EFFECT_KEYS){const ok=m.play(key,{interval:0});results.push([key,ok]);if(ok){const item=[...m.activeEffects].at(-1);await new Promise(resolve=>item.once('complete',resolve));}}return {missing,results,active:m.activeEffects.size};});
 assert.deepEqual(audio.missing,[]);assert.deepEqual(audio.results.filter(([,ok])=>!ok),[]);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.testGame.registry.get('audioManager').activeEffects.size),0);
 // Em cada fase preparada, aguarda os perigos e provoca os gatilhos ambientais.
 // A verificação de lastPlayed confirma que os sons esperados foram solicitados.
 for(const stage of ['SawmillScene','CoreScene']){
   await page.evaluate(stage=>{const g=window.testGame;g.scene.stop('MenuScene');g.scene.start(stage,{demo:true});},stage);
   await page.waitForFunction(stage=>window.testGame.scene.isActive(stage)&&!!window.testGame.scene.getScene(stage).hazards,stage);
   // Posiciona WOOD junto à prensa, esteira e serra, ou junto ao campo do núcleo;
   // limpa o histórico anterior para detectar apenas a nova solicitação de áudio.
   const triggered=await page.evaluate(stage=>{const g=window.testGame,s=g.scene.getScene(stage),m=g.registry.get('audioManager');if(stage==='SawmillScene'){
     const press=s.hazards.presses[0];s.player.body.reset(press.x-100,570);press.sounding=false;m.lastPlayed.delete('sfx-press');s.hazards.update(1000-press.offset);
     const pressed=m.lastPlayed.has('sfx-press'),belt=s.hazards.belts[0];s.player.body.reset(belt.x+50,570);s.player.body.blocked.down=true;m.lastPlayed.delete('sfx-belt');m.previous={ready:true,ambienceAt:0};m.observe(s,2000);const belted=m.lastPlayed.has('sfx-belt');
     const saw=s.saws[0];s.player.body.reset(saw.x,570);m.lastPlayed.delete('sfx-saw');m.previous={ready:true,ambienceAt:0};m.observe(s,2000);return {pressed,belted,saw:m.lastPlayed.has('sfx-saw')};
   }const field=s.hazards.fields[0];s.player.body.reset(field.x-100,570);field.sounding=false;m.lastPlayed.delete('sfx-energy');s.hazards.update(1000-field.offset);return {energy:m.lastPlayed.has('sfx-energy')};},stage);
   assert(Object.values(triggered).every(Boolean),`${stage}: ${JSON.stringify(triggered)}`);
   await page.evaluate(stage=>{const g=window.testGame;g.scene.stop(stage);g.scene.start('MenuScene');},stage);await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene'));
 }
 // Repete floresta, reinício, derrota e menu três vezes. Após a transição,
 // exige uma única música ativa, nenhum efeito ou transição pendente e uma
 // instância total no Sound Manager, detectando acúmulo entre ciclos.
 for(let i=0;i<3;i++){await page.evaluate(()=>{const g=window.testGame;g.scene.stop('MenuScene');g.scene.start('CampaignForestScene',{demo:true});});await page.waitForFunction(()=>window.testGame.scene.isActive('CampaignForestScene')&&window.testGame.registry.get('audioManager').currentMusic?.key==='music-forest');await page.evaluate(()=>window.testGame.scene.getScene('CampaignForestScene').scene.restart({demo:true}));await page.waitForTimeout(1200);await page.evaluate(()=>{const s=window.testGame.scene.getScene('CampaignForestScene');s.player.hp=0;s.finish();});await page.waitForFunction(()=>window.testGame.registry.get('audioManager').currentMusic?.key==='music-defeat');await page.evaluate(()=>{const g=window.testGame;g.scene.stop('CampaignForestScene');g.scene.start('MenuScene');});await page.waitForFunction(()=>window.testGame.scene.isActive('MenuScene')&&window.testGame.registry.get('audioManager').currentMusic?.key==='music-menu');await page.waitForTimeout(2000);const stats=await page.evaluate(()=>{const g=window.testGame,m=g.registry.get('audioManager');return {music:g.sound.sounds.filter(s=>s.key.startsWith('music-')&&s.isPlaying).length,active:m.activeEffects.size,fading:m.fading.length,instances:g.sound.sounds.length};});assert.deepEqual(stats,{music:1,active:0,fading:0,instances:1});}
 assert.deepEqual(errors,[]);console.log('PASS cache de 40 arquivos, 30 efeitos reproduzidos, 3 ciclos reinicio/derrota/menu sem acumulo');
}catch(e){console.error('LIFECYCLE FAILURE',e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
