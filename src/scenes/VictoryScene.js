import Phaser from 'phaser';
import { button, panelBackground, textStyle } from '../systems/ui.js';

// Conclusão provisória apenas do setor 01; nenhuma segunda área é carregada.
export default class VictoryScene extends Phaser.Scene {
  constructor() { super('VictoryScene'); }
  onPadBack() { this.scene.start('MenuScene'); }
  create({ missionSummary } = {}) {
    panelBackground(this);
    this.add.text(640, 240, 'FLORESTA CONCLUÍDA', { ...textStyle, fontSize: '44px', color: '#93edb0' }).setOrigin(0.5);
    this.add.text(640, 315, 'PRÓXIMO DESTINO: SERRARIA AUTOMATIZADA', { ...textStyle, fontSize: '24px' }).setOrigin(0.5);
    this.add.text(640, 365, 'Continuação em uma próxima etapa.', { ...textStyle, fontSize: '17px', color: '#93b5aa' }).setOrigin(0.5);
    button(this, 640, 420, 'VOLTAR AO MENU', () => this.scene.start('MenuScene'));
    if (missionSummary?.completed) this.add.text(640, 505, `MISSÃO CONCLUÍDA • ${missionSummary.title}\n3 TERMINAIS RESTAURADOS`, { ...textStyle, fontSize: '17px', color: '#93edb0', align: 'center', lineSpacing: 10 }).setOrigin(0.5);
  }
}
