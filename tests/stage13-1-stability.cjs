/* Isola o buffer de salto por observações de quadro e compara as texturas da
 * floresta original em quatro ciclos preparados de saída e reentrada. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const {menuClick}=require('./menu-helper.cjs');const assert=require('node:assert/strict');
// Abre Chrome, recolhe erros e define auxiliares para consultar cenas e código.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
const run=code=>page.evaluate(async code=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src);return new Function('game','s',code)(game,game.scene.getScene('GameScene'));},code);
const active=key=>page.waitForFunction(key=>window.testGame.scene.isActive(key),key);
// A cena histórica continua testável sem recolocar o atalho no menu público.
// Inicia a cena histórica diretamente em estado preparado e espera o corpo do
// jogador existir; não depende de um atalho no menu público.
const enter=async()=>{await page.evaluate(()=>{testGame.scene.stop('MenuScene');testGame.scene.start('GameScene',{fromIntro:true});});await active('GameScene');await page.waitForFunction(()=>!!window.testGame.scene.getScene('GameScene').player?.body);await page.waitForTimeout(250);};
// A primeira entrada registra as chaves de textura que servirão de referência.
try{await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.testGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await active('MenuScene');await enter();const baseline=await run('return game.textures.getTextureKeys().sort()');
// Prepara uma queda com dois saltos consumidos e acompanha postupdate. Quando
// o jogador está perto do chão e descendo, envia keydown de salto; resolve quando
// a velocidade indica nova subida. Um temporizador encerra o teste se não ocorrer.
const buffer=await page.evaluate(async()=>{const {game}=await import(document.querySelector('script[src*="/src/main.js"]').src),s=game.scene.getScene('GameScene'),p=s.player;
 p.motor.reset();p.body.reset(200,1010);p.setVelocity(0).setAccelerationX(0);p.jumps=2;p.setVelocityY(350);
 return await new Promise((resolve,reject)=>{let sent=false,start=0;const frames=[];const timeout=setTimeout(()=>{s.events.off('postupdate',step);reject(new Error('buffer timeout'));},6000);
 // step é o callback do evento postupdate: registra o relógio, a distância ao
 // solo, a velocidade, o contato e o prazo do salto pendente em cada passo.
 // Os dados mais recentes ajudam a diagnosticar uma falha de temporização.
 function step(){const gap=1100-p.body.bottom;frames.push({now:p.now,gap,vy:p.body.velocity.y,ground:p.body.blocked.down,pending:p.motor.jumpPendingUntil});
 if(!sent&&gap>5&&gap<25&&p.body.velocity.y>0&&!p.body.blocked.down){sent=true;start=p.now;window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));}
 if(sent&&p.body.velocity.y< -100){window.dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space',keyCode:32,which:32,bubbles:true}));clearTimeout(timeout);s.events.off('postupdate',step);resolve({start,end:p.now,frames:frames.slice(-12)});}}
 s.events.on('postupdate',step);});});assert(buffer.end-buffer.start<=120,JSON.stringify(buffer));console.log('BUFFER',JSON.stringify(buffer));
// Repete pausa, retorno e entrada quatro vezes. Compara a quantidade total e
// exige que as texturas compartilhadas da referência permaneçam disponíveis.
for(let i=0;i<4;i++){await page.keyboard.press('Escape');await active('PauseScene');await page.mouse.click(640,420);await active('MenuScene');await enter();const keys=await run('return game.textures.getTextureKeys().sort()');console.log('TEXTURES cycle',i+1,'count',keys.length);assert.equal(keys.length,baseline.length,'texturas temporárias devem ser liberadas');for(const key of baseline.filter(k=>!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(k)))assert(keys.includes(key),'textura compartilhada ausente: '+key);}
assert.deepEqual(errors,[]);console.log('PASS buffer por quadros e estabilidade de texturas em quatro ciclos');
}catch(e){console.error('STABILITY FAILURE',e,await page.evaluate(()=>({canvases:document.querySelectorAll('canvas').length,trace:window.woodTrace?.read(),errors:performance.getEntriesByType('navigation').map(x=>x.name)})).catch(()=>null));throw e;}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
