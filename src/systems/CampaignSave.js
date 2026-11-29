/**
 * CampaignSave.js — persistência da campanha no localStorage do navegador.
 * Valida checkpoints contra os dados das três fases, migra coordenadas antigas
 * e fornece instantâneos iniciais para as transições da campanha. Os chamadores
 * recebem falha ou ausência de dados quando o armazenamento não está disponível.
 */
import { CAMPAIGN_FOREST } from '../levels/campaignForest.js';
import { SAWMILL } from '../levels/sawmill.js';
import { CORE } from '../levels/core.js';

// A chave identifica o registro versionado no armazenamento do navegador.
// localStorage guarda texto por origem; a serialização JSON ocorre na gravação.
const KEY='wood01.campaign.v1';
// Os arrays de objetos interativos precisam ter o tamanho do mapa atual e
// conter somente booleanos; isso evita associar estados a índices inexistentes.
const bools=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>typeof v==='boolean');
// Um efeito temporário salvo deve ter duração restante finita de 0 a 15000 ms;
// isso evita restaurar prazos negativos ou valores não numéricos.
const time=v=>Number.isFinite(v)&&v>=0&&v<=15000;
// Coordenadas anteriores à correção das coberturas e à primeira migração.
const LEGACY_CHECKPOINTS={sawmill:{6800:6850,6834:6850,15500:15450,15481:15450},core:{2550:2600,2579:2600}};
/**
 * Atualiza coordenadas de checkpoints conhecidos de versões anteriores.
 * @param {object|null|undefined} snapshot Estado a normalizar.
 * @param {string} stage Identificador da fase de origem.
 * @returns {object|null|undefined} Cópia com coordenada migrada ou valor original.
 */
export function normalizeSnapshot(snapshot,stage='forest'){
  // O encadeamento opcional evita acessar propriedades de um save ausente.
  // Quando existe migração, o espalhamento (...) copia os demais campos e
  // substitui somente x; caso contrário, devolve o próprio objeto recebido.
  const x=LEGACY_CHECKPOINTS[stage]?.[snapshot?.x];
  return x===undefined?snapshot:{...snapshot,x};
}
/**
 * Verifica se os dados correspondem a um checkpoint possível da fase informada.
 * Confere ondas, vida, melhorias, tempos e quantidade de baús e troncos; também
 * aceita dados de tutorial ausentes para manter compatibilidade com saves antigos.
 * @param {object|null|undefined} s Estado recuperado ou preparado para gravação.
 * @param {string} stage Identificador da fase.
 * @returns {*} Valor verdadeiro quando todas as verificações passam; caso alguma
 * falhe, retorna false ou outro valor falsy, como null em s.weapon ausente.
 */
export function validSnapshot(s,stage='forest'){
  s=normalizeSnapshot(s,stage);
  // O operador ternário escolhe os dados da fase que definem os limites válidos.
  // É importante validar contra a fase correta porque cada mapa tem suas ondas,
  // checkpoints, baús e troncos em quantidades e posições diferentes.
  const level=stage==='core'?CORE:stage==='sawmill'?SAWMILL:CAMPAIGN_FOREST;
  if(!s||typeof s!=='object'||!Number.isInteger(s.waves)||s.waves<0||s.waves>level.waves.length)return false;
  // Um save anterior pode não ter tutorial. Se o campo existir, suas duas
  // listas devem conter somente identificadores curtos representados por texto.
  if(s.tutorial!==undefined&&(!s.tutorial||!Array.isArray(s.tutorial.seen)||!Array.isArray(s.tutorial.completed)||![...s.tutorial.seen,...s.tutorial.completed].every(v=>typeof v==='string'&&v.length<=32)))return false;
  // find devolve o checkpoint cuja coordenada coincide com a salva. Na posição
  // inicial x=140 só é aceita a onda zero; nos demais pontos a onda deve coincidir.
  const point=level.checkpoints.find(p=>p.x===s.x);
  if(s.x===140?s.waves!==0:!point||s.waves!==point.waves)return false;
  // A expressão exige vida válida, estados booleanos das armas, prazos limitados,
  // nomes de melhorias reconhecidos e arrays coerentes com os objetos do mapa.
  return Number.isFinite(s.hp)&&s.hp>0&&s.hp<=100&&s.weapon&&typeof s.weapon.double==='boolean'&&typeof s.weapon.spread==='boolean'&&time(s.weapon.rapidRemaining)&&time(s.shieldRemaining)&&Array.isArray(s.upgrades)&&s.upgrades.every(v=>['doubleCut','doubleShot','overcharge'].includes(v))&&bools(s.opened,level.chests.length)&&bools(s.logs,level.logs.length);
}
/**
 * Lê e interpreta o save versionado, aceitando apenas sequências de fases e
 * estados de campanha reconhecidos. Um JSON inválido ou acesso negado resulta
 * em null, sem interromper a abertura do menu.
 * @returns {object|null} Campanha válida ou null quando indisponível ou inválida.
 */
