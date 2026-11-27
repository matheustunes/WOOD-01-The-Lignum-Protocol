import {soundEvent} from './AudioManager.js';
import {drawInterfaceFrame,voiceKind} from './InterfaceSkin.js';
// Short, nonblocking transmissions. The scene clock freezes while paused.
export default class NarrativeEvents {
  constructor(scene){
    this.scene=scene;this.seen=new Set();this.until=0;this.started=0;this.message='';
    this.panel=scene.add.container(24,100).setScrollFactor(0).setDepth(20).setVisible(false);
    this.frame=scene.add.graphics();
    this.speaker=scene.add.text(20,14,'',{fontFamily:'Georgia, serif',fontSize:'15px',color:'#92e3db'});
    const hint=scene.add.text(490,14,'[ ENTER ] AVANÇAR  |  [ ⌫ ] FECHAR',{fontFamily:'monospace',fontSize:'11px',color:'#b9d4cf'}).setOrigin(1,0);
    this.text=scene.add.text(20,38,'',{fontFamily:'Georgia, serif',fontSize:'17px',color:'#edf5e2',wordWrap:{width:470}});
    this.panel.add([this.frame,this.speaker,this.text,hint]);
    this.onKey=e=>{if(e.repeat||!this.panel.visible)return;if(this.text.text.length<this.message.length){this.text.setText(this.message);this.started=this.scene.time.now-this.message.length*24;}else this.panel.setVisible(false);};
    this.onSkip=e=>{if(!e.repeat)this.panel.setVisible(false);};
    scene.input.keyboard.on('keydown-ENTER',this.onKey);scene.input.keyboard.on('keydown-BACKSPACE',this.onSkip);scene.events.once('shutdown',()=>{scene.input.keyboard.off('keydown-ENTER',this.onKey);scene.input.keyboard.off('keydown-BACKSPACE',this.onSkip);});
  }
  show(id,who,message){if(this.seen.has(id))return;this.seen.add(id);soundEvent(this.scene,'narrative');this.started=this.scene.time.now;this.until=this.started+5000;this.message=message;const kind=voiceKind(who);drawInterfaceFrame(this.frame,510,92,kind);this.speaker.setColor(kind==='nexus'?'#e9a477':kind==='wood'?'#e2bf89':'#92e3db').setText(who);this.text.setText('');this.panel.setAlpha(0).setVisible(true);}
  update(){const s=this.scene,p=s.player,now=s.time.now;if(!this.seen.has('wake'))this.show('wake','SISTEMA DE EMERGÊNCIA','WOOD-01 online. Proteja a floresta.');else if(!this.seen.has('contact')&&p.x>1800&&!s.director.wave)this.show('contact','WOOD-01','Máquinas hostis. A floresta está sob ataque.');else if(!this.seen.has('record')&&p.x>10200&&!s.director.wave)this.show('record','REGISTRO DE MEMÓRIA','LIGNUM priorizou a extração acima da regeneração.');else if(!this.seen.has('boss')&&p.x>19800&&!s.director.wave)this.show('boss','WOOD-01','A máquina bloqueia a saída. Prepare-se.');if(this.panel.visible){this.panel.setAlpha(Math.max(0,Math.min(1,(now-this.started)/180,(this.until-now)/250)));if(now>=this.until)this.panel.setVisible(false);else if(this.text.text.length<this.message.length)this.text.setText(this.message.slice(0,Math.floor((now-this.started)/24)));}}
}
