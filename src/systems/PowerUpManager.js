// Centraliza melhorias permanentes e efeitos temporários associados ao jogador.
import {PLAYER} from '../config/gameConfig.js';
// O jogador fornece vida e relógio para aplicar e consultar os efeitos.
export default class PowerUpManager {
  // Guarda o jogador, os prazos dos efeitos e o conjunto de melhorias liberadas.
  // O parâmetro player é a instância que possui este gerenciador. Set armazena
  // melhorias sem duplicatas; prazos iniciados em zero representam efeitos inativos
  // quando o relógio do jogador já está nesse instante ou além dele.
  constructor(player) { this.player = player; this.shieldUntil = 0; this.attackUntil = 0; this.upgrades=new Set(); }
  // O escudo está ativo enquanto seu prazo for maior que o relógio do jogador.
  get shield() { return this.player.now < this.shieldUntil; }
  // O reforço de ataque expira quando o relógio alcança o prazo armazenado.
  get attack() { return this.player.now < this.attackUntil; }
  // Calcula o dano atual a partir do dano base e do reforço temporário.
  // O getter é consultado como propriedade. O ternário escolhe 1,5 enquanto o
  // reforço está ativo e 1 caso contrário; a multiplicação parte do dano base.
  get damage() { return PLAYER.damage * (this.attack ? 1.5 : 1); }
  // Adiciona apenas melhorias reconhecidas; o conjunto evita duplicações.
  unlock(type) { if (['doubleCut','doubleShot','overcharge'].includes(type)) this.upgrades.add(type); }
  // Informa se uma melhoria permanente já foi desbloqueada.
  has(type) { return this.upgrades.has(type); }
  // Aplique cura ou defina o prazo do efeito escolhido, desde que o jogador esteja vivo.
  apply(type) {
    // Se o jogador estiver derrotado, return false encerra o método antes de
    // qualquer cura ou alteração dos prazos dos efeitos.
    if (this.player.isDead()) return false;
    // === compara o tipo sem conversão. A cura é imediata; os outros casos
    // guardam agora + duração em milissegundos: 8000 para escudo e 10000 para ataque.
    if (type === 'repair') this.player.heal(30);
    else if (type === 'shield') this.shieldUntil = this.player.now + 8000;
    else if (type === 'attack') this.attackUntil = this.player.now + 10000;
    else return false;
    return true;
  }
  // Monta o texto com os segundos restantes dos efeitos ativos.
  get label() {
    // A arrow function recebe um prazo em milissegundos. A subtração calcula o
    // tempo restante, /1000 converte para segundos, ceil arredonda para cima e
    // max impede que a interface mostre um tempo negativo.
    const seconds = until => Math.max(0, Math.ceil((until - this.player.now) / 1000));
    return `${this.shield ? `ESCUDO ${seconds(this.shieldUntil)}s  ` : ''}${this.attack ? `CORTE+ ${seconds(this.attackUntil)}s` : ''}`;
  }
}
