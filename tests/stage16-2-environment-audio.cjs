/* Exercita os gatilhos de sons ambientais em cenas preparadas da serraria e
 * do núcleo. Verifica solicitações ao gerenciador, sem avaliar a audição. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre o navegador automatizado e coleta exceções de página.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Inicia o jogo, espera o menu e clica na página para desbloquear o áudio antes
// de verificar se o Sound Manager deixou o estado locked.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));await page.mouse.click(800,600);await page.waitForFunction(()=>!g.sound.locked);
// Para cada fase, encerra cenas ativas e inicia a cena em modo de demonstração.
// waitForFunction aguarda o sistema de perigos estar disponível.
for(const stage of ['SawmillScene','CoreScene']){await page.evaluate(stage=>{g.scene.getScenes(true).forEach(s=>g.scene.stop(s.sys.settings.key));g.scene.start(stage,{demo:true});},stage);await page.waitForFunction(stage=>g.scene.isActive(stage)&&!!g.scene.getScene(stage).hazards,stage);
// Executa os cenários no navegador. Posiciona o jogador perto dos perigos,
// limpa lastPlayed e chama a atualização correspondente; has informa se o som
// esperado foi registrado. O estado é preparado, não representa uma travessia.
const out=await page.evaluate(stage=>{const s=g.scene.getScene(stage),m=g.registry.get('audioManager');if(stage==='SawmillScene'){
// A prensa usa seu offset para preparar um instante do ciclo. Apagar a chave
// do histórico garante que has detecte uma solicitação feita nesta execução.
const press=s.hazards.presses[0];s.player.body.reset(press.x-100,570);press.sounding=false;m.lastPlayed.delete('sfx-press');s.hazards.update(1000-press.offset);const pressed=m.lastPlayed.has('sfx-press');
// Para a esteira, simula o jogador sobre ela e prepara o histórico observado
// pelo gerenciador. O resultado belted indica se o efeito foi registrado.
const belt=s.hazards.belts[0];s.player.body.reset(belt.x+50,570);s.player.body.blocked.down=true;m.lastPlayed.delete('sfx-belt');m.previous={ready:true,ambienceAt:0};m.observe(s,2000);const belted=m.lastPlayed.has('sfx-belt');
// Para a serra, aproxima o jogador e reinicia a janela de ambiente antes de
// chamar observe. O objeto retornado reúne os três resultados da serraria.
const saw=s.saws[0];s.player.body.reset(saw.x,570);m.lastPlayed.delete('sfx-saw');m.previous={ready:true,ambienceAt:0};m.observe(s,2000);return {pressed,belted,saw:m.lastPlayed.has('sfx-saw')};}
// No núcleo, prepara um campo energético e verifica o registro sfx-energy.
const field=s.hazards.fields[0];s.player.body.reset(field.x-100,570);field.sounding=false;m.lastPlayed.delete('sfx-energy');s.hazards.update(1000-field.offset);return {energy:m.lastPlayed.has('sfx-energy')};},stage);assert(Object.values(out).every(Boolean),JSON.stringify(out));console.log(stage,JSON.stringify(out));}
assert.deepEqual(errors,[]);console.log('PASS gatilhos ambientais em estados preparados');}catch(e){console.error(e,errors);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
