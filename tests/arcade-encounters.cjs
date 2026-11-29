// Testa ondas e arquétipos do protótipo. Posições e dano são preparados para
// isolar encontros; não representa uma campanha completa jogada sem intervenção.
const {menuClick}=require('./menu-helper.cjs');
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre Chrome automatizado; erros da página são coletados para a asserção final.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 // evaluate executa na página e retorna ao Node; game.scene.getScene acessa a
 // cena Arcade ativa para preparar estados e consultar o diretor de encontros.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','arg',code)(game.scene.getScene('ArcadeScene'),arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms);
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(650);
  // Movimento real de teclado aciona a primeira onda. O teste observa um
  // perseguidor e compara sua posição em dois instantes para verificar perseguição.
  await page.keyboard.down('d');await wait(1050);await page.keyboard.up('d');await wait(1300);
  let first=await run('return s.director.enemies.map(e=>({kind:e.kind,x:e.x,phase:e.phase}))');assert(first.some(e=>e.kind==='chaser'),JSON.stringify(first));
  const x=first.find(e=>e.kind==='chaser').x;await wait(600);assert(await run('return s.director.enemies.some(e=>e.kind==="chaser"&&e.x<arg)',x),'perseguição');
  // Coloca o jogador perto da barreira e segura direita; exige que o corpo
  // permaneça antes dela enquanto o encontro estiver em andamento.
  await run('s.player.body.reset(s.director.barrier.x-70,582);s.player.setVelocity(0)');await page.keyboard.down('d');await wait(650);await page.keyboard.up('d');assert(await run('return s.director.barrier.body.enable&&s.player.body.right<=s.director.barrier.body.left+2'),'barreira deve conter o jogador durante o encontro');
  // Set evita repetir tipos observados; max registra o maior total de inimigos
  // ativos mais criações pendentes, e as flags indicam verificações concluídas.
  const seen=new Set();let max=0,shotTested=false,armorTested=false;
  // Percorre cinco ondas com posições iniciais preparadas. O prazo de cada
  // laço evita espera infinita caso o diretor não encerre o encontro.
  for(let wave=0;wave<5;wave++){
    await run('s.player.body.reset(arg,582);s.player.setVelocity(0)',[500,2450,4800,7250,9600][wave]);
    const deadline=Date.now()+35000;
    while(Date.now()<deadline){
      const snapshot=await run('return {index:s.director.index,enemies:s.director.enemies.map(e=>({kind:e.kind,phase:e.phase})),pending:s.director.pending}');
      max=Math.max(max,snapshot.enemies.length+snapshot.pending);snapshot.enemies.forEach(e=>seen.add(e.kind));
      if(snapshot.index>wave)break;
      // Para drone ou atirador, aguarda até 6 s um projétil hostil real.
      if(!shotTested&&snapshot.enemies.some(e=>e.kind==='drone'||e.kind==='shooter')){
        const attackDeadline=Date.now()+6000;while(Date.now()<attackDeadline&&!await run('return s.plasma.hostile.countActive(true)>0'))await wait(100);
        assert(await run('return s.plasma.hostile.countActive(true)>0'),'tiro inimigo');shotTested=true;
      }
      // Compara dano do blindado em perseguição e recuperação: espera 3 e 10
      // pontos após aplicar o mesmo valor de entrada em cada estado preparado.
      if(!armorTested&&snapshot.enemies.some(e=>e.kind==='armored')){
        const damage=await run('const e=s.director.enemies.find(e=>e.kind==="armored"),hp=e.hp;e.phase="chase";e.takeDamage(10);const protectedHp=e.hp;e.phase="recover";e.takeDamage(10);return [hp-protectedHp,protectedHp-e.hp]');
        assert.deepEqual(damage,[3,10]);armorTested=true;
      }
      // Dano preparado elimina os inimigos para isolar a conclusão da onda;
      // portanto, este trecho não mede a dificuldade de uma luta real.
      await run('for(const e of s.director.enemies){e.phase="recover";e.takeDamage(999)}');await wait(180);
    }
    const after=await run('return {index:s.director.index,wave:!!s.director.wave,spawned:s.director.spawned,pending:s.director.pending,x:s.player.x,gate:s.director.barrier.body.enable}');assert(after.index>wave,'encontro não encerrou: '+wave+' '+JSON.stringify(after));assert.equal(after.gate,false,'barreira deve abrir ao encerrar');
  }
  // Confere limite simultâneo, disparo, armadura, cinco tipos e ausência de erros.
  assert(max<=3&&shotTested&&armorTested);for(const type of ['chaser','jumper','drone','shooter','armored'])assert(seen.has(type),'tipo ausente: '+type);
  assert.deepEqual(errors,[]);console.log('PASS encontros finitos:',[...seen], 'máximo ativo/pendente:',max);
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
