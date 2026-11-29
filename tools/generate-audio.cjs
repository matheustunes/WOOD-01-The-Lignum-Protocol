// Síntese procedural original para WOOD-01, sem amostras ou recursos externos.
// fs grava arquivos; path monta caminhos. __dirname identifica a pasta deste
// script e mkdirSync com recursive cria o diretório de saída se necessário.
const fs=require('node:fs'),path=require('node:path');const dir=path.join(__dirname,'../public/assets/audio');fs.mkdirSync(dir,{recursive:true});
// SR é a taxa de amostragem em amostras por segundo; TAU representa 2π para
// converter ciclos em radianos. seed inicializa um gerador pseudoaleatório
// reproduzível: deslocamento >>> 0 mantém o resultado como inteiro sem sinal.
const SR=22050,TAU=Math.PI*2;let seed=91273;const noise=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2147483648-1};
// Recebe nome e array de amostras. Buffer reserva 44 bytes de cabeçalho WAV
// mais dois por amostra; os campos indicam PCM mono de 16 bits na taxa SR.
// Cada valor é limitado a ±0,98, convertido à escala inteira e gravado no arquivo.
function wav(name,data){const b=Buffer.alloc(44+data.length*2);b.write('RIFF',0);b.writeUInt32LE(36+data.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(data.length*2,40);for(let i=0;i<data.length;i++)b.writeInt16LE(Math.round(Math.max(-.98,Math.min(.98,data[i]))*32767),44+i*2);fs.writeFileSync(path.join(dir,name+'.wav'),b);}
// Converte número de nota MIDI em frequência: 69 corresponde a 440 Hz e cada
// intervalo de 12 unidades duplica a frequência, segundo a exponencial de base 2.
const note=n=>440*Math.pow(2,(n-69)/12);
// Soma uma fonte ao array a partir de start por duration segundos. Multiplicar
// por SR converte tempo em índice; min/max limitam a escrita ao array existente.
// fn recebe tempo decorrido em segundos e fração normalizada da duração.
function add(a,start,duration,fn){const first=Math.max(0,Math.floor(start*SR)),last=Math.min(a.length,first+Math.floor(duration*SR));for(let i=first;i<last;i++)a[i]+=fn((i-first)/SR,(i-first)/(last-first));}
// Gera tom por nota MIDI. A envoltória combina entrada, decaimento e saída;
// drift aplica pequena variação, enquanto senos em frequências relacionadas
// misturam fundamentais e harmônicos na amplitude indicada por level.
function tone(a,start,dur,midi,level,kind='bell'){const f=note(midi);add(a,start,dur,(t,u)=>{const env=Math.min(1,t/.025)*Math.exp(-t*(kind==='pad'?1.2:3.3))*Math.min(1,(1-u)*8);const drift=Math.sin(TAU*.23*t)*.002;const p=TAU*f*t*(1+drift);return level*env*(Math.sin(p)*.68+Math.sin(p*2.005)*.19+Math.sin(p*3.01)*.08+Math.sin(p*.5)*.05)});}
// Sintetiza percussão com duração e decaimento dependentes do tipo. kick usa
// seno com frequência variável; wood combina dois tons e ruído; o outro ramo
// usa ruído para um som de prato, todos somados ao array pelo auxiliar add.
function drum(a,start,type,level){const len=type==='kick'?.34:type==='wood'?.15:.11;add(a,start,len,(t)=>{const e=Math.exp(-t*(type==='kick'?14:27));if(type==='kick')return level*e*Math.sin(TAU*(55*t+38*(1-Math.exp(-t*24))/24));if(type==='wood')return level*e*(Math.sin(TAU*385*t)*.6+Math.sin(TAU*610*t)*.25+noise()*.15);return level*e*noise()*.42;});}
// Monta oito compassos. bpm determina segundos por batida (60/bpm); o array
// Float32Array guarda amostras. roots, scale e pattern escolhem notas e acordes.
function music(name,opt){const bars=8,beat=60/opt.bpm,seconds=bars*4*beat,a=new Float32Array(Math.ceil(seconds*SR)),roots=opt.roots,scale=opt.scale;
 // O laço percorre compassos: cria notas sustentadas, oito notas melódicas e,
 // quando habilitada, percussão nas batidas. O resto (%) alterna padrões e raízes.
 for(let bar=0;bar<bars;bar++){const root=roots[bar%roots.length],base=bar*4*beat;for(const [j,step] of [0,2,4].entries())tone(a,base+j*.018,beat*3.9,root+scale[step],opt.pad,'pad');for(let k=0;k<8;k++){const order=opt.pattern[(bar*8+k)%opt.pattern.length],pitch=root+12+scale[order%scale.length]+(order>=scale.length?12:0);tone(a,base+k*beat/2,beat*.8,pitch,opt.lead*(k%2?.65:1));}for(let k=0;k<4;k++){if(opt.drums){drum(a,base+k*beat,'kick',opt.drums*(k%2?.6:1));if(k%2)drum(a,base+k*beat,'wood',opt.drums*.65);drum(a,base+k*beat+beat/2,'hat',opt.drums*.35);}}}
 // Atenua 35 ms nas duas extremidades para reduzir descontinuidade ao repetir;
 // depois serializa o resultado como WAV. Isto não substitui audição humana.
 const fade=Math.floor(.035*SR);for(let i=0;i<fade;i++){a[i]*=i/fade;a[a.length-1-i]*=i/fade}wav(name,a);}
// Escalas são deslocamentos em semitons; tracks define ritmo, raízes, padrão
// e níveis de cada trilha sem depender de amostras de terceiros.
const minor=[0,2,3,5,7,8,10],dorian=[0,2,3,5,7,9,10],major=[0,2,4,5,7,9,11];
const tracks={menu:{bpm:84,roots:[45,41,48,43],scale:minor,pattern:[0,2,4,6,4,2,1,3],pad:.11,lead:.075,drums:.035},intro:{bpm:72,roots:[45,43,41,40],scale:minor,pattern:[0,4,2,6,3,4,1,2],pad:.12,lead:.06,drums:0},forest:{bpm:112,roots:[45,48,43,46],scale:dorian,pattern:[0,2,4,2,5,4,1,3],pad:.095,lead:.085,drums:.09},sawmill:{bpm:120,roots:[40,43,38,41],scale:minor,pattern:[0,0,4,2,0,3,5,2],pad:.08,lead:.08,drums:.13},core:{bpm:128,roots:[40,41,43,39],scale:minor,pattern:[0,3,1,4,2,5,1,6],pad:.08,lead:.085,drums:.12},boss:{bpm:142,roots:[40,43,45,38],scale:minor,pattern:[0,2,4,6,5,4,3,1],pad:.075,lead:.095,drums:.14},nexus:{bpm:150,roots:[38,41,39,43],scale:minor,pattern:[0,3,5,2,6,4,1,5],pad:.08,lead:.10,drums:.15},victory:{bpm:100,roots:[48,53,55,48],scale:major,pattern:[0,2,4,7,4,2,5,4],pad:.1,lead:.075,drums:.045},defeat:{bpm:68,roots:[45,41,38,40],scale:minor,pattern:[4,3,2,1,0,2,1,0],pad:.09,lead:.055,drums:0},ending:{bpm:76,roots:[48,53,45,55],scale:major,pattern:[0,4,2,5,4,2,1,3],pad:.11,lead:.065,drums:0}};
// Object.entries fornece pares nome/configuração; cada par gera uma trilha.
for(const [name,opt] of Object.entries(tracks))music('music-'+name,opt);
// Cada efeito armazena duração em segundos, frequência inicial/final e volume.
const fx={step:[.10,120,75,.11],jump:[.20,290,540,.14],land:[.17,170,65,.18],dash:[.24,500,170,.15],slide:[.22,210,100,.10],cut1:[.17,610,210,.15],cut2:[.19,720,240,.15],cut3:[.24,820,130,.18],plasma:[.13,950,350,.11],charge:[.32,260,650,.10],release:[.30,900,120,.20],impact:[.16,230,65,.17],enemy:[.28,330,70,.18],wood:[.20,360,110,.16],break:[.35,240,45,.20],chest:[.34,440,880,.14],upgrade:[.45,520,1040,.13],checkpoint:[.50,330,660,.13],hazard:[.24,170,95,.10],saw:[.28,470,410,.08],belt:[.22,135,115,.07],press:[.30,210,60,.14],energy:[.24,850,330,.11],boss:[.42,115,50,.20],transform:[.70,250,75,.16],ui_move:[.07,660,580,.08],ui_confirm:[.16,520,780,.10],ui_back:[.15,540,320,.09],narrative:[.15,470,620,.07],notice:[.19,640,830,.08]};
// A desestruturação separa nome e parâmetros. Para cada amostra, interpola a
// frequência, acumula fase em radianos, aplica envoltória e mistura seno e ruído;
// o tipo determina a quantidade de aspereza antes de gravar o WAV correspondente.
for(const [name,[dur,f0,f1,vol]] of Object.entries(fx)){const a=new Float32Array(Math.ceil(dur*SR));let phase=0;for(let i=0;i<a.length;i++){const t=i/SR,u=t/dur,f=f0*Math.pow(f1/f0,u);phase+=TAU*f/SR;const env=Math.min(1,t/.008)*Math.pow(1-u,2);const grit=['impact','enemy','wood','break','hazard','saw','belt','press','boss','slide','land','step'].includes(name)?.35:.08;a[i]=vol*env*(Math.sin(phase)*.65+Math.sin(phase*2.01)*.18+noise()*grit);}wav('sfx-'+name,a)}
console.log(`Gerados ${Object.keys(tracks).length} loops e ${Object.keys(fx).length} efeitos originais em ${dir}`);
