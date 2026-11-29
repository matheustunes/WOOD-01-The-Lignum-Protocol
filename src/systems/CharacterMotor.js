/** CharacterMotor.js — integra comandos do jogador às velocidades e ao corpo Arcade.
 * Mantém janelas temporais de salto, dash, aterrissagem e deslocamento na parede;
 * o objeto Player fornece entrada, efeitos, estado de combate e corpo físico.
 */
import Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig.js';
import { MOVEMENT as M } from '../config/characterConfig.js';

/** Componente de movimento composto pelo Player; não cria uma cena ou corpo próprio. */
export default class CharacterMotor {
  /** @param {object} player Personagem que fornece corpo físico e entradas. */
  constructor(player) {
    // A composição mantém uma referência ao Player em vez de criar outro corpo.
    // Os estados booleanos indicam ações em curso; os valores terminados em Until
    // ou ReadyAt guardam instantes do relógio do jogador, não durações isoladas.
    this.player = player; this.direction = 0; this.previousDirection = 0;
    this.dashing = this.sliding = this.wallSliding = false;
    this.dashUntil = this.dashReadyAt = this.wallJumpUntil = this.landUntil = 0;
    this.startRunUntil = this.brakeUntil = this.jumpStartUntil = this.interactUntil = 0;
    // -Infinity garante que nenhum prazo anterior seja considerado válido na
    // primeira atualização. As listas agrupam teclas equivalentes de salto e dash.
    this.lastGrounded = -Infinity; this.jumpPendingUntil = -Infinity;
    this.wasGrounded = false; this.airDashUsed = false; this.jumpCut = true;
    this.jumpKeys = [player.keys.jump, player.keys.up, player.arrows.up];
    this.dashKeys = [player.keys.dash, player.keys.shift];
  }
  /** Verifica se há espaço para restaurar a altura do corpo após deslizar. @returns {boolean} */
  canStand() {
    const p = this.player, b = p.body;
    // Estima o retângulo ocupado pelo personagem em pé a partir da base atual.
    // A margem de um pixel evita tratar o contato exato com o chão como invasão.
    // As quatro comparações da função abaixo implementam interseção de retângulos.
    const left = b.left + 1, right = b.right - 1, top = b.bottom - 76, bottom = b.bottom - 1;
    const overlaps = other => other !== b && other.enable && left < other.right && right > other.left && top < other.bottom && bottom > other.top;
    // Verifica tanto corpos estáticos quanto corpos dinâmicos imóveis: ambos
    // podem formar um teto que impeça a volta à altura normal após o deslize.
    for (const other of p.scene.physics.world.staticBodies.entries) if (overlaps(other)) return false;
    for (const other of p.scene.physics.world.bodies.entries) if (other.immovable && overlaps(other)) return false;
    return true;
  }
  /** Ajusta a caixa do corpo preservando sua base e o histórico de posições do Arcade. @param {boolean} value */
  setSliding(value) {
    if (value === this.sliding) return;
    this.sliding = value;
    const b = this.player.body;
    const bottom=b.bottom, oldY=b.position.y;
    // setSize altera a caixa de colisão do Arcade; setOffset a posiciona dentro
    // do sprite. O ternário escolhe a altura e o deslocamento do estado desejado.
    b.setSize(36, value ? M.slideHeight : 76, false).setOffset(14, value ? 80 - M.slideHeight : 4);
    // A mudança de offset não é movimento: ajustar também os históricos do Arcade.
    b.position.y=bottom-b.height;
    const shift=b.position.y-oldY;
    b.prev.y+=shift;b.prevFrame.y+=shift;b.autoFrame.y+=shift;b.updateCenter();
  }
  /** Identifica uma parede estática alta em contato lateral. @returns {number} -1, 0 ou 1 conforme o lado. */
  wallDirection() {
    const b = this.player.body;
    // blocked é preenchido pelo Arcade depois das colisões. O sinal identifica
    // a parede à esquerda (-1) ou à direita (1); zero significa ausência de contato.
    const side = b.blocked.left ? -1 : b.blocked.right ? 1 : 0;
    if (!side) return 0;
    // Percorre corpos estáticos e ignora paredes desabilitadas, baixas ou sem
    // sobreposição vertical suficiente. A distância horizontal usa abs para
    // comparar proximidade independentemente da posição relativa.
    for (const wall of this.player.scene.physics.world.staticBodies.entries) {
      if (!wall.enable || wall.height < 120 || b.bottom <= wall.top + 20 || b.top >= wall.bottom - 20) continue;
      const distance = side < 0 ? Math.abs(b.left - wall.right) : Math.abs(b.right - wall.left);
      if (distance < 5) return side;
    }
    return 0;
  }
  /** Encerra o dash e restaura gravidade, atrito e limite de velocidade horizontal. */
  stopDash() {
    // Ao sair do dash, restaurar os parâmetros é necessário porque sua execução
    // suspende gravidade e altera os limites de velocidade do corpo Arcade.
    if (!this.dashing) return;
    this.dashing = false;
    this.player.body.setAllowGravity(true);
    this.player.setDragX(M.drag);
    this.player.setMaxVelocity(PLAYER.speed, M.maxFall);
    this.player.setVelocityX(Phaser.Math.Clamp(this.player.body.velocity.x, -PLAYER.speed, PLAYER.speed));
  }
  /** Cancela dash, deslizamento na parede e salto aguardando execução. */
  cancel() { this.stopDash(); this.wallSliding = false; this.jumpPendingUntil = -Infinity; }
  /** Limpa estados temporários de movimento; só levanta se houver espaço. */
  reset() {
    this.cancel(); if (this.sliding && this.canStand()) this.setSliding(false);
    this.airDashUsed = false; this.lastGrounded = -Infinity; this.wasGrounded = false;
    this.landUntil = this.wallJumpUntil = this.interactUntil = 0;
  }
  /** Executa salto normal, duplo ou afastando-se da parede. @param {number} wall Lado da parede ou zero. @returns {boolean} */
  jump(wall) {
    const p = this.player, now = p.now;
    // Se estiver deslizando, levantar é condição para executar o salto. false
    // sinaliza que o comando não foi aplicado por falta de espaço.
    if (this.sliding) { if (!this.canStand()) return false; this.setSliding(false); }
    // No salto de parede, inverter o sinal afasta o personagem da superfície.
    // O bloqueio temporário preserva esse impulso antes de devolver o controle lateral.
    if (wall) {
      p.setDragX(0).setMaxVelocity(M.wallJumpSpeed, M.maxFall).setVelocity(-wall * M.wallJumpSpeed, -PLAYER.jumpSpeed);
      p.facing = -wall; p.jumps = 1; this.wallJumpUntil = now + M.wallJumpLock;
    } else {
      // Considera primeiro salto tanto o contato atual com o chão quanto uma
      // saída recente dentro do coyote time. Depois disso, respeita maxJumps.
      const first = p.body.blocked.down || now - this.lastGrounded <= M.coyoteTime;
      if (!first && p.jumps >= PLAYER.maxJumps) return false;
      p.jumps = first ? 1 : p.jumps + 1;
      p.setVelocityY(-PLAYER.jumpSpeed);
      if (p.jumps === 2) p.scene.combatEffects?.doubleJump(p.x, p.body.bottom);
    }
    this.jumpPendingUntil = -Infinity; this.lastGrounded = -Infinity;
    this.jumpCut = false; this.jumpStartUntil = now + 100;
    p.visual.jumpRestart = true; return true;
  }
  /** Processa entradas e estados por quadro, aplicando o movimento ao corpo Arcade. */
  update() {
    const p = this.player, now = p.now, b = p.body;
    let pressed = null;
    // JustDown detecta somente o primeiro quadro de pressão. O adaptador de
    // entrada também fornece a ação de controle, com isUp para cortar o salto.
    for (const key of this.jumpKeys) if (Phaser.Input.Keyboard.JustDown(key)) pressed = key;
    if(p.inputActions.just('jump'))pressed={get isUp(){return !p.inputActions.down('jump');}};
    let dash = false;
    for (const key of this.dashKeys) if (Phaser.Input.Keyboard.JustDown(key)) dash = true;
    dash ||= p.inputActions.just('dash');
    // Number converte booleanos em 0 ou 1: direita menos esquerda resulta em
    // 1, -1 ou 0; teclas opostas simultâneas também se anulam.
    this.direction = Number(p.keys.right.isDown || p.arrows.right.isDown || p.inputActions.down('right')) - Number(p.keys.left.isDown || p.arrows.left.isDown || p.inputActions.down('left'));
    // Contato com o chão reinicia o salto e o dash aéreo; coyote time tolera uma saída recente.
    const grounded = b.blocked.down;
    if (grounded) {
      p.jumps = 0; this.lastGrounded = now; this.airDashUsed = false;
      if (!this.wasGrounded) this.landUntil = now + M.landDuration;
    } else if (now - this.lastGrounded > M.coyoteTime && p.jumps === 0) p.jumps = 1;
    this.wasGrounded = grounded;
    // O buffer conserva o pedido até o prazo definido, permitindo aceitar um
    // salto pressionado pouco antes de surgir uma condição válida para executá-lo.
    if (pressed) { this.jumpPendingUntil = now + M.jumpBuffer; this.jumpKey = pressed; }
    this.wallSliding = false;
    if (p.isDead() || now < p.hurtUntil) { this.cancel(); p.setAccelerationX(0); return; }
    // Dash suspende a gravidade até o prazo terminar ou ocorrer bloqueio lateral.
    if (this.dashing && (now >= this.dashUntil || b.blocked.left || b.blocked.right)) this.stopDash();
    // Para iniciar, exige comando, ausência de deslize/combo, cooldown vencido e
    // chão ou dash aéreo ainda não utilizado. Define prazo e desativa gravidade.
    if (dash && !this.dashing && !this.sliding && !p.combo.active && now >= this.dashReadyAt && (grounded || !this.airDashUsed)) {
      this.dashing = true; this.dashUntil = now + M.dashDuration; this.dashReadyAt = now + M.dashCooldown;
      this.dashDirection = this.direction || p.facing; this.airDashUsed = !grounded;
      p.facing = this.dashDirection; b.setAllowGravity(false);p.setMaxVelocity(M.dashSpeed,M.maxFall);
    }
    if (this.dashing) { p.setDragX(0).setAccelerationX(0).setVelocity(this.dashDirection * M.dashSpeed,0); return; }
    // O deslize começa em solo, com direção e sem combo ativo. O corpo só volta
    // à altura normal após a duração mínima e quando canStand encontra espaço.
    const crouch = p.keys.slide.isDown || p.inputActions.down('slide');
    if (!this.sliding && grounded && crouch && this.direction && !p.combo.active) {
      this.setSliding(true); this.slideUntil = now + M.slideDuration; this.slideDirection = this.direction;
      p.setVelocityX(this.slideDirection * M.slideSpeed);
    }
    if (this.sliding && !crouch && now >= this.slideUntil && this.canStand()) this.setSliding(false);
    // A janela de salto armazena o comando e permite aplicá-lo quando houver condição válida.
    const wall = !grounded ? this.wallDirection() : 0;
    if (now <= this.jumpPendingUntil) this.jump(wall);
    // Soltar o botão durante a subida reduz a velocidade vertical uma única vez,
    // oferecendo saltos mais curtos sem alterar a gravidade global da cena.
    if (!this.jumpCut && this.jumpKey?.isUp) {
      if (b.velocity.y < M.jumpCutLimit) p.setVelocityY(b.velocity.y * M.jumpCut);
      this.jumpCut = true;
    }
    // Só limita a queda quando há parede, direção pressionada contra ela e
    // velocidade descendente, fora da trava aplicada após salto de parede.
    this.wallSliding = Boolean(wall && this.direction === wall && b.velocity.y > 0 && now >= this.wallJumpUntil);
    if (this.wallSliding) p.setVelocityY(Math.min(b.velocity.y, M.wallSlideSpeed));
    if (now < this.wallJumpUntil) { p.setAccelerationX(0); return; }
    // O ternário escolhe velocidade de deslize, deslocamento agachado ou corrida.
    // setMaxVelocity limita o corpo e setDragX configura desaceleração horizontal.
    const maximum = this.sliding ? (now < this.slideUntil ? M.slideSpeed : M.crawlSpeed) : PLAYER.speed;
    p.setMaxVelocity(maximum, M.maxFall).setDragX(M.drag);
    if (this.sliding && now < this.slideUntil) p.setAccelerationX(0).setVelocityX(this.slideDirection * maximum);
    else {
      // Ao inverter o sentido, usa a aceleração de frenagem; com combo ativo,
      // multiplica a aceleração por 0,8. Math.sign extrai o sentido da velocidade.
      const reverse = this.direction && Math.sign(b.velocity.x) === -this.direction && Math.abs(b.velocity.x) > 50;
      if ((reverse && this.previousDirection !== this.direction) || (!this.direction && this.previousDirection && Math.abs(b.velocity.x) > 100)) this.brakeUntil = now + M.brakeDuration;
      if (this.direction && !this.previousDirection && Math.abs(b.velocity.x) < 20) this.startRunUntil = now + M.startRunDuration;
      p.setAccelerationX(this.direction * (reverse ? M.braking : M.acceleration) * (p.combo.active ? .8 : 1));
    }
    if (this.direction && !p.combo.active) p.facing = this.direction;
    this.previousDirection = this.direction;
  }
}
