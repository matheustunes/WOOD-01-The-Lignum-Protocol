import {drawInterfaceFrame,INPUT_GLYPHS} from './InterfaceSkin.js';
import {inputDevice} from './WoodInput.js';
const TIPS=[
  {id:'move',at:0,actions:['move','jump'],text:'MOVER  •  PULAR / PULO DUPLO'},
  {id:'combat',at:300,actions:['cut','fire'],text:'CORTE  •  DISPARO CONTÍNUO'},
  {id:'interact',at:700,actions:['interact'],text:'BAÚS: ABRIR PARA OBTER MELHORIAS'},
  {id:'aim',at:1600,actions:['aim','move'],text:'MIRA VERTICAL E DIAGONAL'},
  {id:'mobility',at:3000,actions:['dash','slide'],text:'DASH  •  DESLIZAR'},
  {id:'pause',at:3800,actions:['pause'],text:'PAUSAR  •  SALVAR NO CHECKPOINT'},
  {id:'checkpoint',at:7900,actions:['pause'],text:'CHECKPOINT ALCANÇADO  •  SALVE NA PAUSA'},
  {id:'charge',at:0,actions:['charge'],text:'SEGURE E SOLTE  •  SOBRECARGA',upgrade:'overcharge'},
];
export default class ContextualTips{
  constructor(scene,{x=838,y=22}={}){
    this.scene=scene;this.queue=TIPS;this.seen=new Set();this.completed=new Set();this.active=null;this.start=0;this.duration=5000;
    this.panel=scene.add.container(x,y).setScrollFactor(0).setDepth(13).setVisible(false);
    const frame=scene.add.graphics();drawInterfaceFrame(frame,418,72,'system');
    this.keys=scene.add.text(20,14,'',{fontFamily:'monospace',fontSize:'15px',color:'#8fe9e3'});
    this.text=scene.add.text(20,40,'',{fontFamily:'Georgia, serif',fontSize:'15px',color:'#f1e9d1'});
    this.panel.add([frame,this.keys,this.text]);
  }
  export(){return {seen:[...this.seen],completed:[...this.completed]};}
  restore(data){if(!data)return;const ids=new Set(TIPS.map(t=>t.id));this.seen=new Set((data.seen||[]).filter(id=>ids.has(id)));this.completed=new Set((data.completed||[]).filter(id=>ids.has(id)));}
  update(){
    const p=this.scene.player,now=this.scene.time.now,input=p.inputActions;
    if(this.active&&now-this.start>=this.duration){this.panel.setVisible(false);this.active=null;}
    if(!this.active&&!this.scene.director?.wave&&!this.scene.boss){const next=this.queue.find(t=>!this.seen.has(t.id)&&p.x>=t.at&&(!t.upgrade||p.powerUps.has(t.upgrade)));if(next){this.active=next;this.seen.add(next.id);this.start=now;this.text.setText(next.text);this.panel.setAlpha(0).setVisible(true);}}
    if(this.active){const glyph=INPUT_GLYPHS[inputDevice.current]||INPUT_GLYPHS.keyboard;this.keys.setText(`[ ${this.active.actions.map(action=>glyph[action]).join('  /  ')} ]`);
      const t=now-this.start;this.panel.setAlpha(Math.max(0,Math.min(1,t/220,(this.duration-t)/260)));
      const id=this.active.id,done=(id==='move'&&(p.jumps>0||Math.abs(p.body.velocity.x)>20))||(id==='combat'&&(p.combo.active||p.keys.fire.isDown||input.down('fire')))||(id==='aim'&&(this.scene.aimKey?.isDown||input.down('aim')))||(id==='mobility'&&(p.motor.dashing||p.motor.sliding))||(id==='interact'&&this.scene.chests?.some(c=>c.opened))||(id==='charge'&&p.overchargedAttack)||(id==='pause'&&input.just('pause'));
      if(done)this.completed.add(id);
    }
  }
}
