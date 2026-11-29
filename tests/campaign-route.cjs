/* Controlador automatizado da campanha na floresta: percorre e combate usando
 * teclado e física, sem reposicionar personagem ou modificar inimigos e vida. */
const {menuClick}=require('./menu-helper.cjs');
// Travessia por entradas de controle, sem alterar vida, posições, inimigos ou temporizadores.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre Chrome sem janela e registra erros da página; o ambiente pode fornecer
 // caminhos de Playwright, Chrome e servidor para esta máquina.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // evaluate consulta o estado real dentro do navegador: posição, velocidade,
 // encontros, cobertura, baús, chefe e métricas que orientam as próximas teclas.
 const run=()=>page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('CampaignForestScene'),p=s.player;return {active:game.scene.isActive('CampaignForestScene'),finished:s.finished,hp:p?.hp,x:p?.x,y:p?.y,feet:p?.body?.bottom,vx:p?.body?.velocity.x,facing:p?.facing,ground:p?.body?.blocked.down,blocked:p?.body?.blocked.right,wave:s.director?.index,waveActive:Boolean(s.director?.wave),barrier:s.director?.barrier.body.enable,pending:s.director?.pending,enemies:s.director?.enemies.map(e=>({x:e.x,y:e.y,kind:e.kind})),boss:s.boss?.active?{x:s.boss.x,y:s.boss.y,hp:s.boss.hp,phase:s.boss.phase}:null,bossTrigger:s.level?.bossTrigger,roof:s.level?.platforms.find(q=>p.x>=q.x-25&&p.x<=q.x+q.w+25),obstacle:s.level?.covers.some(c=>c.x>p.x&&c.x-p.x<210)||s.level?.saws.some(c=>c.x>p.x&&c.x-p.x<150),chest:s.chests?.some(c=>!c.opened&&Math.abs(c.x-p.x)<55&&Math.abs(p.body.bottom-c.y)<60),opened:s.chests?.filter(c=>c.opened).map(c=>({x:c.x,reward:c.reward})),metrics:s.metrics};});
 // held registra teclas mantidas. set evita repetir keydown e libera uma tecla
 // quando a ação não for mais necessária, preservando entradas reais no jogo.
 const wait=ms=>page.waitForTimeout(ms),held=new Set();
 const set=async(k,on)=>{if(on&&!held.has(k)){held.add(k);await page.keyboard.down(k);}else if(!on&&held.has(k)){held.delete(k);await page.keyboard.up(k);}};
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.bringToFront();await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(400);await menuClick(page,'JOGAR');await wait(500);await page.keyboard.press('Escape');await wait(900);
  // O prazo máximo de 300000 ms evita teste infinito. Contadores registram
  // amostras de movimento, ondas vistas, máximo de inimigos e fases do chefe.
  const start=Date.now(),deadline=start+300000;let lastJump=0,lastChest=0,lastLog=0,lastSceneTime=-1,stalledSince=0,crossedCover=false,maxEnemies=0,previousSample=null,sampledStill=0,sampledMoving=0;const wavesSeen=new Set(),bossPhases=new Set();let lowHealthBoss=false;
  // A cada iteração, interrompe ao detectar erro ou fim da partida; a diferença
  // entre métricas consecutivas estima tempo parado e em deslocamento.
  while(Date.now()<deadline){
    if(errors.length)throw new Error(`Erro de navegador durante travessia: ${errors.join(' | ')}`);
    const p=await run();if(previousSample!==null){const dt=Math.max(0,p.metrics.elapsed-previousSample);if(p.ground&&Math.abs(p.vx)<=20)sampledStill+=dt;else sampledMoving+=dt;}previousSample=p.metrics.elapsed;
    if(!p.active||p.finished||p.hp<=0){console.log('END',p,'elapsed',Date.now()-start);break;}
    const now=Date.now();if(p.waveActive)wavesSeen.add(p.wave);maxEnemies=Math.max(maxEnemies,(p.enemies?.length||0)+(p.pending||0));if(p.x>5870)crossedCover=true;if(p.boss){bossPhases.add(p.boss.phase);if(p.boss.hp<=135)lowHealthBoss=true;}
    // Quando o relógio da cena não avança por mais de 1200 ms, tenta recuperar
    // foco da aba; isso não altera diretamente o estado ou as posições do jogo.
    if(p.metrics.elapsed===lastSceneTime){if(!stalledSince)stalledSince=now;if(now-stalledSince>1200){await page.bringToFront();await page.evaluate(()=>window.focus());stalledSince=now;}}else{lastSceneTime=p.metrics.elapsed;stalledSince=0;}
    if(now-lastLog>10000){console.log('PROGRESS',p);lastLog=now;}
    // Prioriza chefe, depois atirador e por fim o inimigo mais próximo; reduce
    // compara distâncias horizontais para escolher um alvo quando necessário.
    const enemies=p.enemies||[],target=p.boss||enemies.find(e=>e.kind==='shooter')||enemies.reduce((best,e)=>!best||Math.abs(e.x-p.x)<Math.abs(best.x-p.x)?e:best,null);
    // Define direção e mira de acordo com desnível, obstáculos e distância.
    // Estes valores são convertidos em teclas a seguir, não em velocidades diretas.
    let direction=0,up=false;
    if(target){const dx=target.x-p.x,dy=target.y-p.y;up=dy < -75;
      if(dy>65&&p.ground&&p.roof&&Math.abs(p.feet-p.roof.y)<5)direction=p.x<p.roof.x+p.roof.w/2?-1:1;
      else if(up&&p.ground&&p.roof&&p.feet>p.roof.y+20)direction=1;else if(!up&&p.obstacle&&dx>0)direction=1;else if(Math.abs(dx)>(up?55:240))direction=Math.sign(dx);else if(!up&&Math.sign(dx)!==p.facing)direction=Math.sign(dx);
    }
    else if(p.x<p.bossTrigger+150)direction=1;
    await set('a',direction<0);await set('d',direction>0);await set('i',up);await set('l',Boolean(target));
    // Interage com baús próximos e usa salto para superar bloqueios ou combater;
    // intervalos em milissegundos limitam repetição das entradas automatizadas.
    if(p.chest&&now-lastChest>1300){await page.keyboard.press('e',{delay:40});lastChest=now;}
    if(p.ground&&now-lastJump>800&&((direction>0&&(p.obstacle||p.blocked))||(up&&!p.roof&&target&&Math.abs(target.x-p.x)<600)||(target&&Math.abs(target.x-p.x)<260&&now-lastJump>2000&&!up))){await page.keyboard.press('Space',{delay:180});lastJump=now;}
    await wait(100);
  }
  // Libera teclas ainda pressionadas. As asserções exigem vitória com vida,
  // oito ondas, barreira liberada, máximo de três inimigos e fases observadas.
  for(const k of held)await page.keyboard.up(k);
  const final=await run();assert(final.finished&&final.hp>0,`travessia não concluída: ${JSON.stringify(final)}`);assert.equal(final.wave,8);assert(!final.barrier&&crossedCover&&maxEnemies<=3);assert(wavesSeen.size===8&&lowHealthBoss&&bossPhases.has('windup')&&bossPhases.has('recover'));assert.deepEqual(errors,[]);
  console.log('PASS travessia sem alteração de estado; duração real ms:',Date.now()-start,'métricas da cena ms:',final.metrics,'estimativa amostrada ms:',{parado:sampledStill,movendo:sampledMoving},'vida:',final.hp,'mortes: 0; encontros:',[...wavesSeen],'máximo observado:',maxEnemies,'baús:',final.opened,'fases:',[...bossPhases]);
 // O navegador é fechado mesmo em falha ou prazo excedido.
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

