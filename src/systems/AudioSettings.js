/** AudioSettings.js — preferências locais de volume e silêncio do jogo.
 * Os valores são carregados do localStorage na importação e compartilhados
 * pelos componentes de áudio e configurações durante a sessão.
 */
// A chave separa as preferências de áudio do save da campanha no localStorage.
// Cada valor numérico representa uma proporção entre zero e um; muted é booleano.
const KEY='wood01.audio.v1';
/** Cria níveis padrão quando não há preferências válidas. @returns {object} */
const defaults=()=>({master:0.8,music:0.7,effects:0.8,ui:0.8,muted:false});
/** Lê níveis entre zero e um; usa padrões se os dados forem inválidos ou inacessíveis. @returns {object} */
// getItem retorna texto ou null. JSON.parse reconstrói o objeto, e every exige
// que todos os volumes obrigatórios sejam números finitos no intervalo aceito.
// Saves antigos sem master recebem 0,8; erro ou dados inválidos usam defaults.
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&['music','effects','ui'].every(k=>Number.isFinite(d[k])&&d[k]>=0&&d[k]<=1)&&typeof d.muted==='boolean'){const master=Number.isFinite(d.master)&&d.master>=0&&d.master<=1?d.master:0.8;return {...d,master};}}catch{}return defaults();}
export const audioSettings=load();
/** Alterna o silêncio ou percorre níveis de volume e tenta persistir a alteração. @param {string} key Preferência a alterar. @returns {object} Preferências em memória. */
// Para muted, ! inverte o booleano. Para os volumes reconhecidos, soma 0,2;
// o resto por 1,2 faz o valor voltar ao início e o arredondamento limita casas
// decimais. A falha de armazenamento é ignorada, mantendo o valor em memória.
export function changeAudio(key){if(key==='muted')audioSettings.muted=!audioSettings.muted;else if(['master','music','effects','ui'].includes(key))audioSettings[key]=Math.round(((audioSettings[key]+.2)%1.2)*10)/10;try{localStorage.setItem(KEY,JSON.stringify(audioSettings));}catch{}return audioSettings;}
