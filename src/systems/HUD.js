/* Interface da floresta original: mostra vida, estado, pontuação, missão e
 * dicas contextuais. A cena e o jogador fornecem os dados exibidos. */
import { textStyle } from './ui.js';
import ContextualTips from './ContextualTips.js';
import {drawInterfaceFrame} from './InterfaceSkin.js';

// O componente cria objetos visuais Phaser e mantém referências para atualizá-los;
// ele não altera a vida, a pontuação ou o progresso das missões exibidos.
export default class HUD {
  // scene fornece fábrica de objetos, eventos e missões; player fornece vida e
  // efeitos. setScrollFactor(0) fixa os elementos à câmera, e depth organiza
  // sua sobreposição. O spread copia o estilo comum antes das opções específicas.
  constructor(scene, player) {
    this.player = player;
    this.scene = scene;
    drawInterfaceFrame(scene.add.graphics().setPosition(16,16).setScrollFactor(0).setDepth(10),310,90,'wood');
    drawInterfaceFrame(scene.add.graphics().setPosition(824,16).setScrollFactor(0).setDepth(10),440,106,'system');
    this.tips = new ContextualTips(scene,{x:24,y:125});
    this.label = scene.add.text(28, 26, '', { ...textStyle, color: '#93edb0', fontSize: '18px' }).setScrollFactor(0).setDepth(11);
    this.bar = scene.add.graphics().setScrollFactor(0).setDepth(11);
    this.state = scene.add.text(28, 76, '', { ...textStyle, fontSize: '13px' }).setScrollFactor(0).setDepth(11);
    this.powerStatus = scene.add.text(350,26,'',{...textStyle,fontSize:'14px',color:'#8edfff'}).setScrollFactor(0).setDepth(11);
    this.scoreLabel = scene.add.text(350,50,'',{...textStyle,fontSize:'14px'}).setScrollFactor(0).setDepth(11);
    this.objective = scene.add.text(840, 28, '', { ...textStyle, fontSize: '16px', color: '#b9e5cf', wordWrap: { width: 408 } }).setScrollFactor(0).setDepth(11);
    this.progress = scene.add.text(840, 60, '', { ...textStyle, fontSize: '14px' }).setScrollFactor(0).setDepth(11);
    this.network = scene.add.text(840, 88, '', { ...textStyle, fontSize: '14px', color: '#9be3e9' }).setScrollFactor(0).setDepth(11);
    // Callbacks guardados em atributos podem ser removidos depois com off.
    // updated renova os textos; completed mostra uma notificação da missão.
    this.onUpdated = () => this.updateMission();
    this.onComplete = objective => scene.notifications.show(`${objective.optional?'Extra':'Missão concluída'}: ${objective.compactTitle}`, { important: !objective.optional });
    scene.missions.on('updated', this.onUpdated);
    scene.missions.on('completed', this.onComplete);
    this.updateMission();
    this.update();
  }
  // Consulta a missão atual e monta os textos de título e progresso. filter
  // seleciona extras concluídos e length conta quantos dos três foram feitos.
  updateMission() {
    const objective = this.scene.missions.current;
    this.objective.setText(`MISSÃO: ${objective.compactTitle}`);
    this.progress.setText(`PROGRESSO: ${objective.progress}/${objective.total}`);
    const extras=['secret','machines','tunnel'].filter(id=>this.scene.missions.get(id)?.completed).length;
    this.network.setText(`TERMINAIS: ${this.scene.missions.get('restore').progress}/3 • EXTRAS ${extras}/3`);
  }
  // Chamado pela cena. Atualiza dicas e compara os textos anteriores antes de
  // redesenhar; assim, vida, pontos e estado só são alterados quando necessário.
  update() {
    this.tips.update();
    const power=this.player.powerUps.label;
    if(this.powerStatus.text!==power)this.powerStatus.setText(power);
    const score=`PONTOS ${this.scene.score}`;if(this.scoreLabel.text!==score)this.scoreLabel.setText(score);
    if (this.hp !== this.player.hp || this.maxHP !== this.player.maxHP) {
      this.hp = this.player.hp; this.maxHP = this.player.maxHP;
      this.label.setText(`WOOD  •  ${this.hp}/${this.maxHP} HP`);
      // clear apaga a barra anterior. A primeira forma é o fundo e a segunda
      // tem largura 270 * vida / vida máxima, proporcional à fração restante.
      this.bar.clear().fillStyle(0x26343e).fillRect(28, 54, 270, 12);
      this.bar.fillStyle(0x59b9f8).fillRect(28, 54, 270 * this.hp / this.maxHP, 12);
    }
    if (this.lastState !== this.player.state) {
      this.lastState = this.player.state;
      this.state.setText(this.lastState);
    }
  }
  // Remove exatamente os callbacks registrados no construtor, evitando manter
  // a HUD recebendo eventos após seu descarte ou ao reiniciar uma cena.
  destroy() {
    this.scene.missions.off('completed', this.onComplete);
    this.scene.missions.off('updated', this.onUpdated);
  }
}
