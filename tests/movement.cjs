/* Testa movimento, colisões, combo e estabilidade de recursos da floresta
 * original no navegador. Algumas posições e obstáculos são preparados para
 * isolar cenários; os comandos de movimento e ataque usam o teclado. */
﻿const {menuClick}=require('./menu-helper.cjs');
const{chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH || '../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome sem interface. pageerror e mensagens de console são guardados
// para diagnosticar falhas; o navegador é aberto com viewport de 1280 por 720.
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 // run executa um trecho de teste na página com a cena e o jogo. wait aguarda
 // milissegundos, key simula uma tecla e place prepara a posição e zera movimento.
 const run=(code,arg)=>page.evaluate(async({code,arg})=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('s','game','arg',code)(game.scene.getScene('GameScene'),game,arg);},{code,arg});
 const wait=ms=>page.waitForTimeout(ms),key=(k,delay=55)=>page.keyboard.press(k,{delay});
 const place=async(x,y)=>{await run('s.player.motor.reset();s.player.body.reset(arg.x,arg.y);s.player.setVelocity(0);s.player.setAccelerationX(0);',{x,y});await wait(180);};
 // state lê coordenadas, velocidades, estado e dimensões físicas; não altera
 // o jogador. play navega até a floresta original pela interface disponível.
 const state=()=>run('return {x:s.player.x,y:s.player.y,vy:s.player.body.velocity.y,vx:s.player.body.velocity.x,state:s.player.state,jumps:s.player.jumps,height:s.player.body.height,dash:s.player.motor.dashing,now:s.player.now};');
 const play=async()=>{await menuClick(page,'VERSÕES DE TESTE');await menuClick(page,'FLORESTA ORIGINAL');await wait(400);await key('Escape');await wait(650);};
 // stats conta texturas, animações, listeners e corpos para comparar reinícios.
 const stats=()=>run('return [game.textures.getTextureKeys().length,Object.keys(game.anims.anims.entries).length,s.physics.world.listenerCount("worldstep"),s.player.visual.sprite.listenerCount("animationcomplete"),s.physics.world.staticBodies.size,s.physics.world.bodies.size];');
 // Exige a URL Vite real, abre o menu, entra na floresta e registra a referência
 // inicial de recursos e as chaves de textura para diagnosticar diferenças.
 try{
  assert(process.env.WOOD_TEST_URL, 'Defina WOOD_TEST_URL para a URL informada pelo Vite');await page.goto(process.env.WOOD_TEST_URL);await page.waitForFunction(async()=>(await import(document.querySelector('script[src*="/src/main.js"]').src)).game.scene.isActive('MenuScene'));await wait(200);await play();const initial=await stats();const textureKeys=await run('return game.textures.getTextureKeys()');
  // Acelera à direita, inverte para esquerda e aguarda o estado de frenagem;
  // a velocidade posterior negativa confirma a troca efetiva de direção.
  await page.keyboard.down('d');await wait(300);assert((await state()).vx>200);await page.keyboard.up('d');await page.keyboard.down('a');await page.waitForFunction(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('GameScene').player.state==='BRAKE';},null,{timeout:2000});await wait(200);assert((await state()).vx<0);await page.keyboard.up('a');await wait(250);
  // A comparação de altura usa a posição preparada x=300; o cenário seguinte
  // usa x=200 para verificar a contagem de dois saltos e o dash.
  // apex recebe em milissegundos quanto tempo o salto fica pressionado. Uma
  // promessa amostra y em requestAnimationFrame, libera a tecla no prazo e
  // retorna a menor coordenada y depois do pouso; watchdog limita a espera.
  async function apex(heldMs){await place(300,1062);await page.keyboard.down('Space');const low=await page.evaluate(async heldMs=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),p=game.scene.getScene('GameScene').player;const start=p.now;let minimum=p.y,released=false;return await new Promise((resolve,reject)=>{const watchdog=setTimeout(()=>reject(new Error('salto sem conclusão')),5000);function frame(){minimum=Math.min(minimum,p.y);if(!released&&p.now-start>=heldMs){window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));released=true;}if(released&&p.now-start>300&&p.body.blocked.down){clearTimeout(watchdog);resolve(minimum);}else requestAnimationFrame(frame);}requestAnimationFrame(frame);});},heldMs);await page.keyboard.up('Space');await wait(200);return low;}
  // Em coordenadas de tela, y menor significa salto mais alto. Compara um
  // toque curto com outro longo e exige diferença de pelo menos 35 pixels.
  const short=await apex(40),high=await apex(280);assert(high<short-35,JSON.stringify({short,high}));
  // Prepara solo, executa dois saltos e confirma a contagem; depois aciona K
  // e espera o início e o término do dash sem supor uma duração fixa de quadro.
  await place(200,1062);await key('Space',180);await key('w',180);assert.equal((await state()).jumps,2);await page.keyboard.down('k');await page.waitForFunction(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('GameScene').player.motor.dashing;});await page.keyboard.up('k');await page.waitForFunction(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return !game.scene.getScene('GameScene').player.motor.dashing;});await wait(900);
  // Coyote: correr até sair da borda; primeira tecla ainda é salto terrestre.
  // Corre para fora da borda e envia salto logo após perder contato com o chão.
  // A promessa espera o consumo da entrada e confirma que conta como primeiro
  // salto com velocidade vertical negativa, dentro da janela de coyote time.
  await place(760,1062);await page.keyboard.down('d');const coyote=await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),p=game.scene.getScene('GameScene').player;return await new Promise((resolve,reject)=>{let sent=false;const watchdog=setTimeout(()=>reject(new Error('coyote sem conclusão')),5000);function frame(){if(!sent&&p.x>780&&!p.body.blocked.down){window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));sent=true;}else if(sent&&p.jumps>0){window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));clearTimeout(watchdog);resolve({jumps:p.jumps,vy:p.body.velocity.y});return;}requestAnimationFrame(frame);}requestAnimationFrame(frame);});});assert.equal(coyote.jumps,1);assert(coyote.vy<0);await page.keyboard.up('d');await wait(900);
  // Buffer com dois saltos já consumidos, antes de aterrissar.
  // Inicia queda com dois saltos consumidos e envia o comando quando faltam
  // entre 5 e 25 pixels para o solo. O evento postupdate observa o corpo e
  // confirma nova subida em até 120 ms; o temporizador evita espera infinita.
  await place(200,1010);const buffered=await page.evaluate(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('GameScene'),p=s.player;p.motor.reset();p.body.reset(200,1010);p.setVelocity(0,350);p.jumps=2;
    // A função step, definida dentro da promessa, é chamada no evento
    // postupdate do Phaser. Ela calcula a distância entre o pé e o solo em
    // cada passo, envia a tecla uma vez e encerra ao detectar subida; remover
    // o listener e limpar o temporizador evita observações após a conclusão.
    return await new Promise((resolve,reject)=>{let sent=false,start=0;const timer=setTimeout(()=>{s.events.off('postupdate',step);reject(new Error('buffer sem pouso'));},5000);function step(){const gap=1100-p.body.bottom;if(!sent&&gap>5&&gap<25&&p.body.velocity.y>0&&!p.body.blocked.down){sent=true;start=p.now;window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));}if(sent&&p.body.velocity.y< -100){window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));clearTimeout(timer);s.events.off('postupdate',step);resolve({elapsed:p.now-start,vy:p.body.velocity.y});}}s.events.on('postupdate',step);});});assert(buffered.elapsed<=120&&buffered.vy<0,'buffer deve lançar no pouso dentro de 120 ms');await wait(900);
  // Verifica colisão do dash com o tronco e recusa de novo dash no cooldown.
  await place(350,1062);await key('k');await wait(180);assert((await state()).x<=383,'dash não atravessa tronco');await key('k');assert(!(await state()).dash,'cooldown');
  // Aguarda o cooldown, inicia dash por Shift e pausa. As amostras antes e
  // depois devem coincidir enquanto a cena está pausada.
  await place(200,1062);await page.waitForFunction(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src),p=game.scene.getScene('GameScene').player;return p.now>=p.motor.dashReadyAt;});await page.keyboard.down('Shift');await page.waitForFunction(async()=>{const{game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return game.scene.getScene('GameScene').player.motor.dashing;});await page.keyboard.up('Shift');await key('Escape');const frozen=await state();await wait(350);assert.deepEqual(await state(),frozen);await key('Escape');await wait(200);
  // Teto de teste temporário: apenas na verificação, não adiciona cenário ao projeto.
  // Um teto temporário é criado apenas nesta cena de teste. O deslize deve
  // manter o corpo baixo sob o teto e recuperar a altura após sair dele.
  await place(60,1062);await run('s.testCeiling=s.add.rectangle(205,1049,230,26,0x374b55);s.physics.add.existing(s.testCeiling,true);s.testCollider=s.physics.add.collider(s.player,s.testCeiling);');
  await page.keyboard.down('s');await page.keyboard.down('d');await wait(350);await page.keyboard.up('d');await page.keyboard.up('s');await wait(200);assert.equal((await state()).height,38);assert.equal(await run('return s.player.motor.canStand()'),false);assert(await run('return Math.abs(s.player.body.bottom-1100)<2'));
  await page.screenshot({path:'.verification/slide-tunnel.png'});
  await page.keyboard.down('d');await wait(650);await page.keyboard.up('d');await wait(200);assert.equal((await state()).height,76);assert(await run('return Math.abs(s.player.body.bottom-1100)<2'));
  await run('s.testCollider.destroy();s.testCeiling.destroy();');
  // Parede alta temporária para wall slide/jump e ataque aéreo.
  // Uma parede estática temporária permite testar deslizamento vertical,
  // impulso de salto afastando-se da parede e ataque durante o movimento.
  await place(690,860);await run('s.wall=s.add.rectangle(740,875,30,450,0x495a62);s.physics.add.existing(s.wall,true);s.wallCollider=s.physics.add.collider(s.player,s.wall);s.player.jumps=2;s.player.setVelocityY(300);');
  await page.keyboard.down('d');await wait(250);assert.equal((await state()).state,'WALL_SLIDE');assert((await state()).vy<=110.1);
  await key('Space',140);assert((await state()).vx<0);assert((await state()).vy<0);await key('j');assert((await state()).state.startsWith('ATTACK_'));await page.keyboard.up('d');await wait(400);await run('s.wallCollider.destroy();s.wall.destroy();');
  // Prepara o alvo e intercepta takeDamage apenas para registrar os danos.
  // worldstep coleta quadro lógico e estado da hitbox em cada passo físico.
  await place(450,1062);await run('s.dummy.hp=500;s.player.facing=1;s.samples=[];s.hits=[];const old=s.dummy.takeDamage.bind(s.dummy);s.dummy.takeDamage=damage=>{s.hits.push(damage);old(damage);};s.sample=()=>s.samples.push({index:s.player.combo.index,frame:s.player.visual.controller.frameIndex,active:s.player.attackBox.body.enable});s.physics.world.on("worldstep",s.sample);');
  await key('j');await wait(100);await key('j');await wait(180);await key('j');await wait(600);await run('s.physics.world.off("worldstep",s.sample)');
  // Os três golpes devem causar 20, 24 e 32; quando a hitbox está ativa, o
  // quadro visual observado deve pertencer à janela esperada para este teste.
  assert.deepEqual(await run('return s.hits'),[20,24,32]);assert(await run('return s.samples.filter(f=>f.active).every(f=>[2,3].includes(f.frame))'));
  await page.screenshot({path:'.verification/combo-game.png'});
  // Dano interrompe o combo e muda o estado para HURT.
  await wait(400);await key('j');await run('s.player.takeDamage(12,1,true)');await wait(60);assert.equal((await state()).state,'HURT');assert.equal(await run('return s.player.combo.active'),false);await wait(400);
  // Dano letal durante o dash deve encerrar o movimento e abrir GameOverScene.
  await place(200,1062);await key('k',20);await run('s.player.takeDamage(999,0,true)');await wait(80);assert.equal((await state()).state,'DEATH');assert.equal(await run('return s.player.motor.dashing'),false);await wait(800);assert(await run('return game.scene.isActive("GameOverScene")'));
  // Reinicia pela interface e compara recursos com a referência inicial.
  await page.mouse.click(640,380,{delay:50});await wait(650);const after=await stats();if(after[0]!==initial[0])console.log('Novas texturas:',(await run('return game.textures.getTextureKeys()')).filter(k=>!textureKeys.includes(k)));assert.deepEqual(after,initial);
  // Repete três saídas e reentradas para detectar acúmulo ou perda de recursos.
  // finally sempre fecha o navegador; catch devolve código de erro ao processo.
  for(let i=0;i<3;i++){await key('Escape');await page.mouse.click(640,420,{delay:50});await wait(180);await play();const current=await stats();if(current[0]!==initial[0])console.log('Novas texturas após retornar ao menu:',(await run('return game.textures.getTextureKeys()')).filter(k=>!textureKeys.includes(k)));assert.deepEqual(current,initial);}
  assert.deepEqual(errors,[]);console.log('PASS 07: responsive reversal/brake, variable jump, coyote, buffer, double jump/dash, wall collision/cooldown, pause dash, safe slide clearance, wall slide/jump + attack, combo damages/frame windows, hurt interrupt, death/retry, three stable restarts.',initial);
 }finally{console.log('errors',errors);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});


