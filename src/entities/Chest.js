// Define um baú interativo com recompensa, aparência e resposta visual de abertura.
// Esta implementação da floresta original desenha o baú como Container.
// A cena chama as consultas de proximidade e interact ao tratar a entrada.
import Phaser from 'phaser';
import {inputDevice} from '../systems/WoodInput.js';
// Um contêiner Phaser reúne a tampa, a fechadura e os dados de cada baú.
export default class Chest extends Phaser.GameObjects.Container {
  // Recebe a cena, as coordenadas e recompensas do mapa e o índice do baú.
  constructor(scene, data, index) {
    // super inicializa a classe Phaser herdada na posição do mapa; add.existing
    // a inclui na cena e setDepth(2) define sua ordem relativa de desenho.
    super(scene, data.x, data.y); scene.add.existing(this); this.setDepth(2);
    // Object.assign copia campos para esta instância. reward e upgrade vêm do
    // mapa, Boolean normaliza secret, opened começa falso e index identifica o baú.
    Object.assign(this, { reward: data.reward, upgrade: data.upgrade, secret: Boolean(data.secret), opened: false, index });
    // Graphics desenha em coordenadas locais; add:false mantém o objeto fora da
    // lista da cena até ser agrupado no contêiner com tampa e fechadura.
    const g = scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x926239).fillRect(-27,-35,54,35);g.fillStyle(0x415966).fillRect(-28,-29,56,6).fillRect(-28,-9,56,5);
    this.lid = scene.add.rectangle(0,-38,58,9,0xb68750);
    this.lock = scene.add.rectangle(0,-23,9,14,0x6bd9fa);
    this.add([g,this.lid,this.lock]);
  }
  // Expõe o estado de abertura para os sistemas que consultam a interação.
  get activated() { return this.opened; }
  // Compara distâncias horizontais e verticais antes de oferecer a interação.
  // Math.abs remove o sinal das diferenças. Ambas as condições precisam ser
  // verdadeiras: distância horizontal menor que 65 e distância vertical menor
  // que 50 pixels entre a base do corpo do jogador e a posição do baú.
  isNear(player) { return Math.abs(player.x-this.x)<65 && Math.abs(player.body.bottom-this.y)<50; }
  // A indicação desaparece depois que o baú é aberto.
  prompt() { return this.opened?'':'E — Abrir'; }
  // Aplica a recompensa uma única vez e anima a abertura com partículas.
  // Devolve texto para a interface. Se aberto, retorna string vazia; caso
  // contrário marca primeiro a abertura para impedir aplicação duplicada.
  interact() {
    if (this.opened) return '';
    // apply trata uma recompensa temporária e unlock uma melhoria permanente;
    // a cor verde, o tween e as partículas dão retorno visual à interação.
    this.opened=true;this.scene.player.powerUps.apply(this.reward);this.scene.player.powerUps.unlock(this.upgrade);this.lock.setFillStyle(0x93edb0);
    // Tween interpola a tampa até y=-51 e ângulo -12 em 220 ms; não altera
    // o progresso. emitParticleAt solicita oito partículas na posição do baú.
    this.scene.tweens.add({targets:this.lid,y:-51,angle:-12,duration:220});
    this.scene.effects.emitParticleAt(this.x,this.y-35,8);
    // Um baú secreto também solicita conclusão da missão secret. O ternário
    // final escolhe a mensagem por upgrade ou reward e adapta RT/U ao dispositivo.
    if(this.secret)this.scene.missions.complete('secret');
    return this.upgrade ? {doubleCut:'Corte Duplo desbloqueado',doubleShot:'Disparo Duplo desbloqueado',overcharge:`Sobrecarga desbloqueada: segure ${inputDevice.current==='xbox'?'RT':'U'}`}[this.upgrade] : {repair:'Kit de reparo: +30 HP',shield:'Escudo tecnológico: 8 segundos',attack:'Corte aprimorado: 10 segundos'}[this.reward];
  }
}
