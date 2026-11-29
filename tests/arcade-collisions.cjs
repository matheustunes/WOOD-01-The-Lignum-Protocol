// Isola contatos de projéteis com inimigo, jogador, tronco e cobertura.
// Usa preparação de posição para testar colisões sem percorrer toda a fase.
const {menuClick}=require('./menu-helper.cjs');
// Preparação controlada para isolar colisões; sem desativar física, dano ou IA.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Inicializa Chrome em modo sem janela e prepara coleta de erros da página.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run recebe código e argumento, executa-os no contexto da cena ArcadeScene
 // pelo Playwright e devolve o resultado ao processo do teste.
 const wait=ms=>page.waitForTimeout(ms),run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('ArcadeScene'),arg);},{code,arg});
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(650);
  // Posiciona o jogador para provocar uma onda real e confirma que há inimigo.
  await run('s.player.body.reset(450,582);s.player.setVelocity(0)');await wait(1650);
  assert(await run('return s.director.enemies.length>0'),'entrada normal de inimigo');
  // Guarda posição e vida do alvo, cria disparo aliado próximo e exige redução
  // de vida mantendo o inimigo ativo para distinguir dano de remoção.
  const before=await run('const e=s.director.enemies[0];s.testEnemy=e;return {x:e.x,y:e.y,hp:e.hp}');
  await run('s.plasma.obtain(s.plasma.friendly,arg.x-55,arg.y,500,0,0x80e8ff,18)',before);await wait(350);
  assert(await run('return s.testEnemy.active&&s.testEnemy.hp<arg',before.hp),'projétil do jogador causa dano');
  // Prepara o jogador sem invulnerabilidade e verifica perda de 10 pontos ao
  // receber um projétil hostil.
  await run('s.player.body.reset(200,582);s.player.setVelocity(0);s.player.invulnerableUntil=0');await wait(150);
  const hp=await run('const p=s.player;s.plasma.obtain(s.plasma.hostile,p.body.center.x-65,p.body.center.y,400,0,0xffae68,10);return p.hp');await wait(350);
  assert.equal(await run('return s.player.hp'),hp-10,'projétil inimigo causa dano');
  // Testa os dois grupos contra tronco. countActive(true) deve chegar a zero
  // porque o impacto recicla os projéteis, sem exigir um objeto recém-criado.
  for(const group of ['friendly','hostile']){
    await run('s.plasma.obtain(s.plasma[arg],2800,410,400,0,0x80e8ff,10)',group);await wait(350);
    assert.equal(await run('return s.plasma[arg].countActive(true)',group),0,`${group} reciclado ao atingir tronco`);
  }
  // A cobertura também deve reciclar o disparo; o tronco mantém vida porque
  // plasma não deve destruí-lo neste cenário de teste.
  const cover=await run('return s.level.covers[0]');await run('s.plasma.obtain(s.plasma.friendly,arg.x-90,590,500,0,0x80e8ff,10)',cover);await wait(350);
  assert.equal(await run('return s.plasma.friendly.countActive(true)'),0,'projétil reciclado ao atingir cobertura');
  assert(await run('return s.logs[0].active&&s.logs[0].hp===60'),'plasma não destrói o tronco');
  assert.deepEqual(errors,[]);console.log('PASS colisões: plasma em inimigo, projétil inimigo em WOOD, tronco, cenário e reciclagem.');
 // Sempre imprime os erros coletados e encerra o navegador.
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
