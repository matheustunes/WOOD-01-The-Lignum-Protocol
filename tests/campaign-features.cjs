/* Exercita demonstrações, derrota, restauração de checkpoint e conclusão da
 * floresta. Algumas etapas preparam estado diretamente: não é uma travessia real.
 * O roteiro também usa opções de menu de uma etapa anterior, cuja disponibilidade
 * deve ser conferida antes de interpretar uma falha como regressão da campanha. */
const {menuClick}=require('./menu-helper.cjs');
// A preparação controlada isola menus, recuperação de checkpoint e conclusão.
const { chromium } = require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert = require('node:assert/strict');
(async()=>{
  // Inicia Chrome sem interface, usando caminho opcional do ambiente; page é a
  // aba isolada e errors acumula falhas JavaScript e mensagens de console.
  const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  // wait aguarda milissegundos. run executa um trecho dentro da página usando
  // referências à cena, ao jogo e ao estado compartilhado de campanha.
  const wait=ms=>page.waitForTimeout(ms);
  const run=code=>page.evaluate(async code=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);const {campaign}=await import('/src/systems/campaign.js');return new Function('s','game','campaign',code)(game.scene.getScene('CampaignForestScene'),game,campaign);},code);
  try {
    // A URL deve apontar para um Vite já iniciado; aguarda o menu antes de
    // simular cliques, evitando enviar entrada durante o carregamento.
    assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import('/src/main.js')).game.scene.isActive('MenuScene'));
    // Abre duas entradas de demonstração e verifica seus pontos iniciais e
    // índices de encontro. As coordenadas são definidas pela própria demonstração.
    await menuClick(page,'DEMONSTRAÇÃO');await wait(150);await menuClick(page,'COMBATE INTERMEDIÁRIO');await wait(400);
    assert(await run('return game.scene.isActive("CampaignForestScene")&&s.demo&&s.director.index===4&&s.player.x>10800'));
    await page.keyboard.press('Escape');await wait(250);await page.mouse.click(640,490);await wait(150);await page.mouse.click(640,380);await wait(250);await menuClick(page,'DEMONSTRAÇÃO');await wait(150);await menuClick(page,'ARENA DO MINICHEFE');await wait(400);
    assert(await run('return s.demo&&s.director.index===8&&s.player.x>20600'));
    await page.keyboard.press('Escape');await wait(250);await page.mouse.click(640,490);await wait(150);await page.mouse.click(640,380);await wait(250);await menuClick(page,'JOGAR');await wait(400);await page.keyboard.press('Escape');await wait(800);
    // Confirma que uma campanha normal começa perto da origem, sem demo, com
    // estado playing e cena da floresta ativa após pular a introdução.
    const start=await run('return {demo:s.demo,status:campaign.status,x:s.player.x,active:game.scene.isActive("CampaignForestScene"),menu:game.scene.isActive("MenuScene")}');
    assert(!start.demo&&start.status==='playing'&&start.x<300&&start.active,JSON.stringify(start));
    // Prepara melhorias, baú, tronco e checkpoint e aplica dano letal para isolar
    // a restauração; esta preparação não demonstra aquisição por uma travessia.
    await run('s.director.index=3;s.weapon.double=true;s.weapon.spread=true;s.player.powerUps.unlock("doubleCut");s.player.powerUps.unlock("overcharge");s.chests[0].opened=true;s.chests[0].base.setFillStyle(0x455b4d);s.logs[0].destroy();s.saveCheckpoint({x:7900});s.player.takeDamage(999,0,true)');
    await wait(1300);assert(await run('return s.finished&&campaign.status==="game-over"&&!s.narrative.panel.visible'));await page.screenshot({path:'.verification/etapa126-gameover.png'});
    // Aciona continuar e exige restauração dos valores salvos, inclusive objetos
    // já usados e melhorias. A cena deve sair de game-over e retornar a playing.
    await page.mouse.click(640,335);await wait(600);
    assert(await run('return !s.finished&&campaign.status==="playing"&&s.player.x>7800&&s.director.index===3&&s.chests[0].opened&&!s.logs[0].active&&s.weapon.double&&s.weapon.spread&&s.player.powerUps.has("overcharge")'));
    // Força conclusão para verificar estado awaiting-stage e persistência no
    // localStorage; a vitória aqui não é obtida derrotando o chefe por entradas.
    await run('s.win()');await wait(200);
    assert(await run('return s.finished&&campaign.status==="awaiting-stage"&&campaign.completed.includes("forest")&&!s.narrative.panel.visible'));await page.screenshot({path:'.verification/etapa126-conclusao.png'});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('wood01.campaign.v1')).status),'awaiting-stage');
    await page.mouse.click(640,420);await wait(300);assert(await run('return game.scene.isActive("MenuScene")'));
    await page.reload();await wait(1000);await menuClick(page,'CONTINUAR');await wait(300);
    assert(await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('MenuScene').children.list.some(o=>o.text?.includes('em desenvolvimento'));}));
    assert.deepEqual(errors,[]);console.log('PASS demonstração, campanha, checkpoint e conclusão (preparação controlada)');
  // finally fecha o navegador mesmo quando uma asserção lança uma exceção.
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
