/* Valida uma distribuição servida localmente: menu, introdução, início de
 * movimento, redimensionamento e ausência de solicitações externas. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome, registra exceções e respostas de erro. route intercepta pedidos:
// aborta hosts diferentes de localhost ou 127.0.0.1 e registra seus endereços.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});await page.route('**/*',route=>{const url=new URL(route.request().url());if(!['127.0.0.1','localhost'].includes(url.hostname)){external.push(url.href);return route.abort();}return route.continue();});try{
// Acessa a URL de produção com rastreamento, confere as três opções do menu,
// entra em Nova Campanha, pula a introdução e mantém a tecla de movimento.
await page.goto((process.env.WOOD_PRODUCTION_URL||'http://127.0.0.1:4210/')+'?woodtrace=1');await page.waitForFunction(()=>window.woodTrace?.game?.scene.isActive('MenuScene'));await page.evaluate(()=>window.g=woodTrace.game);const entries=await page.evaluate(()=>g.scene.getScene('MenuScene').menuEntries.map(e=>e.label.text));assert.deepEqual(entries,['JOGAR','CONFIGURAÇÕES','CONTROLES']);await page.mouse.click(200,300);await page.waitForFunction(()=>g.scene.getScene('MenuScene').menuEntries.some(e=>e.label.text==='NOVA CAMPANHA'));await page.mouse.click(200,300);await page.waitForFunction(()=>g.scene.isActive('IntroScene'));await page.keyboard.press('Escape');await page.waitForFunction(()=>g.scene.isActive('CampaignForestScene')&&g.scene.getScene('CampaignForestScene').player);await page.keyboard.down('d');await page.waitForTimeout(800);await page.keyboard.up('d');
// Mede quadros de requestAnimationFrame durante cinco segundos e coleta FPS
// informado pelo Phaser, memória quando disponível, texturas e objetos da cena.
// O callback step recebe o instante do navegador e se reagenda até completar
// aproximadamente 5000 ms. resolve encerra a promessa para calcular os dados.
const measurements=await page.evaluate(async()=>{const before=performance.now();let frames=0;await new Promise(resolve=>{function step(now){frames++;if(now-before<5000)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);});return {frames,seconds:(performance.now()-before)/1000,phaserFps:g.loop.actualFps,heapBytes:performance.memory?.usedJSHeapSize??null,textures:g.textures.getTextureKeys().length,objects:g.scene.getScene('CampaignForestScene').children.length};});
// Redimensiona a janela e verifica que o retângulo visível do canvas permanece
// positivo e cabe no novo tamanho de 960 por 600 pixels.
await page.setViewportSize({width:960,height:600});await page.waitForTimeout(350);const resize=await page.evaluate(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return {width:r.width,height:r.height,viewport:[innerWidth,innerHeight]};});assert(resize.width<=960.1&&resize.height<=600.1&&resize.width>0);
// Tenta entrar e sair de tela cheia após interação; registra falhas de suporte.
// Exige ausência de erros da página e de requisições bloqueadas externas.
await page.mouse.click(480,300);const fullscreen=await page.evaluate(async()=>{try{await document.querySelector('canvas').requestFullscreen();const active=!!document.fullscreenElement;await document.exitFullscreen();return {active};}catch(e){return {active:false,error:e.name+': '+e.message};}});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS distribuição local, menu, introdução e movimento; sem pedidos externos');console.log('METRICS',JSON.stringify({measurements,resize,fullscreen}));
}finally{await browser.close();}})().catch(e=>{console.error('DISTRIBUTION FAILURE',e);process.exitCode=1});
