// Testa saltos, baú, tronco e serra no protótipo usando posições iniciais
// preparadas; os movimentos e ataques posteriores usam teclado e física.
const {menuClick}=require('./menu-helper.cjs');
// Verificações isoladas de geometria: posições iniciais controladas e ações executadas com teclado e física.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre uma página Chrome automatizada e coleta erros de execução.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));const wait=ms=>page.waitForTimeout(ms),key=(k,delay=65)=>page.keyboard.press(k,{delay});
 // Executa consultas na cena do navegador. place prepara posição e velocidade;
 // jumpRight combina deslocamento e dois comandos de salto por teclado.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('ArcadeScene'),arg);},{code,arg});
 const place=async(x,y)=>{await run('s.player.motor.reset();s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0)',{x,y});await wait(250);};
 const jumpRight=async(x)=>{await page.keyboard.down('d');await page.keyboard.down('Space');await wait(260);await page.keyboard.up('Space');await page.keyboard.down('w');for(let i=0;i<35;i++){if(await run('return s.player.x>arg',x-25))break;await wait(20);}await page.keyboard.up('d');await page.keyboard.up('w');await wait(700);};
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(600);
  // Marca as ondas como concluídas para isolar a geometria dos encontros.
  await run('s.director.index=s.level.waves.length');
  // Testa a plataforma inicial e depois a plataforma de manutenção. O baú
  // elevado deve abrir com E e habilitar a melhoria de espalhamento.
  await place(650,582);await jumpRight(800);assert(await run('return Math.abs(s.player.body.bottom-540)<5'),'primeira plataforma');
  await place(7300,492);await jumpRight(7550);assert(await run('return Math.abs(s.player.body.bottom-465)<5'),'plataforma da manutenção');await key('e');assert(await run('return s.chests[2].opened&&s.weapon.spread'),'baú elevado');
  // Percorre a saída do caminho elevado; ativa deslize quando houver bloqueio
  // no chão. Ao final exige posição de saída e pés próximos ao solo.
  await page.keyboard.down('a');let slid=false;for(let i=0;i<100;i++){const p=await run('return {x:s.player.x,blocked:s.player.body.blocked.left,ground:s.player.body.blocked.down}');if(p.x<7040)break;if(p.blocked&&p.ground&&!slid){await page.keyboard.down('s');slid=true;}await wait(60);}await page.keyboard.up('a');await page.keyboard.up('s');await wait(500);const exit=await run('return {x:s.player.x,feet:s.player.body.bottom,ground:s.player.body.blocked.down,hp:s.player.hp}');assert(exit.x<7100&&Math.abs(exit.feet-620)<5,`saída do caminho elevado: ${JSON.stringify(exit)}`);
  // Ambos os grupos de projéteis devem ser reciclados ao encontrar o tronco.
  for(const name of ['friendly','hostile']){await run('s.plasma.obtain(s.plasma[arg],2800,410,400,0,0x80e8ff,10)',name);await wait(300);assert.equal(await run('return s.plasma[arg].countActive(true)',name),0,`projétil ${name} bloqueado pelo tronco`);}
  // Posiciona junto ao tronco, executa três cortes e confirma destruição e
  // passagem liberada; a posição posterior verifica contato com a serra.
  await place(2905,422);await run('s.player.facing=-1');for(let i=0;i<3;i++){await key('j');await wait(500);}assert.equal(await run('return s.logs[0].active'),false,'tronco cortado');
  await page.keyboard.down('a');for(let i=0;i<60;i++){if(await run('return s.player.x<2805'))break;await wait(50);}await page.keyboard.up('a');assert(await run('return s.player.x<2805&&Math.abs(s.player.body.bottom-460)<5'),'passagem liberada após o corte');
  await place(5230,582);assert(await run('return s.player.hp<100'),'serra causa dano e preserva o sistema de vida');
  assert.deepEqual(errors,[]);console.log('PASS plataformas por controles, baú elevado, corte de tronco e serra (posições iniciais isoladas).');
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
