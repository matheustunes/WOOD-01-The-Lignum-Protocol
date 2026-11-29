// Percurso de um encontro com cobertura no protótipo de ação. A preparação é
// controlada, mas o controlador posterior usa teclado, combate e física reais.
const {menuClick}=require('./menu-helper.cjs');
// Teste isolado de um encontro no trecho de serraria do protótipo Arcade.
// Apenas a posição inicial e o índice do encontro são preparados.
// Movimento, disparos, inimigos, dano, cobertura e barreira permanecem ativos.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // held registra teclas atualmente pressionadas; set evita repetir keydown ou
 // keyup e mantém o estado de entrada consistente entre iterações do controlador.
 const wait=ms=>page.waitForTimeout(ms), held=new Set();
 const set=async(k,on)=>{if(on&&!held.has(k)){held.add(k);await page.keyboard.down(k);}else if(!on&&held.has(k)){held.delete(k);await page.keyboard.up(k);}};
 // evaluate consulta a cena no navegador e devolve posição, vida, barreira,
 // inimigos e geometria próxima para orientar a próxima ação do controlador.
 const state=()=>page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('ArcadeScene'),p=s.player;return {x:p.x,y:p.y,feet:p.body.bottom,ground:p.body.blocked.down,blocked:p.body.blocked.right,facing:p.facing,hp:p.hp,wave:s.director.index,active:!!s.director.wave,barrier:s.director.barrier.body.enable,pending:s.director.pending,enemies:s.director.enemies.map(e=>({x:e.x,y:e.y,hp:e.hp,kind:e.kind})),roof:s.level.platforms.find(q=>p.x>=q.x-25&&p.x<=q.x+q.w+25),obstacle:s.level.covers.some(c=>c.x>p.x&&c.x-p.x<210)||s.level.saws.some(c=>c.x>p.x&&c.x-p.x<150)};});
 try{
  assert(process.env.WOOD_TEST_URL);await page.goto(process.env.WOOD_TEST_URL);await page.bringToFront();await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'PROTÓTIPO DE AÇÃO');await wait(650);
  // Prepara apenas a posição inicial e o índice da onda para isolar o encontro.
  await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('ArcadeScene');s.player.body.reset(5450,582);s.player.setVelocity(0);s.director.index=2;});
  // O limite de 45 s evita laço infinito. As flags registram se o atirador foi
  // encontrado e ferido e se a cobertura foi ultrapassada.
  const deadline=Date.now()+45000;let seenShooter=false,damagedShooter=false,crossed=false,lastJump=0;
  // A cada iteração, lê o estado e falha se WOOD morrer. A conclusão exige onda
  // avançada e cobertura atravessada; a barreira também precisa estar liberada.
  while(Date.now()<deadline){
    const p=await state();assert(p.hp>0,`WOOD morreu: ${JSON.stringify(p)}`);if(p.x>5870)crossed=true;
    const shooter=p.enemies.find(e=>e.kind==='shooter');if(shooter){seenShooter=true;if(shooter.hp<45)damagedShooter=true;}
    if(p.wave>=3&&crossed){assert(!p.barrier,'barreira permaneceu fechada');break;}
    // Prefere o atirador; na sua ausência, reduce escolhe o inimigo mais próximo.
    // A direção e a mira são calculadas a partir das diferenças de posição.
    const target=shooter||p.enemies.reduce((best,e)=>!best||Math.abs(e.x-p.x)<Math.abs(best.x-p.x)?e:best,null);let direction=0,up=false;
    if(target){const dx=target.x-p.x,dy=target.y-p.y;up=dy<-75;if(dy>65&&p.ground&&p.roof&&Math.abs(p.feet-p.roof.y)<5)direction=p.x<p.roof.x+p.roof.w/2?-1:1;else if(up&&p.ground&&p.roof&&p.feet>p.roof.y+20)direction=1;else if(!up&&p.obstacle&&dx>0)direction=1;else if(Math.abs(dx)>(up?55:240))direction=Math.sign(dx);else if(!up&&Math.sign(dx)!==p.facing)direction=Math.sign(dx);}
    else if(!crossed)direction=1;
    // Aplica direção, mira e disparo com eventos de teclado. Os saltos seguintes
    // consideram chão, obstáculo e intervalo desde o último salto.
    await set('a',direction<0);await set('d',direction>0);await set('i',up);await set('l',!!target);
    const now=Date.now();if(p.ground&&now-lastJump>800&&((direction>0&&(p.obstacle||p.blocked))||(up&&!p.roof&&target&&Math.abs(target.x-p.x)<600)||(target&&Math.abs(target.x-p.x)<260&&now-lastJump>2000&&!up))){await page.keyboard.press('Space',{delay:180});lastJump=now;}await wait(100);
  }
  // Solta teclas restantes e confirma que os eventos essenciais ocorreram;
  // errors vazio garante que nenhum erro de página foi coletado.
  for(const k of held)await page.keyboard.up(k);const end=await state();assert(end.wave>=3&&crossed&&seenShooter&&damagedShooter&&!end.barrier,JSON.stringify({end,crossed,seenShooter,damagedShooter}));assert.deepEqual(errors,[]);console.log('PASS cobertura: inimigo ferido, cobertura ultrapassada e barreira liberada; vida:',end.hp);
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
