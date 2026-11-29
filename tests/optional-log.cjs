/* Exercita por teclado o acesso à plataforma opcional, a destruição de um
 * tronco e a abertura de um baú na floresta original, sem reposicionamento. */
﻿const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// Inicia Chrome e define wait para pausas e state para consultar posição,
// contato com o chão, estado do tronco e abertura do baú dentro da página.

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}});const wait=ms=>page.waitForTimeout(ms);
 const state=()=>page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const s=game.scene.getScene('GameScene');return {x:s.player.x,feet:s.player.body.bottom,ground:s.player.body.blocked.down,log:s.logs[0].active,opened:s.chests[5].opened};});
 // Exige a URL de teste, aguarda o menu e seleciona a floresta original.
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
  await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await page.keyboard.press('Escape');await wait(700);
  // Combina deslocamento e saltos para alcançar a plataforma superior.
  await page.keyboard.down('d');await wait(500);await page.keyboard.up('d');await wait(180);
  await page.keyboard.down('Space');await wait(280);await page.keyboard.up('Space');await page.keyboard.down('w');await wait(130);
  await page.keyboard.down('a');for(let i=0;i<50;i++){if((await state()).x<180)break;await wait(20);}await page.keyboard.up('a');await page.keyboard.up('w');await wait(800);
  // Confere o corpo apoiado próximo da altura 900 e dentro da faixa horizontal.
  let p=await state();assert(p.ground&&Math.abs(p.feet-900)<5&&p.x>130&&p.x<225,JSON.stringify(p));
  // Executa três cortes espaçados, exige destruição e interage com o baú.
  for(let i=0;i<3;i++){await page.keyboard.press('j',{delay:65});await wait(550);}
  p=await state();assert.equal(p.log,false,'tronco não foi destruído');await page.keyboard.down('a');await wait(300);await page.keyboard.up('a');await page.keyboard.press('e',{delay:65});await wait(150);assert((await state()).opened,'baú opcional não abriu');
  console.log('PASS: plataforma opcional, tronco e baú por teclado, sem reposicionamento.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
