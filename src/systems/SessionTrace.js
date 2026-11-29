// Diagnóstico opcional: acrescente ?woodtrace=1 à URL; o estado do jogo não é alterado.
// A chave pertence ao sessionStorage, separado do armazenamento permanente da
// campanha. Os registros são mantidos apenas quando o diagnóstico é habilitado.
const KEY='wood01.session-trace.v1';
// Recebe a instância Phaser. Instala observadores para ajudar a investigar
// transições e entradas; sem o parâmetro de URL, retorna sem registrar listeners.
export function installSessionTrace(game){
  // URLSearchParams interpreta a parte de consulta da URL. has verifica a
  // presença da chave, independentemente de seu valor textual.
  if(!new URLSearchParams(location.search).has('woodtrace'))return;
  // read reconstrói o array salvo a partir do JSON; ausência ou falha devolve [].
  // record acrescenta tipo, horário e detalhes, guarda no máximo 200 eventos
  // com slice(-200) e também registra a informação no console de diagnóstico.
  const read=()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'[]')}catch{return []}};
  const record=(kind,details={})=>{const events=read();events.push({kind,at:Date.now(),...details});try{sessionStorage.setItem(KEY,JSON.stringify(events.slice(-200)))}catch{};console.debug('[WOOD_TRACE]',kind,details);};
  // Guarda o método original e instala uma função que registra a operação antes
  // de encaminhá-la. call mantém this e os argumentos esperados pelo Scene Manager.
  const queue=game.scene.queueOp;game.scene.queueOp=function(op,key,data){record('scene-operation',{op,key,active:this.getScenes(true).map(s=>s.sys.settings.key),stack:new Error().stack?.split('\n').slice(2,7)});return queue.call(this,op,key,data);};
  // O primeiro evento guarda o tipo de navegação quando disponível. Os listeners
  // seguintes registram saída da página, Escape, ponteiro e conexão de controles.
  record('page-start',{navigation:performance.getEntriesByType('navigation')[0]?.type||'unknown'});
  window.addEventListener('pagehide',()=>record('page-hide'));
  window.addEventListener('keydown',event=>{if(event.code==='Escape')record('escape',{repeat:event.repeat});});
  window.addEventListener('pointerdown',event=>record('pointer',{button:event.button,x:Math.round(event.clientX),y:Math.round(event.clientY)}));
  window.addEventListener('gamepadconnected',event=>record('gamepad-connected',{index:event.gamepad.index}));
  window.addEventListener('gamepaddisconnected',event=>record('gamepad-disconnected',{index:event.gamepad.index}));
  // poststep é emitido no ciclo do jogo. held conserva os botões anteriores para
  // registrar somente novos pressionamentos; lastFinished evita repetir o evento
  // de conclusão enquanto a mesma cena permanece no estado terminado.
  let held={},lastFinished='';game.events.on('poststep',()=>{const pad=navigator.getGamepads?.()?.find(Boolean);const next={};for(const index of [0,1,9]){next[index]=Boolean(pad?.buttons?.[index]?.pressed);if(next[index]&&!held[index])record('gamepad-button',{index});}held=next;const scene=game.scene.getScenes(true).find(s=>['CampaignForestScene','SawmillScene','CoreScene'].includes(s.sys.settings.key));const state=scene?`${scene.sys.settings.key}:${Boolean(scene.finished)}`:'';if(state!==lastFinished){lastFinished=state;if(scene?.finished)record('campaign-finished',{scene:scene.sys.settings.key,hp:scene.player?.hp});}});
  // Eventos de perda e ganho de foco ajudam a correlacionar entradas e mudanças
  // da janela sem alterar o estado da campanha.
  game.events.on('blur',()=>record('game-blur'));game.events.on('focus',()=>record('game-focus'));
  // Estes eventos só são registrados quando o Vite oferece atualização de módulos
  // em desenvolvimento. Em produção, import.meta.hot não ativa esse ramo.
  if(import.meta.hot){import.meta.hot.on('vite:beforeFullReload',data=>record('vite-full-reload',{path:data.path}));import.meta.hot.on('vite:beforeUpdate',()=>record('vite-update'));import.meta.hot.on('wood:reload-pending',data=>record('vite-reload-deferred',{path:data.path}));}
  // Expõe leitura, limpeza e referência do jogo para inspeção no navegador.
  // clear remove apenas a chave de diagnóstico da sessão.
  window.woodTrace={read,clear:()=>sessionStorage.removeItem(KEY),game};
}
