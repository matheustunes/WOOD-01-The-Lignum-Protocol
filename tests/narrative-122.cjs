/* Exercita exibição progressiva e encerramento de transmissões narrativas
 * na floresta por entradas de teclado em navegador automatizado. */
﻿const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Abre Chrome e guarda exceções de página para a asserção final.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
// Aguarda o menu, seleciona Jogar e passa pela introdução para entrar na fase.
try{await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await page.waitForTimeout(300);await menuClick(page,'JOGAR');await page.waitForTimeout(400);await page.keyboard.press('Escape');await page.waitForTimeout(800);
// state consulta visibilidade, texto exibido e mensagem completa na cena atual.
const state=()=>page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const s=game.scene.getScene('CampaignForestScene');return {visible:s.narrative.panel.visible,text:s.narrative.text.text,message:s.narrative.message};});
// A primeira confirmação completa o texto; a seguinte esconde a transmissão.
// Uma mensagem preparada adicional verifica se Backspace também a dispensa.
let s=await state();assert(s.visible&&s.message.length>0);await page.keyboard.press('Enter');await page.waitForTimeout(100);s=await state();assert.equal(s.text,s.message);await page.keyboard.press('Enter');await page.waitForTimeout(100);assert(!(await state()).visible);await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);game.scene.getScene('CampaignForestScene').narrative.show('test','WOOD-01','Mensagem de teste.');});await page.keyboard.press('Backspace');await page.waitForTimeout(100);assert(!(await state()).visible);assert.deepEqual(errors,[]);console.log('PASS narrative text reveal, dismissal and skip');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
