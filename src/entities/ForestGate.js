// Desenha o portão da floresta e apresenta o progresso dos três terminais.
import Phaser from 'phaser';
import {openGate} from '../systems/ObjectAnimations.js';

// O contêiner agrupa o painel, as luzes e a porta animada pelo sistema de objetos.
export default class ForestGate extends Phaser.GameObjects.Container {
  // Recebe a cena e a posição e constrói o portão inicialmente bloqueado.
  // scene é a cena Phaser e x/y são coordenadas do mundo em pixels. super cria
  // o contêiner herdado; add.existing o torna parte da lista de exibição da cena.
  constructor(scene,x,y) {
    super(scene,x,y); scene.add.existing(this); this.setDepth(2); this.unlocked=false;
    // Graphics reúne as formas desenhadas em coordenadas locais ao contêiner.
    // add:false evita inseri-las diretamente na cena antes de agrupá-las aqui.
    const g=scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x24343c).fillRect(-105,-280,210,280);
    const door=scene.make.graphics({x:0,y:0,add:false});this.door=door;
    // O laço desenha oito tábuas com espaçamento de 22 pixels. i%2 alterna
    // cores entre índices pares e ímpares, sem produzir elementos interativos.
    for(let i=0;i<8;i++) {
      door.fillStyle(i%2 ? 0x775435 : 0x926b42).fillRect(-85+i*22,-254,20,254);
      door.lineStyle(1,0xb48a54).lineBetween(-80+i*22,-230,-80+i*22,-20);
    }
    g.fillStyle(0x536872).fillRect(-109,-285,218,24).fillRect(-110,-265,22,265).fillRect(88,-265,22,265).fillRect(-88,-160,176,20).fillRect(-88,-46,176,16);
    door.fillStyle(0x536872).fillRect(-88,-160,176,20).fillRect(-88,-46,176,16);
    for(let i=0;i<7;i++) g.fillStyle(i%2?0x26343e:0xe59748).fillRect(-90+i*28,-280,24,13);
    g.fillStyle(0x142932).fillRect(-68,-124,54,45);
    this.panel=scene.add.rectangle(-41,-101,38,24,0x399bb5);
    // map transforma cada deslocamento horizontal em uma luz do Phaser. O
    // espalhamento ... insere os três objetos individualmente no contêiner.
    this.lights=[-62,0,62].map(x=>scene.add.rectangle(x,-247,20,7,0xe59748));
    this.label=scene.add.text(0,-310,'PORTÃO • BLOQUEADO',{fontFamily:'monospace',fontSize:'17px',color:'#edb47b'}).setOrigin(0.5);
    this.add([g,door,this.panel,...this.lights,this.label]);
  }
  // Delega a animação de abertura e o retorno de conclusão ao sistema visual.
  open(onComplete) { return openGate(this.scene,this,onComplete); }
  // Atualiza luzes e disponibilidade; a liberação ocorre quando a contagem é três.
  // count é o número de terminais ativados. A comparação estrita com 3 define
  // unlocked; não há liberação automática enquanto a contagem for diferente.
  setProgress(count) {
    this.unlocked=count===3;
    // forEach visita cada luz e seu índice. O ternário escolhe verde quando o
    // índice está abaixo da contagem e a cor de espera caso contrário.
    this.lights.forEach((light,index)=>light.setFillStyle(index<count ? 0x8ce6a8 : 0xe59748));
    this.panel.setFillStyle(this.unlocked?0x8ce6a8:0x399bb5);
    this.label.setText(this.unlocked?'PORTÃO • LIBERADO':'PORTÃO • BLOQUEADO').setColor(this.unlocked?'#a5edbd':'#edb47b');
  }
  // Confere se o jogador está próximo do portão na horizontal e na vertical.
  // Math.abs elimina o sinal das diferenças. A interação exige menos de 120
  // pixels na horizontal e menos de 70 entre a base do corpo e a posição do portão.
  isNear(player) { return Math.abs(player.x-this.x)<120 && Math.abs(player.body.bottom-this.y)<70; }
  // Informa a ação disponível de acordo com o estado do portão.
  prompt() { return this.unlocked?'[E] ACESSAR SERRARIA':'[E] PORTÃO BLOQUEADO • ATIVE AS 3 REDES'; }
}
