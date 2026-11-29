/* Ferramenta histórica de empacotamento acadêmico. Constrói uma cópia de código
 * e recursos em entrega-academica/Codigo-Fonte a partir do projeto atual. */
const fs=require('node:fs'),path=require('node:path');
// root é o diretório de execução; out é o destino. A existência prévia causa
// erro, evitando sobrescrever uma cópia anterior.
const root=process.cwd(),out=path.join(root,'entrega-academica','Codigo-Fonte');
if(fs.existsSync(out))throw Error('Destino já existe');
// write cria diretórios de destino e grava texto; copy cria o diretório pai e
// copia um arquivo. Ambas recebem caminhos relativos ou absolutos conforme uso.
const write=(p,s)=>{const dest=path.join(out,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);};
const copy=(src,dst)=>{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst);};
// Lista cenas incluídas na cópia. main monta o ponto de entrada a partir dessas
// chaves, sem alterar src/main.js do projeto original.
const roots=['BootScene','PreloadScene','MenuScene','IntroScene','CampaignForestScene','SawmillScene','CoreScene','EndingScene','CampaignPauseScene'];
const main="import Phaser from 'phaser';\nimport './styles/main.css';\nimport {gameConfig} from './config/gameConfig.js';\n"+roots.map(x=>`import ${x} from './scenes/${x}.js';`).join('\n')+`\nexport const game = new Phaser.Game({...gameConfig,scene:[${roots.join(',')}]});\n`;
write('src/main.js',main);
// Set evita visitar duas vezes o mesmo módulo ao percorrer dependências.
const visited=new Set();
// Normaliza separadores, lê o módulo e usa a expressão regular para localizar
// importações/exportações relativas. Para cada dependência, resolve o caminho e
// chama visit recursivamente antes de gravar a cópia.
function visit(rel){rel=rel.replaceAll('\\','/');if(visited.has(rel))return;visited.add(rel);const abs=path.join(root,rel);let data=fs.readFileSync(abs,'utf8');const re=/(?:import|export)\s+(?:(?:[^'";]*?)\s+from\s*)?['"](\.[^'"]+)['"]/g;for(const m of data.matchAll(re)){let dep=path.posix.normalize(path.posix.join(path.posix.dirname(rel),m[1]));if(!path.extname(dep))dep+='.js';visit(dep);}
// Na cópia histórica, remove métodos de menu específicos e substitui nomes de
// identidade. Essas operações são aplicadas ao texto em memória, não ao original.
if(rel==='src/scenes/MenuScene.js')data=data.replace(/^  (?:showStages|showDemo|showLegacy|showCredits)\(\).*\r?\n/gm,'');
data=data.replaceAll('NexusBoss','LignumBoss').replaceAll('nexus','lignum').replaceAll('NEXUS','LIGNUM').replace('/LIGNUM|LIGNUM/i','/LIGNUM/i');
write(rel.replace('NexusBoss.js','LignumBoss.js'),data);
}
// Percorre configurações, CSS e cenas escolhidas; em seguida copia arquivos de
// configuração do projeto e gera uma configuração Vite para o pacote.
visit('src/config/gameConfig.js');visit('src/styles/main.css');for(const r of roots)visit('src/scenes/'+r+'.js');
for(const name of ['index.html','package.json','package-lock.json'])copy(path.join(root,name),path.join(out,name));
write('vite.config.js',"import {defineConfig} from 'vite';\nexport default defineConfig({base:'./',build:{rollupOptions:{output:{manualChunks:{phaser:['phaser']}}},chunkSizeWarningLimit:1500}});\n");
// Percorre recursivamente recursos públicos, omitindo dois arquivos nomeados e
// copiando os demais para a distribuição, com renomeação textual.
function assets(dir,rel=''){for(const d of fs.readdirSync(dir,{withFileTypes:true})){const r=path.join(rel,d.name),src=path.join(dir,d.name);if(d.isDirectory())assets(src,r);else if(d.name!=='README.md'&&d.name!=='wood-test.png')copy(src,path.join(out,'public/assets',r.replaceAll('nexus','lignum')));}}
assets(path.join(root,'public/assets'));
// Gera instruções de uso da cópia acadêmica, separadas do README do projeto.
write('README.md',`# WOOD-01: The Lignum Protocol\n\nA natureza não foi programada para obedecer.\n\nJogo acadêmico de ação e plataforma em Phaser 3, JavaScript e Vite. WOOD-01 enfrenta LIGNUM em três fases: Floresta Cibernética, Serraria Mecânica e Núcleo da IA.\n\n## Executar e compilar\n\nRequer Node.js 20.19 ou superior. Execute \`npm ci\`, depois \`npm run dev\` para desenvolvimento ou \`npm run build\` para produção. A versão jogável distribuída separadamente não exige Node.js. O progresso e as preferências ficam no armazenamento local do navegador; limpezas do navegador podem apagá-los. As chaves de armazenamento da campanha anterior foram preservadas.\n\nUse teclado ou controle compatível; o menu CONTROLES apresenta os comandos. Leia docs/RECURSOS.md para autoria e licenças.\n`);
// Adapta documentação de áudio e escreve inventário para a cópia produzida.
let audio=fs.readFileSync(path.join(root,'docs/AUDIO.md'),'utf8').replaceAll('music-nexus.wav','music-lignum.wav').replaceAll('NEXUS','LIGNUM').replace('nome interno histórico preservado','identidade atual');
write('docs/AUDIO.md',audio);
write('docs/RECURSOS.md',`# Inventário técnico e autoria\n\nOs recursos gráficos em public/assets foram produzidos para o projeto por geração assistida por IA e composição/edição para WOOD-01, com arte procedural no código quando aplicável. A documentação histórica detalhada, instruções de geração e backups são mantidos no backup completo do desenvolvedor; não são apresentados como licenças de terceiros. A titularidade e licença dos recursos originais são definidas pelo responsável pelo projeto.\n\nOs dez loops e trinta efeitos sonoros são síntese procedural original do projeto. Método, finalidade e limitações constam em AUDIO.md.\n\nPhaser, Vite e EventEmitter3 são dependências de terceiros: suas licenças integrais estão nesta pasta. O código-fonte de aplicação é JavaScript ES6; a compilação gera uma distribuição estática. Este pacote acadêmico omite os protótipos acessíveis apenas ao desenvolvedor, testes intermediários, caches e evidências históricas; os originais foram preservados no backup completo. A cena ArcadeScene e os dados associados permanecem por serem compartilhados pela campanha.\n`);
// Copia licenças de dependências instaladas quando encontradas; avisa no console
// quando uma licença esperada não está disponível no ambiente de execução.
for(const [pkg,file] of [['phaser','LICENSE.md'],['vite','LICENSE.md'],['eventemitter3','LICENSE']]){const source=path.join(root,'node_modules',pkg,file);if(fs.existsSync(source))copy(source,path.join(out,'docs','LICENCA-'+pkg+'.txt'));else console.warn('Licença não localizada:',source);}
console.log('Arquivos de código no grafo:',visited.size,'Destino:',out);
