/* Constrói camadas procedurais da floresta original que se deslocam em ritmos
 * diferentes com a câmera. drawTree fornece o desenho das árvores em Graphics. */
import { drawTree } from './ForestDecorations.js';

// Este componente mantém apenas objetos visuais. A cena controla a câmera e
// os objetos Phaser usam scroll factors para produzir o efeito de profundidade.
export default class ForestParallax {
  // Recebe a cena, largura do mundo e altura opcional em pixels. A altura
  // padrão é 720; this.layers guarda os três objetos Graphics criados abaixo.
  constructor(scene, width, height = 720) {
    // map chama o callback para cada fator e reúne os retornos em um array.
    // factor controla quanto a camada acompanha a câmera; index distingue níveis.
    this.layers = [0.16, 0.42, 0.78].map((factor, index) => {
      // add.graphics cria um objeto de desenho. setScrollFactor aplica o fator
      // horizontal e 40% dele na vertical; depth ordena as camadas atrás da ação.
      const g = scene.add.graphics().setScrollFactor(factor, factor * 0.4).setDepth(-6 + index);
      // extent amplia a área desenhada conforme a largura do mundo e o fator;
      // os 400 pixels extras estendem o fundo além do limite calculado.
      const extent = 1280 + (width - 1280) * factor + 400;
      // Só a camada mais distante preenche o fundo e desenha o círculo de luz.
      if (index === 0) {
        g.fillStyle(0x173334).fillRect(0, 0, extent, height);
        g.fillStyle(0x90b6a0, 0.13).fillCircle(1050, 170, 85);
      }
      // O espaçamento é 390 para a camada mais próxima e 220 para as demais.
      // O laço termina quando a próxima árvore ultrapassaria a extensão calculada.
      for (let i = 0; i * (index === 2 ? 390 : 220) < extent; i++) {
        // Cada x é derivado do índice e deslocado 80 pixels à esquerda. drawTree
        // recebe posição, dimensões e uma indicação de camada distante; o resto
        // i % 3 varia a altura de forma repetível, sem usar números aleatórios.
        const x = i * (index === 2 ? 390 : 220) - 80;
        drawTree(g, x, 1150, index === 2 ? 95 : 48 + index * 18, 900 + (i % 3) * 65, index === 0);
        // As duas camadas posteriores também recebem linhas e pequenos pontos
        // luminosos, desenhados no mesmo Graphics com coordenadas relativas a x.
        if (index > 0) {
          g.lineStyle(3, 0x172c32).beginPath().moveTo(x + 30, 275).lineTo(x + 170, 345).lineTo(x + 420, 255).strokePath();
          g.fillStyle(0x66d9ee, 0.6).fillRect(x + 167, 339, 6, 6);
        }
      }
      // O ternário escolhe a transparência por índice. return fornece o Graphics
      // ao map, que o inclui em this.layers para uso posterior.
      g.setAlpha(index === 0 ? 0.8 : index === 1 ? 0.58 : 0.8);
      return g;
    });
  }
}
