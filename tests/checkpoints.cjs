/* Testa três quedas na floresta original com posições preparadas. Verifica
 * altura do corpo e preservação de baú, terminal e efeitos após cada retorno. */
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  // O servidor deve estar ativo antes do teste; a URL é recebida do ambiente.
  assert(process.env.WOOD_TEST_URL,'Defina WOOD_TEST_URL para a URL informada pelo Vite');
  const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // evaluate executa na aba do navegador; run fornece a GameScene e o argumento
  // ao trecho de teste. place usa body.reset para preparar posições isoladas.
  const run=(code,arg)=>page.evaluate(async({code,arg})=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('GameScene'),arg);},{code,arg});
  const wait=ms=>page.waitForTimeout(ms), key=k=>page.keyboard.press(k,{delay:60});
  const place=async(x,y)=>{await run('s.player.motor.reset();s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0);',{x,y});await wait(300);};
  try{
    await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));
    await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await key('Escape');await wait(650);
    // Abre um baú, ativa um terminal e habilita efeitos para verificar se o
    // retorno ao checkpoint preserva esses estados durante a mesma partida.
    await place(320,1062);await key('e');await place(3350,1242);await key('e');
    await run('s.player.powerUps.apply("attack");s.player.powerUps.apply("shield")');
    // Cada objeto define posição para ativar checkpoint, local de queda e
    // altura esperada dos pés. O laço testa os três casos com a mesma lógica.
    for(const p of [{checkpoint:[640,1062],fall:[850,1450],feet:1100},{checkpoint:[2460,1242],fall:[2970,1450],feet:1280},{checkpoint:[4800,522],fall:[5230,1450],feet:560}]){
      await place(...p.checkpoint);await place(...p.fall);
      const state=await run('return {x:s.player.x,feet:s.player.body.bottom,height:s.player.body.height,opened:s.chests[0].opened,count:s.interactions.count,attack:s.player.powerUps.attack,shield:s.player.powerUps.shield}');
      // A tolerância de três pixels acomoda pequenas diferenças de integração;
      // a altura 76 confirma a restauração do corpo em pé após o respawn.
      assert(Math.abs(state.x-p.checkpoint[0])<3 && Math.abs(state.feet-p.feet)<3,JSON.stringify(state));
      assert.equal(state.height,76);assert(state.opened && state.count===1 && state.attack && state.shield,JSON.stringify(state));
      console.log('PASS fall',p.fall,state);
    }
    assert.deepEqual(errors,[]);
  // Fecha a instância mesmo se uma verificação falhar.
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

