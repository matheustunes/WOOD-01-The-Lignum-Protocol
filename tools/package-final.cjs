/* Monta a pasta jogável acadêmica a partir do build preparado, lançadores e
 * documentação. O script recusa um destino existente para evitar sobrescrita. */
// fs manipula arquivos e path monta caminhos do projeto de forma portável.
const fs=require('node:fs'),path=require('node:path');
// process.cwd() define a raiz a partir da pasta em que o comando foi executado.
const root=process.cwd(),base=path.join(root,'entrega-academica'),src=path.join(base,'Codigo-Fonte'),game=path.join(base,'Jogavel');
// A existência do destino interrompe o processo antes de qualquer cópia.
if(fs.existsSync(game))throw Error('Destino já existe');
// Cria a pasta jogável e copia o build para jogo; recursive inclui subpastas.
fs.mkdirSync(game,{recursive:true});fs.cpSync(path.join(base,'build-jogavel'),path.join(game,'jogo'),{recursive:true});
// Copia os três arquivos de inicialização do Windows para a raiz da entrega.
for(const n of ['INICIAR-WOOD-01.bat','LEIA-ME.txt','servidor.ps1'])fs.copyFileSync(path.join(root,'distribuicao',n),path.join(game,n));
// Preserva a documentação técnica e de autoria junto do pacote jogável.
fs.cpSync(path.join(src,'docs'),path.join(game,'documentacao'),{recursive:true});
console.log('Jogável preparado:',game);
