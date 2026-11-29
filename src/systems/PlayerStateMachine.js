// Prioridade visual e de ação. A física nunca depende do tamanho de um frame.
// A classe agrupa a seleção do estado exibido sem criar um objeto físico.
// Outras partes consultam o resultado para escolher a animação correspondente.
export default class PlayerStateMachine {
  // static permite chamar resolve na classe. Recebe o personagem e devolve
  // uma string; a ordem dos retornos define a prioridade quando estados coincidem.
  static resolve(player) {
    // A desestruturação cria referências locais para movimento, combo, relógio
    // e corpo Arcade. now é usado para comparar prazos já calculados pelo jogador.
    const { motor, combo, now, body } = player;
    // Morte e dano prevalecem sobre ataque, dash e deslize. Cada return encerra
    // a função imediatamente e impede a avaliação das prioridades inferiores.
    if (player.isDead()) return 'DEATH';
    if (now < player.hurtUntil) return 'HURT';
    if (combo.active) return combo.step.state;
    if (motor.dashing) return 'DASH';
    if (motor.sliding) return 'SLIDE';
    // blocked.down é atualizado pelo Arcade em colisões inferiores. No ar, os
    // estados de parede têm prioridade; velocidade y negativa representa subida
    // porque a coordenada vertical cresce para baixo na tela.
    if (!body.blocked.down) {
      if (motor.wallSliding) return 'WALL_SLIDE';
      if (now < motor.wallJumpUntil) return 'WALL_JUMP';
      if (body.velocity.y < 0) {
        // Dois saltos indicam pulo duplo; no primeiro, o prazo jumpStartUntil
        // diferencia o início da subida do restante do movimento ascendente.
        if (player.jumps === 2) return 'DOUBLE_JUMP';
        return now < motor.jumpStartUntil ? 'JUMP_START' : 'JUMP_RISE';
      }
      return 'FALL';
    }
    // Em solo, prazos de interação, aterrissagem, frenagem e partida são
    // consultados nessa ordem, antes da classificação pela velocidade atual.
    if (now < motor.interactUntil) return 'INTERACT';
    if (now < motor.landUntil) return 'LAND';
    if (now < motor.brakeUntil) return 'BRAKE';
    if (now < motor.startRunUntil && motor.direction) return 'START_RUN';
    // abs descarta o sinal: tanto esquerda quanto direita usam a mesma escolha.
    // Os ternários retornam RUN acima de 130, WALK acima de 10 ou IDLE no restante.
    const speed = Math.abs(body.velocity.x);
    return speed > 130 ? 'RUN' : speed > 10 ? 'WALK' : 'IDLE';
  }
}
