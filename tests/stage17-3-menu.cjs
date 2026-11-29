// Exercita o menu com mouse, teclado e Gamepad simulado, além de configuração
// de áudio e salvamento. A cena Phaser é consultada para verificar as opções.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// ready obtém a instância do jogo e aguarda menu e entradas. labels e expectRows
// extraem os rótulos e comparam a ordem exata esperada em cada página.
const ready=async()=>{await page.evaluate(async()=>window.game=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>game.scene.isActive('MenuScene')&&game.scene.getScene('MenuScene').menuEntries?.length);};
const labels=()=>page.evaluate(()=>game.scene.getScene('MenuScene').menuEntries.map(e=>e.label.text));
const expectRows=async rows=>await page.waitForFunction(rows=>JSON.stringify(game.scene.getScene('MenuScene').menuEntries.map(e=>e.label.text))===JSON.stringify(rows),rows,{timeout:8000});
// click procura a zona de interação pelo rótulo e envia clique nas coordenadas;
// key envia uma tecla e aguarda a atualização da interface.
const click=async label=>{const p=await page.evaluate(label=>{const e=game.scene.getScene('MenuScene').menuEntries.find(e=>e.label.text===label);return {x:e.hit.x,y:e.hit.y};},label);await page.mouse.click(p.x,p.y);};
const key=async code=>{await page.keyboard.press(code);await page.waitForTimeout(130);};
// pad alterna pressionado e solto e aguarda WoodInput consumir cada estado,
// evitando que a simulação termine antes de um quadro reconhecer a ação.
const pad=async(index,action)=>{for(const pressed of [true,false]){await page.evaluate(({index,pressed})=>window.pad.buttons[index].pressed=pressed,{index,pressed});await page.waitForFunction(({action,pressed})=>game.scene.getScene('MenuScene').woodInput?.current[action]===pressed,{action,pressed},{timeout:10000});}};
// A URL vem do ambiente. Primeiro exige as três opções públicas e registra
// captura; os blocos seguintes testam dispositivos e persistência.
try{await page.goto(process.env.WOOD_TEST_URL);await ready();const main=['JOGAR','CONFIGURAÇÕES','CONTROLES'];assert.deepEqual(await labels(),main);await page.waitForTimeout(350);await page.screenshot({path:'.verification/etapa17-3-menu.png'});
// Mouse: ausência de save, submenu contextual e retorno.
await click('JOGAR');await expectRows(['NOVA CAMPANHA','VOLTAR']);await click('VOLTAR');await expectRows(main);await page.mouse.move(200,300);await page.mouse.move(1100,700);await page.waitForFunction(()=>game.scene.getScene('MenuScene').selected===0);
// Teclado: configurações persistem e controles seguem acessíveis na ordem prevista.
await key('ArrowDown');await key('Enter');await page.waitForFunction(()=>game.scene.getScene('MenuScene').menuEntries[0]?.label.text.startsWith('MÚSICA'));await key('Enter');const setting=await page.evaluate(()=>localStorage.getItem('wood01.audio.v1'));assert(setting);await key('Escape');await expectRows(main);await key('ArrowDown');await key('ArrowDown');await key('Enter');await expectRows(['VOLTAR']);assert(await page.evaluate(()=>game.scene.getScene('MenuScene').children.list.some(o=>o.text?.includes('analógico'))));await key('Escape');await expectRows(main);
// Navegação simulada de Xbox, confirmação e retorno com B.
await page.evaluate(()=>{window.pad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};game.woodPadReader=()=>window.pad;});await pad(13,'down');await pad(13,'down');await pad(0,'confirm');await expectRows(['VOLTAR']);await pad(1,'back');await expectRows(main);await page.evaluate(()=>{game.woodPadReader=null;});
// O save existente resiste a cancelamento, recarga e configurações; Continuar o recupera.
// Cria um checkpoint válido com valores identificáveis, recarrega e verifica
// cancelamento e continuidade. A recuperação deve restaurar vida e melhoria.
const saved=await page.evaluate(async()=>{const m=await import('/src/systems/CampaignSave.js');const snapshot=m.initialSnapshot();snapshot.hp=73;snapshot.weapon.double=true;snapshot.upgrades=['doubleCut'];const ok=m.saveCampaign(snapshot);return {ok,raw:localStorage.getItem('wood01.campaign.v1')};});assert(saved.ok);await page.reload();await ready();assert.deepEqual(await labels(),main);assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.audio.v1')),setting);await click('JOGAR');await expectRows(['NOVA CAMPANHA','CONTINUAR','VOLTAR']);await click('NOVA CAMPANHA');await expectRows(['CONFIRMAR','CANCELAR']);await click('CANCELAR');await expectRows(['NOVA CAMPANHA','CONTINUAR','VOLTAR']);assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1')),saved.raw);await click('CONTINUAR');await page.waitForFunction(()=>game.scene.isActive('CampaignForestScene')&&game.scene.getScene('CampaignForestScene').player);const restored=await page.evaluate(()=>{const s=game.scene.getScene('CampaignForestScene');return {hp:s.player.hp,double:s.weapon.double,upgrade:s.player.powerUps.has('doubleCut')};});assert.deepEqual(restored,{hp:73,double:true,upgrade:true});
// A limpeza da campanha exige confirmação; dados inválidos não oferecem Continuar.
await page.reload();await ready();await click('JOGAR');await click('NOVA CAMPANHA');await expectRows(['CONFIRMAR','CANCELAR']);await click('CONFIRMAR');await page.waitForFunction(()=>game.scene.isActive('IntroScene'));assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1')),null);await page.evaluate(()=>localStorage.setItem('wood01.campaign.v1','{"version":1}'));await page.reload();await ready();await click('JOGAR');await expectRows(['NOVA CAMPANHA','VOLTAR']);assert.deepEqual(errors,[]);console.log('PASS menu: mouse, teclado, Gamepad simulado, configurações, confirmação e recuperação de salvamento');
}catch(e){console.error('MENU FAILURE',await labels().catch(()=>[]),await page.evaluate(()=>game.scene.getScene('MenuScene').selected).catch(()=>null));throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
