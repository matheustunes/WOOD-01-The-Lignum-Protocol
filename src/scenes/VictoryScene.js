/* Tela de conclusão da floresta original. Exibe um resumo opcional e oferece
 * retorno ao menu; não realiza a transição da campanha moderna entre fases. */
import Phaser from 'phaser';
import { button, panelBackground, textStyle } from '../systems/ui.js';

// Conclusão provisória apenas do setor 01; nenhuma segunda área é carregada.
// Scene herdada fornece os objetos visuais e o gerenciador de transições.
export default class VictoryScene extends Phaser.Scene {
  // A chave passada a super identifica esta cena para o Phaser.
  constructor() { super('VictoryScene'); }
  // A ação de voltar do controle solicita a entrada no menu principal.
  onPadBack() { this.scene.start('MenuScene'); }
  // Phaser chama create ao iniciar a cena. A desestruturação extrai o resumo
  // dos dados recebidos; = {} permite chamar a cena sem fornecer esse objeto.
  create({ missionSummary } = {}) {
    panelBackground(this);
    this.add.text(640, 240, 'FLORESTA CONCLUÍDA', { ...textStyle, fontSize: '44px', color: '#93edb0' }).setOrigin(0.5);
    this.add.text(640, 315, 'PRÓXIMO DESTINO: SERRARIA AUTOMATIZADA', { ...textStyle, fontSize: '24px' }).setOrigin(0.5);
    this.add.text(640, 365, 'Continuação em uma próxima etapa.', { ...textStyle, fontSize: '17px', color: '#93b5aa' }).setOrigin(0.5);
    button(this, 640, 420, 'VOLTAR AO MENU', () => this.scene.start('MenuScene'));
    // ?. evita acessar completed quando não há resumo. O texto adicional só
    // aparece quando a missão foi concluída; title vem do resumo recebido.
    if (missionSummary?.completed) this.add.text(640, 505, `MISSÃO CONCLUÍDA • ${missionSummary.title}\n3 TERMINAIS RESTAURADOS`, { ...textStyle, fontSize: '17px', color: '#93edb0', align: 'center', lineSpacing: 10 }).setOrigin(0.5);
  }
}
