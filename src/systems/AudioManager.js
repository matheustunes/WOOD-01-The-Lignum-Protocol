/* Coordena música e efeitos sonoros entre cenas. Observa mudanças do jogador e
 * do cenário, limita instâncias de efeitos e faz transições graduais de volume. */
import {audioSettings} from './AudioSettings.js';

// Associa a chave de cada cena à trilha padrão; as listas seguintes também são
// usadas pelo carregador para registrar os arquivos de música e efeitos no cache.
const MUSIC={MenuScene:'menu',IntroScene:'intro',GameScene:'forest',ArcadeScene:'forest',CampaignForestScene:'forest',SawmillScene:'sawmill',CoreScene:'core',EndingScene:'ending',GameOverScene:'defeat',VictoryScene:'victory'};
export const MUSIC_KEYS=['menu','intro','forest','sawmill','core','boss','nexus','victory','defeat','ending'];
export const EFFECT_KEYS=['step','jump','land','dash','slide','cut1','cut2','cut3','plasma','charge','release','impact','enemy','wood','break','chest','upgrade','checkpoint','hazard','saw','belt','press','energy','boss','transform','ui_move','ui_confirm','ui_back','narrative','notice'];
// Função auxiliar usada por entidades: busca o gerenciador no registry da cena.
// O encadeamento opcional evita uma chamada se cena, registro ou gerenciador faltar.
export function soundEvent(scene,key,config,category){return scene?.registry?.get('audioManager')?.play(key,config,category);}
// O objeto pertence ao jogo, não a uma fase isolada, para acompanhar transições
// sem criar uma música permanente separada em cada cena.
export default class AudioManager{
  // game é a instância Phaser. Set acompanha efeitos ativos e Map guarda o último
  // instante de cada som; poststep chama update após cada passo do jogo e destroy
  // remove os recursos quando o jogo emite o evento de encerramento.
  constructor(game){this.game=game;this.currentMusic=null;this.fading=[];this.activeEffects=new Set();this.lastPlayed=new Map();this.desired=null;this.scene=null;this.elapsed=0;this.game.events.on('poststep',this.update,this);this.game.events.once('destroy',this.destroy,this);}
  // Se muted for verdadeiro, retorna zero. Caso contrário, multiplica o volume
  // geral pelo da categoria; ?? usa effects quando o valor específico está ausente.
  gain(category){return audioSettings.muted?0:audioSettings.master*(category==='ui'?audioSettings.ui:audioSettings[category]??audioSettings.effects);}
  // Boolean converte o argumento recebido em true ou false no estado compartilhado.
  setMuted(muted){audioSettings.muted=Boolean(muted);}
  // Navegadores podem suspender o contexto de áudio até uma interação. resume
  // retorna uma promessa; o callback then marca o som como desbloqueado se o
  // contexto realmente estiver em execução, e catch evita propagar falhas.
  unlock(){const sound=this.game.sound;if(sound.locked&&sound.context?.state==='suspended')sound.context.resume().then(()=>{if(sound.context.state==='running')sound.unlocked=true;}).catch(()=>{});}
  // Tenta reproduzir um efeito. key identifica o som, config ajusta intervalo,
  // volume e velocidade, e category escolhe o controle de volume. Retorna sucesso.
  play(key,config={},category='effects'){
    // Aceita chaves com ou sem prefixo sfx-. performance.now fornece um relógio
    // em milissegundos para limitar repetições; ?? escolhe 60 ms como padrão.
    const id=key.startsWith('sfx-')?key:`sfx-${key}`,now=performance.now(),interval=config.interval??60;
    // Recusa reprodução sem áudio liberado, volume, recurso carregado, capacidade
    // ou intervalo suficiente. O limite de 12 impede acúmulo de efeitos ativos.
    if(this.game.sound.locked||this.gain(category)<=0||!this.game.cache.audio.exists(id)||this.activeEffects.size>=12||now-(this.lastPlayed.get(id)??-Infinity)<interval)return false;
    // sound.add cria a instância no Sound Manager. O callback complete a remove
    // do conjunto e destrói; se play falhar, a mesma limpeza ocorre imediatamente.
    this.lastPlayed.set(id,now);const sound=this.game.sound.add(id,{volume:Math.min(1,(config.volume??1)*this.gain(category)),rate:config.rate??1});this.activeEffects.add(sound);sound.once('complete',()=>{this.activeEffects.delete(sound);sound.destroy();});if(!sound.play()){this.activeEffects.delete(sound);sound.destroy();return false;}return true;
  }
  // Registra a trilha desejada; a troca efetiva e os volumes são tratados em update.
  music(key){this.desired=key;}
  // Chamado por poststep. time é o instante do passo e delta o tempo decorrido
  // desde o passo anterior, em milissegundos; ambos são fornecidos pelo Phaser.
  update(time,delta){
    // getScenes(true) retorna cenas ativas. find seleciona a primeira com trilha
    // cadastrada; derrota, vitória e chefe podem substituir a seleção padrão.
    const active=this.game.scene.getScenes(true),scene=active.find(s=>MUSIC[s.sys.settings.key]);
    if(scene){const id=scene.sys.settings.key;let track=MUSIC[id];if(scene.finished)track=scene.player?.isDead()?'defeat':'victory';else if(scene.boss?.active)track=id==='CoreScene'?'nexus':'boss';this.desired=track;
      // Ao trocar de cena ou jogador, reinicia o histórico usado por observe;
      // isso impede interpretar valores da cena anterior como eventos novos.
      if(scene!==this.scene||scene.player!==this.player){this.scene=scene;this.player=scene.player;this.previous={};}
      if(scene.player&&!scene.finished)this.observe(scene,time);
    }
    // Uma cena de pausa ativa reduz o alvo de música para 30% sem interromper a
    // reprodução. A troca só começa quando o áudio está liberado e a chave existe.
    const paused=this.game.scene.isActive('CampaignPauseScene')||this.game.scene.isActive('PauseScene');
    if(this.desired&&this.currentMusic?.key!==`music-${this.desired}`&&!this.game.sound.locked&&this.game.cache.audio.exists(`music-${this.desired}`)){
      // A música anterior vai para fading; a nova começa em volume zero e loop.
      // Se play falhar, a instância recém-criada é destruída imediatamente.
      if(this.currentMusic)this.fading.push(this.currentMusic);const next=this.game.sound.add(`music-${this.desired}`,{loop:true,volume:0});if(next.play())this.currentMusic=next;else next.destroy();
    }
    // delta/650 determina o passo da transição, limitado ao intervalo 0..1.
    // O volume atual aproxima-se do alvo e as trilhas antigas diminuem até zero.
    const target=this.gain('music')*(paused?.3:1),step=Math.min(1,Math.max(0,delta||16)/650);
    if(this.currentMusic?.active!==false)this.currentMusic?.setVolume(this.currentMusic.volume+(target-this.currentMusic.volume)*step);
    // Percorrer de trás para frente permite remover com splice sem pular itens.
    // Cada som é reduzido, parado e destruído quando atinge o limiar definido.
    for(let i=this.fading.length-1;i>=0;i--){const sound=this.fading[i];sound.setVolume(Math.max(0,sound.volume-Math.max(.001,step)));if(sound.volume<=.001){sound.stop();sound.destroy();this.fading.splice(i,1);}}
    // Se houver várias trocas rápidas, encerra excedentes para limitar acúmulo.
    while(this.fading.length>1){const old=this.fading.shift();old.stop();old.destroy();}
  }
  // Compara o estado atual da cena s com o quadro anterior para disparar sons
  // em transições, como salto, dano, abertura de baú e mudança de fase do chefe.
  observe(s,time){const p=s.player,m=p.motor,q=this.previous;
    // A primeira observação apenas inicializa o histórico; isso evita tratar
    // valores já presentes ao entrar na cena como eventos recém-ocorridos.
    if(q.ready){if(p.jumps>q.jumps)this.play('jump');if(p.state==='LAND'&&q.state!=='LAND')this.play('land');if(m.dashing&&!q.dashing)this.play('dash');if(m.sliding&&!q.sliding)this.play('slide');if(p.combo.serial!==q.serial&&p.combo.active)this.play(`cut${p.combo.index}`);if(p.hp<q.hp)this.play('impact');if(p.chargeStarted!==null&&q.charge===null)this.play('charge');if(p.overchargedAttack&&!q.overcharged)this.play('release');
      // O identificador do checkpoint vem da campanha ou do índice da floresta
      // original; ?? escolhe a segunda origem somente quando a primeira faltar.
      const checkpoint=s.checkpoint?.x??s.checkpoints?.index;if(checkpoint!==undefined&&checkpoint!==q.checkpoint){this.play('checkpoint');s.combatEffects?.checkpoint(p.x,p.body.bottom-8);}
      // filter seleciona baús abertos e length conta o resultado. Som e efeito
      // ocorrem quando essa contagem aumenta em relação ao quadro anterior.
      const opened=s.chests?.filter(c=>c.opened).length??0;if(opened>q.opened){this.play('chest');this.play('upgrade',{interval:100});s.combatEffects?.reward(p.x,p.body.center.y);}
      // Aumento da etapa sinaliza transformação; a saída do estado windup
      // identifica o início do ataque após a preparação visual do chefe.
      if(s.boss?.stage&&q.bossStage&&s.boss.stage>q.bossStage)this.play('transform');
      if(s.boss?.phase&&q.bossPhase==='windup'&&s.boss.phase!=='windup')this.play('boss',{interval:400,volume:.6});
      // A cada janela de 900 ms, verifica proximidade de serra e contato com
      // esteira antes de solicitar sons ambientais com limites próprios.
      if(time-(q.ambienceAt??0)>900){q.ambienceAt=time;if(s.saws?.some(saw=>saw.active&&Math.abs(saw.x-p.x)<240))this.play('saw',{interval:900,volume:.45});if(s.hazards?.belts?.some(b=>p.x>b.x&&p.x<b.x+b.w&&p.body.blocked.down))this.play('belt',{interval:800,volume:.45});}
      // Passos exigem chão, velocidade horizontal acima de 80, ausência de dash
      // e deslize e pelo menos 330 ms desde o último som de passo.
      if(p.body?.blocked.down&&Math.abs(p.body.velocity.x)>80&&!m.dashing&&!m.sliding&&time-(q.stepAt??0)>330){this.play('step',{volume:.6,interval:220});q.stepAt=time;}
    }
    // Atualiza o histórico depois das comparações para que o próximo quadro
    // detecte mudanças em vez de reproduzir o mesmo som continuamente.
    Object.assign(q,{ready:true,jumps:p.jumps,state:p.state,dashing:m.dashing,sliding:m.sliding,serial:p.combo.serial,hp:p.hp,charge:p.chargeStarted,overcharged:p.overchargedAttack,checkpoint:s.checkpoint?.x??s.checkpoints?.index,opened:s.chests?.filter(c=>c.opened).length??0,bossStage:s.boss?.stage,bossPhase:s.boss?.phase});
  }
  // Desinscreve o evento e destrói as instâncias ainda mantidas pelo gerenciador.
  destroy(){this.game.events.off('poststep',this.update,this);this.currentMusic?.destroy();for(const sound of this.fading)sound.destroy();for(const sound of this.activeEffects)sound.destroy();this.activeEffects.clear();}
}
