// Controlador automatizado da travessia do protótipo: usa eventos de teclado e
// lê o estado para decidir ações, sem reposicionar ou modificar vida e inimigos.
const {menuClick}=require('./menu-helper.cjs');
// Travessia por entradas de controle, sem alterar vida, posições, inimigos ou temporizadores.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 // Abre Chrome automatizado e coleta erros de página e console.
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // Consulta no navegador jogador, encontros, chefe, geometria, baús e métricas.
 // A estrutura retornada é uma amostra para o controlador no processo Node.
 const run=()=>page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('ArcadeScene'),p=s.player;return {active:game.scene.isActive('ArcadeScene'),finished:s.finished,hp:p?.hp,x:p?.x,y:p?.y,feet:p?.body?.bottom,vx:p?.body?.velocity.x,facing:p?.facing,ground:p?.body?.blocked.down,blocked:p?.body?.blocked.right,wave:s.director?.index,waveActive:Boolean(s.director?.wave),barrier:s.director?.barrier.body.enable,pending:s.director?.pending,enemies:s.director?.enemies.map(e=>({x:e.x,y:e.y,kind:e.kind})),boss:s.boss?.active?{x:s.boss.x,y:s.boss.y,hp:s.boss.hp,phase:s.boss.phase}:null,bossTrigger:s.level?.bossTrigger,roof:s.level?.platforms.find(q=>p.x>=q.x-25&&p.x<=q.x+q.w+25),obstacle:s.level?.covers.some(c=>c.x>p.x&&c.x-p.x<210)||s.level?.saws.some(c=>c.x>p.x&&c.x-p.x<150),chest:s.chests?.some(c=>!c.opened&&Math.abs(c.x-p.x)<55&&Math.abs(p.body.bottom-c.y)<60),opened:s.chests?.filter(c=>c.opened).map(c=>({x:c.x,reward:c.reward})),metrics:s.metrics};});
 // held acompanha teclas mantidas; set envia apenas mudanças de estado para
 // evitar pressionamentos ou liberações redundantes entre amostras.
 const wait=ms=>page.waitForTimeout(ms),held=new Set();
 const set=async(k,on)=>{if(on&&!held.has(k)){held.add(k);await page.keyboard.down(k);}else if(!on&&held.has(k)){held.delete(k);await page.keyboard.up(k);}};
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.bringToFront();await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(600);
  // Define limite de 180 s e contadores de progresso, ondas, fases do chefe e
  // amostragem. Os valores temporais do controlador são em milissegundos.
  const start=Date.now(),deadline=start+180000;let lastJump=0,lastChest=0,lastLog=0,lastSceneTime=-1,stalledSince=0,crossedCover=false,maxEnemies=0,previousSample=null,sampledStill=0,sampledMoving=0;const wavesSeen=new Set(),bossPhases=new Set();let lowHealthBoss=false;
  // A cada iteração, aborta em erro e acumula tempo parado ou em movimento a
  // partir do relógio da cena. Encerra em derrota, saída da cena ou conclusão.
  while(Date.now()<deadline){
    if(errors.length)throw new Error(`Erro de navegador durante travessia: ${errors.join(' | ')}`);
    const p=await run();if(previousSample!==null){const dt=Math.max(0,p.metrics.elapsed-previousSample);if(p.ground&&Math.abs(p.vx)<=20)sampledStill+=dt;else sampledMoving+=dt;}previousSample=p.metrics.elapsed;
    if(!p.active||p.finished||p.hp<=0){console.log('END',p,'elapsed',Date.now()-start);break;}
    // Registra ondas e máximo de inimigos; as flags guardam passagem pela
    // cobertura e observação da fase de pouca vida do chefe.
    const now=Date.now();if(p.waveActive)wavesSeen.add(p.wave);maxEnemies=Math.max(maxEnemies,(p.enemies?.length||0)+(p.pending||0));if(p.x>5870)crossedCover=true;if(p.boss){bossPhases.add(p.boss.phase);if(p.boss.hp<=135)lowHealthBoss=true;}
    // Se o tempo da cena não avançar por 1200 ms, tenta devolver foco à página.
    // Isso não altera a física, a vida nem o estado interno da partida.
    if(p.metrics.elapsed===lastSceneTime){if(!stalledSince)stalledSince=now;if(now-stalledSince>1200){await page.bringToFront();await page.evaluate(()=>window.focus());stalledSince=now;}}else{lastSceneTime=p.metrics.elapsed;stalledSince=0;}
    if(now-lastLog>10000){console.log('PROGRESS',p);lastLog=now;}
    // Escolhe chefe, atirador ou inimigo mais próximo como alvo. A direção e a
    // mira são calculadas por diferenças de posição e obstáculos observados.
    const enemies=p.enemies||[],target=p.boss||enemies.find(e=>e.kind==='shooter')||enemies.reduce((best,e)=>!best||Math.abs(e.x-p.x)<Math.abs(best.x-p.x)?e:best,null);
    let direction=0,up=false;
    if(target){const dx=target.x-p.x,dy=target.y-p.y;up=dy < -75;
      if(dy>65&&p.ground&&p.roof&&Math.abs(p.feet-p.roof.y)<5)direction=p.x<p.roof.x+p.roof.w/2?-1:1;
      else if(up&&p.ground&&p.roof&&p.feet>p.roof.y+20)direction=1;else if(!up&&p.obstacle&&dx>0)direction=1;else if(Math.abs(dx)>(up?55:240))direction=Math.sign(dx);else if(!up&&Math.sign(dx)!==p.facing)direction=Math.sign(dx);
    }
    else if(p.x<p.bossTrigger+150)direction=1;
    // Aplica ações de teclado; interage com baú próximo e salta conforme chão,
    // obstáculo e intervalo desde o último salto. Cada iteração aguarda 100 ms.
    await set('a',direction<0);await set('d',direction>0);await set('i',up);await set('l',Boolean(target));
    if(p.chest&&now-lastChest>1300){await page.keyboard.press('e',{delay:40});lastChest=now;}
    if(p.ground&&now-lastJump>800&&((direction>0&&(p.obstacle||p.blocked))||(up&&!p.roof&&target&&Math.abs(target.x-p.x)<600)||(target&&Math.abs(target.x-p.x)<260&&now-lastJump>2000&&!up))){await page.keyboard.press('Space',{delay:180});lastJump=now;}
    await wait(100);
  }
  // Libera teclas e exige vitória com vida positiva, cinco ondas, cobertura,
  // limite de inimigos e estados do chefe observados, além de ausência de erros.
  for(const k of held)await page.keyboard.up(k);
  const final=await run();assert(final.finished&&final.hp>0,`travessia não concluída: ${JSON.stringify(final)}`);assert.equal(final.wave,5);assert(!final.barrier&&crossedCover&&maxEnemies<=3);assert(wavesSeen.size===5&&lowHealthBoss&&bossPhases.has('windup')&&bossPhases.has('recover'));assert.deepEqual(errors,[]);
  console.log('PASS travessia sem alteração de estado; duração real ms:',Date.now()-start,'métricas da cena ms:',final.metrics,'estimativa amostrada ms:',{parado:sampledStill,movendo:sampledMoving},'vida:',final.hp,'mortes: 0; encontros:',[...wavesSeen],'máximo observado:',maxEnemies,'baús:',final.opened,'fases:',[...bossPhases]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
