/* Configurações compartilhadas pelo ponto de entrada e pelos componentes do
 * jogador. Importar Phaser dá acesso às constantes usadas no objeto de jogo. */
import Phaser from 'phaser';

// const impede a reatribuição do identificador. WIDTH e HEIGHT são as dimensões
// lógicas da área de jogo em pixels, independentemente do tamanho físico da tela.
export const WIDTH = 1280;
export const HEIGHT = 720;
// Object.freeze impede alteração direta das propriedades deste objeto. Os
// componentes consultam estes limites e valores base: velocidade, aceleração,
// vida, dano, alcance e tempos associados ao personagem.
// speed e jumpSpeed são limites de velocidade; acceleration e drag controlam
// aceleração e desaceleração horizontal. maxJumps e maxHP limitam saltos e vida;
// damage/reach definem dano e alcance base. attackCooldown, invulnerability e
// hurtDuration são durações; knockback define a intensidade do impulso por dano.
export const PLAYER = Object.freeze({ speed: 300, acceleration: 1800, drag: 2200, jumpSpeed: 570, maxJumps: 2, maxHP: 100, damage: 20, attackCooldown: 430, reach: 56, invulnerability: 900, hurtDuration: 240, knockback: 250 });
// Cores são números hexadecimais RGB usados pelas cenas e pela configuração.
export const COLORS = { background: 0x0b171a, mint: 0x93edb0, wood: 0xa77443 };
// Phaser.Game recebe este objeto. AUTO permite ao Phaser escolher o renderizador;
// parent identifica o elemento HTML, e pixelArt solicita exibição adequada a pixels.
export const gameConfig = {
  type: Phaser.AUTO,
  // O Phaser insere o canvas no elemento HTML com id game. width/height usam
  // as dimensões lógicas; backgroundColor preenche a área ainda não desenhada.
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.background,
  pixelArt: true,
  // Habilita o plugin Gamepad para cenas que consultam a camada WoodInput.
  input: { gamepad: true },
  // FIT ajusta a área lógica à janela preservando proporção; CENTER_BOTH
  // centraliza a área. A física Arcade aplica gravidade vertical positiva e
  // debug:false impede o desenho de diagnóstico dos corpos durante o jogo.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 1100 }, debug: false } },
};
