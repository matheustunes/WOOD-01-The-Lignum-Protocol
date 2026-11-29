// Verifica o minichefe do protótipo com arena preparada e dano/colisões reais.
// O Playwright controla o navegador e assert interrompe o teste em caso de falha.
const {menuClick}=require('./menu-helper.cjs');
// Preparação controlada da arena; projéteis, dano e física permanecem ativos.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre o Chrome sem janela. O caminho pode ser informado por variável de
 // ambiente; await aguarda a operação assíncrona antes de criar a página.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 // wait recebe milissegundos. run executa código na cena do navegador: evaluate
 // atravessa o contexto do Node para a página e importa a instância Phaser.
 const wait=ms=>page.waitForTimeout(ms),run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('ArcadeScene'),arg);},{code,arg});
 try{
  // A URL deve apontar para um Vite já iniciado. Aguarda o menu e usa a
  // navegação da interface para abrir o protótipo antes da preparação controlada.
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(650);
  // Avança o índice de ondas e posiciona o jogador próximo à arena; não simula
  // uma travessia completa. Em seguida inspeciona o aviso visual de preparação.
  await run('s.director.index=s.level.waves.length;s.player.body.reset(s.level.bossX-220,582);s.player.setVelocity(0)');await wait(250);
  assert(await run('return !!s.boss&&s.boss.phase==="windup"&&s.boss.telegraph.commandBuffer.length>0'),'preparação visível');
  // Compara a vida antes e depois do ataque e exige a janela de recuperação;
  // o dano é produzido pelo comportamento real do minichefe.
  const hp=await run('return s.player.hp');await wait(2200);assert(await run('return s.player.hp<arg',hp),'ataque do minichefe deve causar dano real');
  assert(await run('return s.boss.phase==="recover"'),'janela vulnerável');
  await run('s.player.body.reset(s.level.bossX-200,582);s.player.setVelocity(0);s.player.facing=1');
  // Mantém L pressionado por 600 ms e compara a vida do chefe para verificar
  // que o plasma consegue atingir o núcleo durante a janela vulnerável.
  const before=await run('return s.boss.hp');await page.keyboard.down('l');await wait(600);await page.keyboard.up('l');assert((await run('return s.boss.hp'))<before,'plasma deve ferir núcleo vulnerável');
  // Prepara recuperação e aplica dano para isolar a transição para a segunda
  // fase. Confere vida, padrão e desenho do aviso antes de prosseguir.
  await run('s.boss.phase="recover";s.boss.takeDamage(200)');await wait(100);assert(await run('return s.boss.hp===135&&s.boss.phase==="windup"&&s.boss.pattern===2&&s.boss.telegraph.commandBuffer.length>0'),'transição e aviso da segunda fase');
  await wait(1300);assert(await run('return s.boss.phase==="recover"'),'recuperação após segundo padrão');
  // Dano preparado conclui o confronto; o teste verifica partículas e a
  // conclusão da cena, não a dificuldade de uma luta sem preparação.
  await run('s.boss.takeDamage(999)');await wait(100);assert(await run('return s.effects.getAliveParticleCount()>0'),'partículas da destruição');await wait(1000);assert(await run('return s.finished&&!s.boss.active'),'destruição e vitória');
  assert.deepEqual(errors,[]);console.log('PASS minichefe: aviso, dano ao jogador, plasma, transição, segundo padrão e vitória.');
 // finally fecha o navegador mesmo quando assert lança erro; pageerror fica
 // registrado em errors para que falhas de JavaScript não passem despercebidas.
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
