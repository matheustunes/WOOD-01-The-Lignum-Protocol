/* Apresenta dicas temporárias conforme posição, melhoria e dispositivo de entrada.
 * Guarda quais dicas foram vistas e quais ações observadas no tutorial. */
import {drawInterfaceFrame,INPUT_GLYPHS} from './InterfaceSkin.js';
import {inputDevice} from './WoodInput.js';
// Cada objeto define id, posição mínima at, ações exibidas e texto. A dica de
// sobrecarga também exige a melhoria indicada antes de poder aparecer.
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
// A classe mantém o painel e dois conjuntos: seen para dicas apresentadas e
// completed para ações observadas. Não bloqueia a movimentação do jogador.
export default class ContextualTips{
  // Recebe a cena e opções de posição; a desestruturação fornece valores padrão.
  // O painel é fixo à câmera, começa oculto e usa duração de 5000 ms.
  constructor(scene,{x=838,y=22}={}){
    this.scene=scene;this.queue=TIPS;this.seen=new Set();this.completed=new Set();this.active=null;this.start=0;this.duration=5000;
    this.panel=scene.add.container(x,y).setScrollFactor(0).setDepth(13).setVisible(false);
    const frame=scene.add.graphics();drawInterfaceFrame(frame,418,72,'system');
    this.keys=scene.add.text(20,14,'',{fontFamily:'monospace',fontSize:'15px',color:'#8fe9e3'});
    this.text=scene.add.text(20,40,'',{fontFamily:'Georgia, serif',fontSize:'15px',color:'#f1e9d1'});
    this.panel.add([frame,this.keys,this.text]);
  }
  // Converte Sets em arrays com spread para permitir serialização no checkpoint.
  export(){return {seen:[...this.seen],completed:[...this.completed]};}
  // Reconstrói os conjuntos a partir do save. filter mantém apenas ids presentes
  // em TIPS, evitando reaplicar identificadores desconhecidos ou antigos.
  restore(data){if(!data)return;const ids=new Set(TIPS.map(t=>t.id));this.seen=new Set((data.seen||[]).filter(id=>ids.has(id)));this.completed=new Set((data.completed||[]).filter(id=>ids.has(id)));}
  // Chamado por quadro pela cena. time.now é o relógio em milissegundos e o
  // adaptador de entrada fornece as ações atuais do jogador.
  update(){
    const p=this.scene.player,now=this.scene.time.now,input=p.inputActions;
    // O prazo encerra a dica ativa. Sem dica, onda ou chefe, find escolhe a
    // primeira ainda não vista cuja posição e eventual melhoria foram alcançadas.
    if(this.active&&now-this.start>=this.duration){this.panel.setVisible(false);this.active=null;}
    if(!this.active&&!this.scene.director?.wave&&!this.scene.boss){const next=this.queue.find(t=>!this.seen.has(t.id)&&p.x>=t.at&&(!t.upgrade||p.powerUps.has(t.upgrade)));if(next){this.active=next;this.seen.add(next.id);this.start=now;this.text.setText(next.text);this.panel.setAlpha(0).setVisible(true);}}
    // Seleciona símbolos do dispositivo atual ou teclado como alternativa; map
    // e join montam a sequência de teclas ou botões exibida no painel.
    if(this.active){const glyph=INPUT_GLYPHS[inputDevice.current]||INPUT_GLYPHS.keyboard;this.keys.setText(`[ ${this.active.actions.map(action=>glyph[action]).join('  /  ')} ]`);
      // min limita a entrada e saída gradual da opacidade e max impede valor
      // negativo. t é o tempo transcorrido desde que a dica foi mostrada.
      const t=now-this.start;this.panel.setAlpha(Math.max(0,Math.min(1,t/220,(this.duration-t)/260)));
      // Cada condição associa o id da dica a uma ação observável, como salto,
      // ataque, baú aberto ou dash. Se alguma condição corresponder, marca done.
      const id=this.active.id,done=(id==='move'&&(p.jumps>0||Math.abs(p.body.velocity.x)>20))||(id==='combat'&&(p.combo.active||p.keys.fire.isDown||input.down('fire')))||(id==='aim'&&(this.scene.aimKey?.isDown||input.down('aim')))||(id==='mobility'&&(p.motor.dashing||p.motor.sliding))||(id==='interact'&&this.scene.chests?.some(c=>c.opened))||(id==='charge'&&p.overchargedAttack)||(id==='pause'&&input.just('pause'));
      // Set.add registra a conclusão uma única vez para persistência no tutorial.
      if(done)this.completed.add(id);
    }
  }
}
