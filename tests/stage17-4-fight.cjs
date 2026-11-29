/* Exercita o combate ao chefe final por entradas de teclado após preparar a
 * arena. O controlador tenta esquivar, manter disparo e concluir a campanha. */
// Arena preparada; após a configuração inicial, apenas entradas reais de teclado são usadas.
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');const assert=require('node:assert/strict');
// Abre Chrome e guarda as teclas mantidas em um Set. A função set evita
// enviar keydown ou keyup repetidos quando o estado da tecla não mudou.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true}),page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],held=new Set();page.on('pageerror',e=>errors.push(e.message));const set=async(k,on)=>{if(on&&!held.has(k)){held.add(k);await page.keyboard.down(k);}else if(!on&&held.has(k)){held.delete(k);await page.keyboard.up(k);}};try{
// Abre o jogo, inicia o núcleo e prepara o avanço das ondas e a posição do
// jogador para aguardar a criação do chefe sem percorrer a fase inteira.
await page.goto(process.env.WOOD_TEST_URL);await page.evaluate(async()=>window.g=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game);await page.waitForFunction(()=>g.scene.isActive('MenuScene'));await page.evaluate(()=>{g.scene.stop('MenuScene');g.scene.start('CoreScene',{demo:false});});await page.waitForFunction(()=>g.scene.isActive('CoreScene')&&!!g.scene.getScene('CoreScene').director);await page.evaluate(()=>{const s=g.scene.getScene('CoreScene');s.director.index=s.level.waves.length;s.director.wave=null;s.player.body.reset(17500,570);s.player.setVelocity(0);});await page.waitForFunction(()=>!!g.scene.getScene('CoreScene').boss);const start=Date.now(),stages=new Set(),patterns=new Set();let jumped=false,lastPhase='';await set('l',true);
// Por até 90 segundos, lê a fase, o padrão, os prazos e as posições atuais.
// Sets registram fases e padrões observados; a derrota interrompe com erro.
while(Date.now()-start<90000){const p=await page.evaluate(()=>{const s=g.scene.getScene('CoreScene'),b=s.boss,p=s.player;return {finished:s.finished,hp:p.hp,x:p.x,facing:p.facing,stage:b?.stage,phase:b?.phase,pattern:b?.pattern,mark:b?.markX,elapsed:b?s.time.now-b.strikeAt:0,bossHp:b?.hp};});if(p.finished){assert(p.hp>0,'derrota');break;}if(p.hp<=0)throw Error(`jogador derrotado: ${JSON.stringify(p)}`);if(!p.stage){await page.waitForTimeout(50);continue;}stages.add(p.stage);patterns.add(`${p.stage}-${p.pattern}`);const state=`${p.stage}-${p.pattern}-${p.phase}`;if(state!==lastPhase){console.log('STATE',JSON.stringify(p));lastPhase=state;if(p.phase==='windup')jumped=false;}
// Durante a preparação, escolhe afastamento conforme fase, padrão e marca
// de ataque. Fora dessas condições, reposiciona a orientação para disparar.
let left=false,right=false;if(p.phase==='windup'){if(p.stage===2&&p.pattern===0&&p.x<p.mark+270)right=true;if(p.stage===3&&p.pattern===0&&p.x>p.mark-270)left=true;if(p.stage===3&&p.pattern===1&&p.x>17100)left=true;if((p.stage===1&&p.pattern===1||p.stage===3&&p.pattern===2)&&Math.abs(p.x-p.mark)<180)left=true;}
// Aplica as teclas escolhidas. Em um padrão específico, salta durante a
// execução e libera o salto após o tempo indicado; aguarda 60 ms por ciclo.
if(!left&&!right&&p.facing<0)right=true;await set('a',left);await set('d',right);if(p.stage===1&&p.pattern===0&&p.phase==='strike'&&!jumped&&p.elapsed>=150){await set('Space',true);jumped=true;}if(held.has('Space')&&p.elapsed>600)await set('Space',false);await page.waitForTimeout(60);}
// Libera teclas, verifica vitória com HP positivo, status salvo e as três
// fases observadas. finally também libera teclas se ocorrer uma falha.
for(const k of [...held])await set(k,false);const outcome=await page.evaluate(()=>{const s=g.scene.getScene('CoreScene');return {finished:s.finished,hp:s.player.hp,save:JSON.parse(localStorage.getItem('wood01.campaign.v1')||'null')};});assert(outcome.finished&&outcome.hp>0,JSON.stringify(outcome));assert.equal(outcome.save.status,'victory');assert.deepEqual([...stages],[1,2,3]);assert.deepEqual(errors,[]);console.log('PASS derrota de NEXUS com teclado em arena preparada',JSON.stringify({elapsedMs:Date.now()-start,hp:outcome.hp,stages:[...stages],patterns:[...patterns]}));
}finally{for(const k of [...held])await set(k,false).catch(()=>{});await browser.close();}})().catch(e=>{console.error('FIGHT FAILURE',e);process.exitCode=1});
