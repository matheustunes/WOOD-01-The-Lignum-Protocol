// Representa um terminal da floresta e registra sua contribuição na missão.
import Phaser from 'phaser';
import {activateTerminal} from '../systems/ObjectAnimations.js';

// O contêiner do Phaser reúne os elementos visuais e consulta o gerenciador de missões.
export default class Terminal extends Phaser.GameObjects.Container {
  // Recebe a cena, posição, número do terminal e sistema que guarda o progresso.
  constructor(scene, x, y, index, missions) {
    // A herança de Container permite agrupar os elementos na mesma posição.
    // super inicializa a classe do Phaser; add.existing insere o objeto na cena.
    super(scene, x, y);
    scene.add.existing(this); this.setDepth(2);
    // index identifica este terminal e missions é a referência compartilhada ao
    // progresso; this conserva ambas para consultas posteriores de ativação.
    this.index = index; this.missions = missions;
    // Graphics recebe coordenadas locais ao contêiner. add:false evita inserir
    // o desenho separadamente na cena antes de adicioná-lo ao próprio terminal.
    const g = scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x775232).fillRect(-25,-74,50,74);
    g.fillStyle(0xb88a53).fillRect(-21,-71,5,66);
    g.fillStyle(0x3a505b).fillRect(-29,-68,58,48).fillRect(-31,-8,62,8);
    g.fillStyle(0x122936).fillRect(-22,-61,44,34);
    this.screen = scene.add.rectangle(0,-44,32,20,0x61d8ff);
    this.light = scene.add.rectangle(19,-15,5,5,0xe59748);
    this.label = scene.add.text(0,-92,`REDE 0${index}`,{fontFamily:'monospace',fontSize:'14px',color:'#a0c2c0'}).setOrigin(0.5);
    this.add([g,this.screen,this.light,this.label]);
  }
  // Limita a interação à proximidade horizontal e à altura do jogador.
  // Math.abs calcula a distância sem sinal; && exige proximidade em ambos os
  // eixos: 85 pixels na horizontal e 65 entre a base do corpo e o terminal.
  isNear(player) { return Math.abs(player.x-this.x)<85 && Math.abs(player.body.bottom-this.y)<65; }
  // Consulta o identificador único para não contar o mesmo terminal duas vezes.
  // Getter consultado como propriedade. A chave interpolada inclui index para
  // distinguir contribuições, e hasContribution retorna o estado na missão.
  get activated() { return this.missions.hasContribution('restore', `terminal-${this.index}`); }
  // Registra a contribuição e altera a aparência apenas se a missão aceitar a ativação.
  interact() {
    // A missão usa terminal e índice como chave de contribuição. A primeira
    // verificação impede duplicação; a segunda respeita a disponibilidade da missão.
    if (this.activated) return 'Terminal já conectado à rede.';
    if (!this.missions.updateProgress('restore', `terminal-${this.index}`)) return 'Terminal indisponível.';
    // A mudança de cor e o callback visual comunicam a ativação; o progresso
    // já foi registrado pelo gerenciador de missões antes desses efeitos.
    this.screen.setFillStyle(0x8ce6a8); this.light.setFillStyle(0x8ce6a8);
    // setText e setColor atualizam a indicação do contêiner; activateTerminal
    // delega efeitos à função visual, sem substituir o registro de progresso.
    this.label.setText(`REDE 0${this.index} • ON`).setColor('#a5edbd');
    activateTerminal(this.scene,this);
    return `TERMINAL 0${this.index} CONECTADO`;
  }
  // Esconde a indicação quando o terminal já está ativado.
  prompt() { return this.activated ? '' : 'E — Ativar'; }
}
