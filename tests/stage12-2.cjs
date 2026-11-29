/* Verifica introdução, pausa, persistência entre reinícios do navegador,
 * configurações, confirmação de nova campanha e tratamento de save inválido.  * O roteiro usa uma sequência de menu da etapa em que foi escrito; mudanças
 * posteriores nessa navegação podem impedir que ele alcance os casos testados.
 */
﻿const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict'),path=require('node:path');
// Um perfil persistente exclusivo mantém localStorage entre duas aberturas do
// Chrome; Date.now evita reutilizar o perfil de outro teste.
const profile=path.resolve('.verification','save-profile-'+Date.now());
const options={executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,viewport:{width:1280,height:720}};
// Inicia contexto persistente e registra erros. wait auxilia esperas; game
// executa consultas ou preparação na página, passando jogo e cena da floresta.
(async()=>{console.log('save: iniciando navegador');let context=await chromium.launchPersistentContext(profile,options),page=context.pages()[0],errors=[];
const attach=()=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});};attach();
const wait=ms=>page.waitForTimeout(ms),game=async code=>page.evaluate(async code=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',code)(game,game.scene.getScene('CampaignForestScene'));},code);
// Abre o menu, inicia campanha e pula introdução antes de testar a pausa.
try{
 assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(500);
 await menuClick(page,'JOGAR');await wait(800);if(!(await game('return game.scene.isActive("IntroScene")'))){await menuClick(page,'JOGAR');await wait(800);}assert(await game('return game.scene.isActive("IntroScene")'));
 await page.keyboard.press('Escape');await wait(1000);assert(await game('return game.scene.isActive("CampaignForestScene")'));
 await page.keyboard.press('Escape');await wait(500);assert(await game('return game.scene.isPaused("CampaignForestScene")&&game.scene.isActive("CampaignPauseScene")'));
 // A pausa deve congelar posição e relógio da cena durante a espera de 800 ms.
 const before=await game('return {x:s.player.x,t:s.time.now,y:s.player.y}');await wait(800);assert.deepEqual(await game('return {x:s.player.x,t:s.time.now,y:s.player.y}'),before);
 // Aciona salvar e exige a presença do registro de campanha no localStorage.
 await page.mouse.click(640,265);await wait(150);assert(await page.evaluate(()=>Boolean(localStorage.getItem('wood01.campaign.v1'))));await page.screenshot({path:'.verification/etapa126-salvar.png'});console.log('save: salvamento inicial gravado');
 await page.keyboard.press('Escape');await wait(400);assert(await game('return game.scene.isActive("CampaignForestScene")'));
 // Prepara onda, arma e baú, salva e fecha o contexto após liberar a página.
 await game('s.director.index=3;s.weapon.double=true;s.chests[0].opened=true;s.saveCheckpoint({x:7900})');
 await page.keyboard.press('Escape');await wait(300);await page.mouse.click(640,265);await wait(200);
 console.log('save: liberando a cena antes de fechar o navegador');await page.goto('about:blank');console.log('save: fechando navegador');await context.close();console.log('save: reabrindo perfil');context=await chromium.launchPersistentContext(profile,options);page=context.pages()[0];attach();await page.goto(process.env.WOOD_TEST_URL);await wait(1200);
 // Reabre o mesmo perfil, continua e confere a recuperação do checkpoint.
 await menuClick(page,'CONTINUAR');await wait(800);assert(await game('return game.scene.isActive("CampaignForestScene")&&s.player.x>7800&&s.director.index===3&&s.weapon.double&&s.chests[0].opened'));console.log('save: checkpoint recuperado após reiniciar navegador');
 // Exercita configurações de áudio e navegação de volta ao menu.
 await page.keyboard.press('Escape');await wait(300);await page.mouse.click(640,415);await wait(200);await page.mouse.click(640,190);assert(await page.evaluate(()=>Boolean(localStorage.getItem('wood01.audio.v1'))));await page.mouse.click(640,535);await wait(150);await page.mouse.click(640,490);await wait(150);await page.mouse.click(640,380);await wait(300);
 // A nova campanha exige confirmação e deve remover o save anterior.
 await menuClick(page,'JOGAR');await wait(150);assert(await game('return game.scene.isActive("MenuScene")'));await menuClick(page,'CONFIRMAR');await wait(400);assert(await game('return game.scene.isActive("IntroScene")'));assert.equal(await page.evaluate(()=>localStorage.getItem('wood01.campaign.v1')),null);
 await page.keyboard.press('Escape');await wait(800);await game('s.handleEscape()');await wait(200);await page.mouse.click(640,490);await wait(150);await page.mouse.click(640,380);await wait(300);
 // Um JSON corrompido não deve impedir o retorno ao menu após recarga.
 await page.evaluate(()=>localStorage.setItem('wood01.campaign.v1','{invalid'));await page.reload();await wait(900);assert(await game('return game.scene.isActive("MenuScene")'));
 assert.deepEqual(errors,[]);console.log('PASS intro, pause and frozen physics, persistent checkpoint after browser restart, settings, confirmation and corrupt save.');
}finally{await context.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
