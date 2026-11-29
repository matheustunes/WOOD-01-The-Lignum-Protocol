/* Observa introdução, dica e transmissão temporárias e verifica se não há
 * faixa permanente de comandos sobre o HUD da campanha. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const {menuClick}=require('./menu-helper.cjs');
const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
// A página reproduz resolução lógica de 1280×720; erros JavaScript são guardados
// para comparação no final do teste.
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.WOOD_TEST_URL);
 await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.isActive('MenuScene')});
 // Registra a introdução e usa Escape para chegar à floresta antes de consultar
 // os objetos reais da cena, em vez de apenas verificar elementos HTML externos.
 await menuClick(page,'JOGAR');await page.waitForTimeout(600);await page.screenshot({path:'.verification/interface-introducao.png'});
 await page.keyboard.press('Escape');await page.waitForTimeout(900);
 // evaluate acessa o jogo dentro da página; procura dica, narrativa e texto
 // permanente que contenha simultaneamente os três termos de comandos.
 const state=()=>page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const s=game.scene.getScene('CampaignForestScene');return {tip:s.interfaceTips.panel.visible,tipText:s.interfaceTips.text.text,narrative:s.narrative.panel.visible,permanent:s.children.list.some(o=>typeof o.text==='string'&&o.text.includes('MOVER')&&o.text.includes('PLASMA')&&o.text.includes('DASH'))};});
 // Inicialmente exige instrução de pulo e narrativa visíveis; após 5500 ms,
 // exige que ambas tenham desaparecido e a faixa permanente continue ausente.
 let s=await state();assert(s.tip&&s.tipText.includes('PULAR'));assert(!s.permanent);assert(s.narrative);
 await page.screenshot({path:'.verification/interface-contextual.png'});await page.waitForTimeout(5500);s=await state();assert(!s.tip&&!s.narrative&&!s.permanent);await page.screenshot({path:'.verification/interface-hud-limpo.png'});assert.deepEqual(errors,[]);
 console.log('PASS introdução, dica temporária, transmissão e HUD sem faixa permanente');
// finally libera o navegador mesmo quando alguma asserção lança erro.
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