export function loadCampaign(){
  // getItem recupera texto ou null; JSON.parse reconstrói o objeto. Os retornos
  // sucessivos aceitam apenas a versão e a sequência de fases esperadas para
  // vitória, fase concluída ou partida em andamento. catch converte erro em null.
  try{const raw=localStorage.getItem(KEY);if(!raw)return null;const data=JSON.parse(raw);if(data?.version!==1||!['forest','sawmill','core'].includes(data.currentId)||!Array.isArray(data.completed))return null;const done=data.completed.join(',');if(data.status==='victory'&&data.currentId==='core'&&done==='forest,sawmill,core')return data;if(data.status==='awaiting-stage'&&((data.currentId==='forest'&&done==='forest')||(data.currentId==='sawmill'&&done==='forest,sawmill')))return data;const completed=data.currentId==='forest'?'':data.currentId==='sawmill'?'forest':'forest,sawmill';if(data.status==='playing'&&done===completed&&validSnapshot(data.checkpoint,data.currentId)){data.checkpoint=normalizeSnapshot(data.checkpoint,data.currentId);return data;}return null;}catch{return null;}
}
/**
 * Grava o checkpoint validado e a sequência de fases concluídas correspondente.
 * @param {object} snapshot Estado a preservar.
 * @param {string} stage Fase à qual o checkpoint pertence.
 * @returns {boolean} Sucesso da validação e da gravação no armazenamento local.
 */
export function saveCampaign(snapshot,stage='forest'){
  // A migração acontece antes da validação para que posições legadas reconhecidas
  // sejam convertidas ao formato atual sem apagar o restante do progresso.
  snapshot=normalizeSnapshot(snapshot,stage);
  if(!['forest','sawmill','core'].includes(stage)||!validSnapshot(snapshot,stage))return false;
  // stringify serializa o objeto em texto para setItem. completed é determinado
  // pela fase: nenhuma conclusão na floresta, floresta antes da serraria e ambas
  // antes do núcleo. A exceção de armazenamento resulta em false.
  try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:stage,status:'playing',completed:stage==='forest'?[]:stage==='sawmill'?['forest']:['forest','sawmill'],checkpoint:snapshot}));return true;}catch{return false;}
}
/** Remove o save da campanha, preservando outras chaves do navegador. @returns {boolean} Sucesso da remoção. */
export function clearCampaign(){try{localStorage.removeItem(KEY);return true;}catch{return false;}}
/**
 * Registra a conclusão de uma etapa antes da entrada na próxima.
 * @param {string} stage Etapa concluída.
 * @returns {boolean} Sucesso da gravação.
 */
export function saveCompletion(stage='forest'){try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:stage,status:'awaiting-stage',completed:stage==='forest'?['forest']:['forest','sawmill'],checkpoint:null}));return true;}catch{return false;}}
/** Cria o estado inicial da floresta, com baús fechados e troncos presentes. @returns {object} Estado inicial. */
// map cria um booleano false para cada baú e tronco do mapa, mantendo a ordem
// dos índices usada na restauração. x=140 e waves=0 identificam o início.
export function initialSnapshot(){return {x:140,waves:0,hp:100,weapon:{double:false,spread:false,rapidRemaining:0},upgrades:[],shieldRemaining:0,opened:CAMPAIGN_FOREST.chests.map(()=>false),logs:CAMPAIGN_FOREST.logs.map(()=>false)};}
/**
 * Prepara a serraria, preservando dados transferíveis e reiniciando objetos da fase.
 * @param {object} transfer Estado anterior a mesclar, quando disponível.
 * @returns {object} Estado de entrada na serraria.
 */
// O spread primeiro copia o estado base e depois o transferido; as propriedades
// seguintes sobrescrevem posição, ondas e arrays para corresponder à nova fase.
export function initialMillSnapshot(transfer){const base=initialSnapshot();return {...base,...(transfer||{}),x:140,waves:0,opened:SAWMILL.chests.map(()=>false),logs:SAWMILL.logs.map(()=>false)};}
/**
 * Prepara o núcleo, preservando dados transferíveis e reiniciando objetos da fase.
 * @param {object} transfer Estado anterior a mesclar, quando disponível.
 * @returns {object} Estado de entrada no núcleo.
 */
// Repete a transferência para o núcleo e recria os arrays com os objetos do
// novo mapa; valores transferíveis, como melhorias, permanecem no resultado.
export function initialCoreSnapshot(transfer){const base=initialSnapshot();return {...base,...(transfer||{}),x:140,waves:0,opened:CORE.chests.map(()=>false),logs:CORE.logs.map(()=>false)};}
/** Registra a conclusão das três fases. @returns {boolean} Sucesso da gravação. */
export function saveVictory(){try{localStorage.setItem(KEY,JSON.stringify({version:1,currentId:'core',status:'victory',completed:['forest','sawmill','core'],checkpoint:null}));return true;}catch{return false;}}
