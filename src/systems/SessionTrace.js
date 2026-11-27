// Diagnostic opt-in: append ?woodtrace=1 to the URL. No gameplay state is changed.
const KEY='wood01.session-trace.v1';
export function installSessionTrace(game){
  if(!new URLSearchParams(location.search).has('woodtrace'))return;
  const read=()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'[]')}catch{return []}};
  const record=(kind,details={})=>{const events=read();events.push({kind,at:Date.now(),...details});try{sessionStorage.setItem(KEY,JSON.stringify(events.slice(-200)))}catch{};console.debug('[WOOD_TRACE]',kind,details);};
  const queue=game.scene.queueOp;game.scene.queueOp=function(op,key,data){record('scene-operation',{op,key,active:this.getScenes(true).map(s=>s.sys.settings.key),stack:new Error().stack?.split('\n').slice(2,7)});return queue.call(this,op,key,data);};
  record('page-start',{navigation:performance.getEntriesByType('navigation')[0]?.type||'unknown'});
  window.addEventListener('pagehide',()=>record('page-hide'));
  window.addEventListener('keydown',event=>{if(event.code==='Escape')record('escape',{repeat:event.repeat});});
  window.addEventListener('pointerdown',event=>record('pointer',{button:event.button,x:Math.round(event.clientX),y:Math.round(event.clientY)}));
  window.addEventListener('gamepadconnected',event=>record('gamepad-connected',{index:event.gamepad.index}));
  window.addEventListener('gamepaddisconnected',event=>record('gamepad-disconnected',{index:event.gamepad.index}));
  let held={},lastFinished='';game.events.on('poststep',()=>{const pad=navigator.getGamepads?.()?.find(Boolean);const next={};for(const index of [0,1,9]){next[index]=Boolean(pad?.buttons?.[index]?.pressed);if(next[index]&&!held[index])record('gamepad-button',{index});}held=next;const scene=game.scene.getScenes(true).find(s=>['CampaignForestScene','SawmillScene','CoreScene'].includes(s.sys.settings.key));const state=scene?`${scene.sys.settings.key}:${Boolean(scene.finished)}`:'';if(state!==lastFinished){lastFinished=state;if(scene?.finished)record('campaign-finished',{scene:scene.sys.settings.key,hp:scene.player?.hp});}});
  game.events.on('blur',()=>record('game-blur'));game.events.on('focus',()=>record('game-focus'));
  if(import.meta.hot){import.meta.hot.on('vite:beforeFullReload',data=>record('vite-full-reload',{path:data.path}));import.meta.hot.on('vite:beforeUpdate',()=>record('vite-update'));import.meta.hot.on('wood:reload-pending',data=>record('vite-reload-deferred',{path:data.path}));}
  window.woodTrace={read,clear:()=>sessionStorage.removeItem(KEY),game};
}
