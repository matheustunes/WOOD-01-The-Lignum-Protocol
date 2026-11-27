// Prioridade visual e de ação. A física nunca depende do tamanho de um frame.
export default class PlayerStateMachine {
  static resolve(player) {
    const { motor, combo, now, body } = player;
    if (player.isDead()) return 'DEATH';
    if (now < player.hurtUntil) return 'HURT';
    if (combo.active) return combo.step.state;
    if (motor.dashing) return 'DASH';
    if (motor.sliding) return 'SLIDE';
    if (!body.blocked.down) {
      if (motor.wallSliding) return 'WALL_SLIDE';
      if (now < motor.wallJumpUntil) return 'WALL_JUMP';
      if (body.velocity.y < 0) {
        if (player.jumps === 2) return 'DOUBLE_JUMP';
        return now < motor.jumpStartUntil ? 'JUMP_START' : 'JUMP_RISE';
      }
      return 'FALL';
    }
    if (now < motor.interactUntil) return 'INTERACT';
    if (now < motor.landUntil) return 'LAND';
    if (now < motor.brakeUntil) return 'BRAKE';
    if (now < motor.startRunUntil && motor.direction) return 'START_RUN';
    const speed = Math.abs(body.velocity.x);
    return speed > 130 ? 'RUN' : speed > 10 ? 'WALK' : 'IDLE';
  }
}
