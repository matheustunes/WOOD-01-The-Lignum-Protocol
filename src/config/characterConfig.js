/* Parâmetros de movimento e combate consumidos por CharacterMotor e
 * ComboController. Este módulo fornece dados; ele não atualiza corpos ou cenas. */
// Object.freeze impede atribuir ou remover propriedades diretamente do objeto;
// ele não congela automaticamente objetos ou arrays internos.
// Velocidades e aceleração pertencem ao Arcade; durações e janelas são em ms.
export const MOVEMENT = Object.freeze({
  acceleration: 2100, braking: 3600, drag: 2400, maxFall: 850,
  // coyoteTime tolera salto logo após deixar o chão; jumpBuffer conserva um
  // comando recente. jumpCut multiplica a velocidade ao soltar o salto cedo.
  coyoteTime: 100, jumpBuffer: 120, jumpCut: .5, jumpCutLimit: -180,
  // dashSpeed é a velocidade; dashDuration limita a execução e dashCooldown
  // define o intervalo até outra tentativa de dash.
  dashSpeed: 620, dashDuration: 150, dashCooldown: 650,
  // O deslize tem velocidade inicial, velocidade de rastejo, duração e altura
  // do corpo; a volta à altura normal ainda depende do espaço disponível.
  slideSpeed: 420, crawlSpeed: 180, slideDuration: 450, slideHeight: 38,
  // Limites de parede controlam queda, impulso lateral e bloqueio de comando
  // após o salto. Os demais prazos dirigem estados visuais de movimento.
  wallSlideSpeed: 110, wallJumpSpeed: 360, wallJumpLock: 140,
  landDuration: 160, startRunDuration: 110, brakeDuration: 120,
});

// Os três golpes usam os seis frames reais existentes; artes próprias estão pendentes.
// Cada objeto representa um dos três golpes: state identifica a animação,
// duration é o tempo total, chainOpen a abertura para enfileirar o próximo,
// damage e reach são dano e alcance e activeFrames delimita a janela de impacto.
export const COMBO_STEPS = Object.freeze([
  { state: 'ATTACK_1', duration: 250, chainOpen: 100, damage: 20, reach: 56, activeFrames: [2, 3] },
  { state: 'ATTACK_2', duration: 280, chainOpen: 100, damage: 24, reach: 60, activeFrames: [2, 3] },
  { state: 'ATTACK_3', duration: 360, chainOpen: 140, damage: 32, reach: 66, activeFrames: [2, 3] },
]);
// chainGrace mantém uma janela após golpes intermediários; os cooldowns
// controlam o intervalo mínimo do primeiro golpe e o descanso após o terceiro.
export const COMBO = Object.freeze({ chainGrace: 140, firstCooldown: 430, finisherCooldown: 260 });
