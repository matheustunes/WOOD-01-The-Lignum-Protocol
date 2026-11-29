/* Testa comandos adicionais e navegação das interfaces com controle Xbox
 * simulado; alguns estados e posições são preparados para isolar cada mecânica. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Abre Chrome automatizado e recolhe erros de página.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// run avalia código na cena; waitScene aguarda uma cena ativa, e set altera
// diretamente um botão do controle simulado.
const run=code=>page.evaluate(async code=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',code)(game,game.scene.getScene('CampaignForestScene'));},code);
const waitScene=key=>page.waitForFunction(async key=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.isActive(key);},key);
const set=(i,value)=>page.evaluate(({i,value})=>window.pad.buttons[i].pressed=value,{i,value});
// Para pressionar e soltar, aguarda WoodInput consumir cada estado. O mapa
// traduz índices dos botões para ações usadas na comparação.
const press=async i=>{const action=({0:'jump',1:'interact',3:'cut',9:'pause',13:'down'})[i];for(const value of [true,false]){await set(i,value);await page.waitForFunction(({action,value})=>window.testGame.scene.getScenes(true).some(s=>s.woodInput?.current?.[action]===value),{action,value},{timeout:15000});}};
// Aguarda o menu e instala o objeto simulado como leitor de Gamepad.
try{await page.goto(process.env.WOOD_TEST_URL);await waitScene('MenuScene');await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return !!game.scene.getScene('MenuScene').menuEntries?.length;});await page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);window.testGame=game;window.pad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};game.woodPadReader=()=>window.pad;});
// Navega por controles e configurações com o controle, usando B para voltar.
await press(13);await press(13);await press(0);assert(await run('return game.scene.getScene("MenuScene").children.list.some(o=>/analógico/i.test(o.text||""))'));await press(1);
await press(13);await press(13);await press(13);await press(0);assert(await run('return game.scene.getScene("MenuScene").children.list.some(o=>o.text?.includes("MÚSICA"))'));await press(1);
await press(0);await waitScene('IntroScene');await press(1);await waitScene('CampaignForestScene');await page.waitForTimeout(500);
// A preparação controlada isola entradas sem alterar combate ou física.
await run('s.player.body.reset(160,570);s.player.setVelocity(0);s.player.motor.reset();s.player.powerUps.unlock("overcharge")');await page.waitForTimeout(250);
// Verifica Y para corte, LB+X para mira e tiro, RB para dash e LT com direção
// para deslize, aguardando cada estado antes de passar ao próximo.
const serial=await run('return s.player.combo.serial');await press(3);assert((await run('return s.player.combo.serial'))>serial,'Y inicia corte');await page.waitForTimeout(500);
// LB habilita mira e X dispara; algum projétil ativo deve ter velocidade
// vertical negativa, que representa movimento para cima na tela.
await set(4,true);await set(2,true);await page.waitForTimeout(120);assert(await run('return s.plasma.friendly.getChildren().some(q=>q.active&&q.body.velocity.y<0)'),'LB + X mira para cima');await set(4,false);await set(2,false);await page.waitForTimeout(300);
// Restaura posição e estado antes de testar RB, isolando o dash da ação anterior.
await run('s.player.body.reset(160,570);s.player.setVelocity(0);s.player.motor.reset()');await page.waitForTimeout(300);await set(5,true);await page.waitForTimeout(50);assert(await run('return s.player.motor.dashing'),'RB dash');await set(5,false);await page.waitForTimeout(450);
// Analógico à direita junto de LT deve ativar o deslizamento. Depois ambos
// são liberados e o teste aguarda a conclusão do estado.
await page.evaluate(()=>window.pad.axes[0]=1);await set(6,true);await page.waitForTimeout(100);assert(await run('return s.player.motor.sliding'),'LT + direção desliza');await set(6,false);await page.evaluate(()=>window.pad.axes[0]=0);await page.waitForTimeout(600);
// Mantém RT para sobrecarga e confirma o prazo de recarga após liberar.
await set(7,true);await page.waitForTimeout(850);await set(7,false);await page.waitForTimeout(100);assert(await run('return s.player.overchargeReadyAt>s.player.now'),'RT carrega sobrecarga');await page.waitForTimeout(500);
// Aproxima o jogador de um baú e usa B para confirmar a interação.
await run('const c=s.chests[0];s.player.body.reset(c.x,c.y-50);s.player.setVelocity(0)');await page.waitForTimeout(250);await press(1);assert(await run('return s.chests[0].opened'),'B abre baú');
// Navega pelos controles da pausa e retorna à partida usando o controle.
await press(9);await waitScene('CampaignPauseScene');await press(13);await press(13);await press(0);assert(await run('return game.scene.getScene("CampaignPauseScene").children.list.some(o=>o.text?.includes("ANALÓGICO"))'),'controles da pausa');await press(1);await press(1);await waitScene('CampaignForestScene');
// A sequência também abre a confirmação de saída e cancela com B, verificando
// que o jogador pode retornar à cena antes dos cenários preparados seguintes.
await press(9);await waitScene('CampaignPauseScene');for(let i=0;i<4;i++)await press(13);await press(0);assert(await run('return game.scene.getScene("CampaignPauseScene").children.list.some(o=>o.text?.includes("SAIR PARA O MENU?"))'),'confirmação de saída');await press(1);await press(1);await waitScene('CampaignForestScene');
// Prepara derrota e vitória para testar retorno ou confirmação nas interfaces.
await run('s.finish()');await press(1);await waitScene('MenuScene');await press(0);await waitScene('IntroScene');await press(1);await waitScene('CampaignForestScene');await run('s.win()');await press(0);await waitScene('MenuScene');
assert.deepEqual(errors,[]);console.log('PASS Gamepad simulado: Y, LB+X, RB, LT, RT, B, controles, configurações e pausa');
}catch(e){console.error('GAMEPAD FAILURE',e);throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
