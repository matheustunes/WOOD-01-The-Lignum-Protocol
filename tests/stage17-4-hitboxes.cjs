/* Testa o dano dos nove padrões do chefe final em posições e estados
 * preparados; não comprova sozinho a possibilidade de esquiva. */
// O estado preparado isola o dano real de cada ataque; avisos e esquivas são testados separadamente.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Cria o navegador automatizado e armazena exceções de página.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];page.on('pageerror',e=>errors.push(e.message));try{
// Abre o jogo e prepara CoreScene após o menu, avançando o índice de ondas
// e posicionando o jogador para que o chefe seja criado.
await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));await page.evaluate(()=>{g.scene.stop('MenuScene');g.scene.start('CoreScene',{demo:true});});await page.waitForFunction(()=>g.scene.isActive('CoreScene')&&!!g.scene.getScene('CoreScene').director);await page.evaluate(()=>{const s=g.scene.getScene('CoreScene');s.director.index=s.level.waves.length;s.player.body.reset(17500,570);});await page.waitForFunction(()=>!!g.scene.getScene('CoreScene').boss);
// Os dois laços percorrem três fases e três padrões por fase. Em cada caso,
// limpa projéteis, prepara vida e posição e inicia o golpe no relógio da cena.
// Aguarda dano e exige HP entre 80 e 99, verificando os limites esperados.
for(let stage=1;stage<=3;stage++)for(let pattern=0;pattern<3;pattern++){await page.evaluate(({stage,pattern})=>{const s=g.scene.getScene('CoreScene'),p=s.player,b=s.boss;for(const q of s.plasma.hostile.getChildren())if(q.active)s.plasma.recycle(q);p.motor.reset();p.body.reset(17450,570);p.setVelocity(0);p.hp=100;p.invulnerableUntil=0;p.hurtUntil=0;b.stage=stage;b.pattern=pattern;b.markX=17450;b.beginStrike(s.time.now);},{stage,pattern});await page.waitForFunction(()=>g.scene.getScene('CoreScene').player.hp<100,null,{timeout:4500});const hp=await page.evaluate(()=>g.scene.getScene('CoreScene').player.hp);assert(hp<100&&hp>=80,`stage ${stage} pattern ${pattern}: hp ${hp}`);console.log(`PASS dano fase ${stage} padrão ${pattern}: HP ${hp}`);}
assert.deepEqual(errors,[]);console.log('PASS nove ataques causam dano quando atingem o jogador');}finally{await browser.close();}})().catch(e=>{console.error('HITBOX FAILURE',e);process.exitCode=1});
