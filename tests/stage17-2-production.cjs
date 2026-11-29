/* Verifica a inicialização da versão de produção no navegador: resposta HTTP,
 * criação do canvas Phaser e ausência de erros durante o carregamento inicial. */
const {chromium}=require(process.env.WOOD_PLAYWRIGHT_PATH||'../.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const assert=require('node:assert/strict');
// O navegador é aberto em modo sem interface; os listeners registram exceções
// JavaScript e respostas HTTP com status maior ou igual a 400.
(async()=>{const browser=await chromium.launch({executablePath:process.env.WOOD_CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
// Aguarda o fim da atividade de rede, a criação do canvas e mais cinco segundos;
// depois grava uma captura e exige que a lista de erros esteja vazia. finally
// fecha o navegador mesmo se uma das verificações falhar.
try{await page.goto(process.env.WOOD_TEST_URL||'http://127.0.0.1:4200/',{waitUntil:'networkidle',timeout:60000});await page.waitForSelector('canvas',{timeout:60000});await page.waitForTimeout(5000);await page.screenshot({path:'.verification/etapa17-2/production-menu.png'});assert.deepEqual(errors,[]);console.log('PASS build de producao: pagina, canvas e carregamento inicial sem erros');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
