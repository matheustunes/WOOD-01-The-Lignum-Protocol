/* Chefe da serraria: especializa o minichefe comum com carcaça, aviso de área
 * e impacto em posição capturada do jogador, mantendo a máquina de estados base. */
import ArcadeMiniboss from './ArcadeMiniboss.js';

// Reutiliza as janelas de dano e o controle de ataques em duas fases.
// extends reutiliza movimentação, dano e controle de fases de ArcadeMiniboss.
export default class MillBoss extends ArcadeMiniboss{
  // scene é a cena e x/y a posição inicial. super cria o chefe base; em seguida
  // a carcaça é substituída, a vida é definida e Graphics cria a zona de aviso.
  // once registra limpeza desse objeto quando o chefe emitir destroy.
  constructor(scene,x,y){
    super(scene,x,y);this.setVisible(false);this.maxHP=this.hp=360;this.drawBar();this.housing.destroy();
    this.housing=scene.add.image(x,y-20,'mill-boss-v1').setDisplaySize(300,230).setDepth(2);
    if(scene.textures.exists('mill-02-anim-v1'))this.housing.setTexture('mill-02-anim-v1',0).setDisplaySize(350,495);
    this.impactZone=scene.add.graphics().setDepth(1);this.impactCycle=0;this.impactAt=0;this.impactX=x-400;
    this.once('destroy',()=>this.impactZone?.destroy());
  }
  // Chamado pelo controlador da cena com o relógio em milissegundos. low indica
  // se a vida chegou à metade; o método herdado continua responsável pelo padrão.
  updateBoss(now){
    if(this.dead)return;const low=this.hp<=this.maxHP/2;
    // Se a spritesheet animada existe, floor e %4 alternam quatro quadros na
    // preparação; com pouca vida o divisor menor torna a alternância mais rápida.
    if(this.housing.texture?.key==='mill-02-anim-v1')this.housing.setFrame(this.phase==='windup'?Math.floor(now/(low?140:200))%4:0);
    // Agenda o impacto pelo menos 450 ms adiante, usando o maior prazo com
    // Math.max, e registra a posição atual do jogador para exibir o aviso.
    if(!this.impactAt&&this.phase==='windup'&&this.pattern===1){this.impactAt=now+Math.max(450,this.until-now);this.impactX=this.scene.player.x;this.impactCycle=0;}
    // clear remove o desenho do quadro anterior. dt positivo desenha aviso;
    // de zero a -220 ms desenha impacto e impactCycle impede dano repetido.
    this.impactZone.clear();
    if(this.impactAt){const dt=this.impactAt-now;
      if(dt>0){this.impactZone.fillStyle(0xffb457,.18).fillRect(this.impactX-45,420,90,200).lineStyle(3,0xffc468,.75).strokeRect(this.impactX-45,420,90,200);}
      else if(dt>-220){this.impactZone.fillStyle(0xe3a96b,.7).fillRect(this.impactX-42,420,84,200);if(!this.impactCycle){this.impactCycle=1;if(Math.abs(this.scene.player.x-this.impactX)<55&&this.scene.player.body.bottom>420)this.scene.player.takeDamage(low?18:14,Math.sign(this.scene.player.x-this.impactX)||-1);this.scene.combatEffects.impact(this.impactX,610,true);}}
      else this.impactAt=0;
    }
    // Executa a lógica base e atualiza a cor da carcaça conforme dano recente
    // e fase de pouca vida; clearTint restaura a apresentação padrão.
    super.updateBoss(now);if(now<this.flashUntil)this.housing.setTintFill(0xffffff);else if(low)this.housing.setTint(0xff9b78);else this.housing.clearTint();
  }
}
