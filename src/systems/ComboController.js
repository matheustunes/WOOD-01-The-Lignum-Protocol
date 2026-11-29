/** ComboController.js — controla a sequência de três cortes e suas janelas temporais.
 * O Player mantém hitboxes e alvos atingidos; este componente coordena quando
 * cada golpe começa, aceita encadeamento e termina, independentemente do sprite.
 */
import { COMBO, COMBO_STEPS } from '../config/characterConfig.js';

/** Estado do combo composto pelo personagem e consultado pelo sistema de combate. */
export default class ComboController {
  /** @param {object} player Personagem que fornece relógio e hitbox. */
  constructor(player) {
    // this guarda atributos nesta instância: index identifica o golpe, active
    // informa se ele está em execução e queued registra um próximo comando aceito.
    // Os tempos são instantes absolutos do relógio do jogador; serial identifica
    // a sequência de golpes iniciados para os componentes que a consultam.
    this.player = player; this.index = 0; this.active = false; this.queued = false;
    this.startedAt = this.endsAt = this.chainUntil = this.readyAt = 0; this.serial = 0;
  }
  /** @returns {object} Configuração do golpe corrente. */
  // Getter permite consultar step como propriedade. O índice público começa em
  // 1; subtrair 1 acessa o array de configuração e max evita índice negativo.
  get step() { return COMBO_STEPS[Math.max(0, this.index - 1)]; }
  // O tempo do combate independe do sprite exibido e de sua velocidade de animação.
  /** @returns {number} Quadro lógico calculado a partir do tempo do golpe. */
  // O tempo decorrido é dividido pela duração para obter a fração do golpe.
  // Multiplicar por seis distribui essa fração em seis quadros lógicos; floor
  // descarta casas decimais e min limita o índice final a cinco.
  get hitFrame() { return Math.min(5, Math.floor(Math.max(0, this.player.now-this.startedAt)*6/this.step.duration)); }
  /** @returns {boolean} Indica se o instante atual pode causar dano. */
  // && exige que o golpe esteja ativo, ainda não tenha expirado e esteja em um
  // dos quadros permitidos. includes pesquisa esse quadro no array activeFrames.
  get hitActive() { return this.active && this.player.now < this.endsAt && this.step.activeFrames.includes(this.hitFrame); }
  /** Tenta iniciar ou enfileirar um golpe dentro das condições e janelas do combo. @returns {boolean} */
  press() {
    const p = this.player, now = p.now;
    // Uma sequência não pode começar durante morte, dano, dash, deslize ou
    // quando a cena deixou de estar ativa. O retorno false informa a recusa.
    if (p.isDead() || now < p.hurtUntil || p.motor.dashing || p.motor.sliding || !p.scene.scene.isActive()) return false;
    // Se o golpe ainda está ativo, o comando só é guardado depois da abertura
    // da janela de encadeamento e antes do término, até o segundo golpe.
    if (this.active) {
      if (this.index < 3 && now >= this.startedAt + this.step.chainOpen && now <= this.endsAt) {
        this.queued = true; return true;
      }
      return false;
    }
    // Entre dois golpes, chainUntil permite iniciar a próxima etapa mesmo
    // depois de a animação anterior terminar. Fora da janela, vale o cooldown.
    if (this.index > 0 && this.index < 3 && now <= this.chainUntil) return this.begin(this.index + 1);
    // Mesmo fora de uma sequência, readyAt impede novo primeiro golpe antes do
    // fim da espera. begin(1) é chamado somente quando ela terminou.
    if (now < this.readyAt) return false;
    return this.begin(1);
  }
  /** Inicia um golpe, fixa a direção e limpa os alvos atingidos anteriormente. @param {number} index Etapa de 1 a 3. @returns {boolean} */
  begin(index) {
    const p = this.player;
    // Cada chamada recebe a etapa 1..3; serial aumenta para distinguir golpes
    // iniciados, inclusive quando um observador não viu o quadro anterior.
    this.index = index; this.active = true; this.queued = false; this.serial++;
    // A duração vem da configuração da etapa. Math.max mantém o maior prazo
    // de espera, impedindo que um novo golpe reduza um cooldown já existente.
    this.startedAt = p.now; this.endsAt = p.now + this.step.duration;
    this.readyAt = Math.max(this.readyAt, p.now + COMBO.firstCooldown);
    // Congela a direção do ataque e esvazia os conjuntos de alvos: cada golpe
    // pode atingir novamente um alvo, mas não deve repetir dano indevidamente.
    p.attackFacing = p.facing; p.hitTargets.clear(); p.secondHitTargets.clear(); p.overchargedAttack=false; p.attackBox.body.enable = false;
    return true;
  }
  /** Encerra golpes expirados, aplica o intervalo final e inicia golpe enfileirado. */
  update() {
    // Sem golpe ativo, expirar a janela apaga o índice para que o próximo
    // comando recomece no primeiro golpe, em vez de continuar uma sequência antiga.
    if (!this.active) {
      if (this.player.now > this.chainUntil) this.index = 0;
      return;
    }
    if (this.player.now < this.endsAt) return;
    // Ao expirar endsAt, desativa a área de dano antes de decidir se existe
    // outra etapa a enfileirar. A apresentação não define essa janela física.
    this.active = false; this.player.disableAttackBox();
    // O terceiro golpe encerra a sequência com espera própria. Nos anteriores,
    // abre-se uma janela curta e um comando já enfileirado pode começar de imediato.
    if (this.index === 3) {
      this.readyAt = this.player.now + COMBO.finisherCooldown;
      this.chainUntil = 0;
    } else {
      this.chainUntil = this.player.now + COMBO.chainGrace;
      if (this.queued) this.begin(this.index + 1);
    }
  }
  /** Interrompe o combo, desativa a hitbox e aplica intervalo mínimo antes de outro ataque. */
  cancel() {
    this.active = false; this.queued = false; this.index = 0; this.chainUntil = 0;
    // No cancelamento, mantém pelo menos 180 ms até o próximo ataque, sem
    // diminuir um prazo maior que já estivesse registrado em readyAt.
    this.readyAt = Math.max(this.readyAt, this.player.now + 180);
    this.player.disableAttackBox();
  }
}
