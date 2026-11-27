import {audioSettings} from './AudioSettings.js';

const MUSIC={MenuScene:'menu',IntroScene:'intro',GameScene:'forest',ArcadeScene:'forest',CampaignForestScene:'forest',SawmillScene:'sawmill',CoreScene:'core',EndingScene:'ending',GameOverScene:'defeat',VictoryScene:'victory'};
export const MUSIC_KEYS=['menu','intro','forest','sawmill','core','boss','nexus','victory','defeat','ending'];
export const EFFECT_KEYS=['step','jump','land','dash','slide','cut1','cut2','cut3','plasma','charge','release','impact','enemy','wood','break','chest','upgrade','checkpoint','hazard','saw','belt','press','energy','boss','transform','ui_move','ui_confirm','ui_back','narrative','notice'];
export function soundEvent(scene,key,config,category){return scene?.registry?.get('audioManager')?.play(key,config,category);}
export default class AudioManager{
  constructor(game){this.game=game;this.currentMusic=null;this.fading=[];this.activeEffects=new Set();this.lastPlayed=new Map();this.desired=null;this.scene=null;this.elapsed=0;this.game.events.on('poststep',this.update,this);this.game.events.once('destroy',this.destroy,this);}
  gain(category){return audioSettings.muted?0:audioSettings.master*(category==='ui'?audioSettings.ui:audioSettings[category]??audioSettings.effects);}
  setMuted(muted){audioSettings.muted=Boolean(muted);}
  unlock(){const sound=this.game.sound;if(sound.locked&&sound.context?.state==='suspended')sound.context.resume().then(()=>{if(sound.context.state==='running')sound.unlocked=true;}).catch(()=>{});}
  play(key,config={},category='effects'){
    const id=key.startsWith('sfx-')?key:`sfx-${key}`,now=performance.now(),interval=config.interval??60;
    if(this.game.sound.locked||this.gain(category)<=0||!this.game.cache.audio.exists(id)||this.activeEffects.size>=12||now-(this.lastPlayed.get(id)??-Infinity)<interval)return false;
    this.lastPlayed.set(id,now);const sound=this.game.sound.add(id,{volume:Math.min(1,(config.volume??1)*this.gain(category)),rate:config.rate??1});this.activeEffects.add(sound);sound.once('complete',()=>{this.activeEffects.delete(sound);sound.destroy();});if(!sound.play()){this.activeEffects.delete(sound);sound.destroy();return false;}return true;
  }
  music(key){this.desired=key;}
  update(time,delta){
    const active=this.game.scene.getScenes(true),scene=active.find(s=>MUSIC[s.sys.settings.key]);
    if(scene){const id=scene.sys.settings.key;let track=MUSIC[id];if(scene.finished)track=scene.player?.isDead()?'defeat':'victory';else if(scene.boss?.active)track=id==='CoreScene'?'nexus':'boss';this.desired=track;
      if(scene!==this.scene||scene.player!==this.player){this.scene=scene;this.player=scene.player;this.previous={};}
      if(scene.player&&!scene.finished)this.observe(scene,time);
    }
    const paused=this.game.scene.isActive('CampaignPauseScene')||this.game.scene.isActive('PauseScene');
    if(this.desired&&this.currentMusic?.key!==`music-${this.desired}`&&!this.game.sound.locked&&this.game.cache.audio.exists(`music-${this.desired}`)){
      if(this.currentMusic)this.fading.push(this.currentMusic);const next=this.game.sound.add(`music-${this.desired}`,{loop:true,volume:0});if(next.play())this.currentMusic=next;else next.destroy();
    }
    const target=this.gain('music')*(paused?.3:1),step=Math.min(1,Math.max(0,delta||16)/650);
    if(this.currentMusic?.active!==false)this.currentMusic?.setVolume(this.currentMusic.volume+(target-this.currentMusic.volume)*step);
    for(let i=this.fading.length-1;i>=0;i--){const sound=this.fading[i];sound.setVolume(Math.max(0,sound.volume-Math.max(.001,step)));if(sound.volume<=.001){sound.stop();sound.destroy();this.fading.splice(i,1);}}
    while(this.fading.length>1){const old=this.fading.shift();old.stop();old.destroy();}
  }
  observe(s,time){const p=s.player,m=p.motor,q=this.previous;
    if(q.ready){if(p.jumps>q.jumps)this.play('jump');if(p.state==='LAND'&&q.state!=='LAND')this.play('land');if(m.dashing&&!q.dashing)this.play('dash');if(m.sliding&&!q.sliding)this.play('slide');if(p.combo.serial!==q.serial&&p.combo.active)this.play(`cut${p.combo.index}`);if(p.hp<q.hp)this.play('impact');if(p.chargeStarted!==null&&q.charge===null)this.play('charge');if(p.overchargedAttack&&!q.overcharged)this.play('release');
      const checkpoint=s.checkpoint?.x??s.checkpoints?.index;if(checkpoint!==undefined&&checkpoint!==q.checkpoint){this.play('checkpoint');s.combatEffects?.checkpoint(p.x,p.body.bottom-8);}
      const opened=s.chests?.filter(c=>c.opened).length??0;if(opened>q.opened){this.play('chest');this.play('upgrade',{interval:100});s.combatEffects?.reward(p.x,p.body.center.y);}
      if(s.boss?.stage&&q.bossStage&&s.boss.stage>q.bossStage)this.play('transform');
      if(s.boss?.phase&&q.bossPhase==='windup'&&s.boss.phase!=='windup')this.play('boss',{interval:400,volume:.6});
      if(time-(q.ambienceAt??0)>900){q.ambienceAt=time;if(s.saws?.some(saw=>saw.active&&Math.abs(saw.x-p.x)<240))this.play('saw',{interval:900,volume:.45});if(s.hazards?.belts?.some(b=>p.x>b.x&&p.x<b.x+b.w&&p.body.blocked.down))this.play('belt',{interval:800,volume:.45});}
      if(p.body?.blocked.down&&Math.abs(p.body.velocity.x)>80&&!m.dashing&&!m.sliding&&time-(q.stepAt??0)>330){this.play('step',{volume:.6,interval:220});q.stepAt=time;}
    }
    Object.assign(q,{ready:true,jumps:p.jumps,state:p.state,dashing:m.dashing,sliding:m.sliding,serial:p.combo.serial,hp:p.hp,charge:p.chargeStarted,overcharged:p.overchargedAttack,checkpoint:s.checkpoint?.x??s.checkpoints?.index,opened:s.chests?.filter(c=>c.opened).length??0,bossStage:s.boss?.stage,bossPhase:s.boss?.phase});
  }
  destroy(){this.game.events.off('poststep',this.update,this);this.currentMusic?.destroy();for(const sound of this.fading)sound.destroy();for(const sound of this.activeEffects)sound.destroy();this.activeEffects.clear();}
}
