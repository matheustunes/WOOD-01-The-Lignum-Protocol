/* Exibe avisos curtos na interface da floresta usando uma fila limitada.
 * Reutiliza um texto e uma moldura, respeita diálogos e evita avisos repetidos. */
import {soundEvent} from './AudioManager.js';
import {drawInterfaceFrame,voiceKind} from './InterfaceSkin.js';
// Um único Text reutilizado. Fades pelo delta da cena: sem timers ou tweens extras.
// Cada instância pertence a uma cena e mantém relógio próprio, aviso ativo,
// fila e histórico; não altera o progresso que originou as notificações.
export default class NotificationManager {
  // scene fornece a fábrica de objetos e o áudio. now soma o tempo recebido em
  // update; Map guarda o último instante de cada texto, e queue guarda avisos
  // aguardando apresentação. setScrollFactor(0) fixa a interface à câmera.
  constructor(scene) {
    this.scene = scene; this.now = 0; this.active = null; this.queue = []; this.history = new Map();
    this.frame = scene.add.graphics().setScrollFactor(0).setDepth(19).setVisible(false);
    this.text = scene.add.text(36, 688, '', {
      fontFamily: 'monospace', fontSize: '16px', color: '#c7ece2',
      wordWrap: { width: 820 },
    }).setOrigin(0, 1).setScrollFactor(0).setDepth(20).setVisible(false);
  }
  // Recebe texto e opções desestruturadas: important define prioridade,
  // duration limita a apresentação e cooldown evita repetição, em milissegundos.
  // Retorna true se aceitar o aviso ou false quando ele for vazio, duplicado,
  // estiver no intervalo de repetição ou não couber na fila.
  show(text, { important = false, duration = 2500, cooldown = 6000 } = {}) {
    if (!text?.trim()) return false;
    // trim remove espaços nas extremidades e a expressão regular reúne espaços
    // consecutivos. Essa chave normalizada permite identificar o mesmo aviso.
    const key = text.trim().replace(/\s+/g, ' ');
    if (this.active?.key === key || this.queue.some(item => item.key === key)) return false;
    // ?? usa -Infinity quando a chave não tem histórico; assim, a primeira
    // apresentação não é bloqueada pelo intervalo configurado.
    if (this.now - (this.history.get(key) ?? -Infinity) < cooldown) return false;
    // Limita o texto a 150 caracteres, garante duração mínima de 600 ms e marca
    // prazo de expiração na fila. Os valores ficam no objeto criado para o aviso.
    const item = { key, text: key.length > 150 ? `${key.slice(0, 147)}…` : key, important, duration: Math.max(600, duration), elapsed: 0, expires: this.now + 8000 };
    // Um aviso importante pode substituir um aviso comum. Caso contrário,
    // unshift coloca importantes no início e push acrescenta comuns ao final.
    if (!this.active || (important && !this.active.important)) this.present(item);
    else if (this.queue.length < 3) important ? this.queue.unshift(item) : this.queue.push(item);
    else return false;
    this.history.set(key, this.now);
    // Map preserva ordem de inserção; keys().next().value obtém a primeira
    // chave para limitar o tamanho do histórico, sem apagar o registro da fila.
    if (this.history.size > 64) this.history.delete(this.history.keys().next().value);
    return true;
  }
  // Recebe o objeto aceito por show. Toca o efeito, atualiza texto e cor e
  // desenha uma moldura conforme o tamanho do texto e o tipo de emissor.
  present(item) {
    soundEvent(this.scene,'notice',{interval:1200,volume:.55});
    this.active = item;
    this.text.setText(item.text).setColor(item.important ? '#b8f5c9' : '#c7ece2').setAlpha(0);
    this.frame.setPosition(24,680-this.text.height);
    drawInterfaceFrame(this.frame,Math.min(844,this.text.width+24),this.text.height+24,voiceKind(item.text));
  }
  // Chamado pela cena; delta é o tempo transcorrido no quadro em milissegundos.
  // Enquanto um diálogo está aberto, oculta o aviso e pausa seu tempo visível;
  // o relógio geral continua avançando para expiração e cooldown.
  update(delta, dialogueOpen = false) {
    this.now += delta;
    if (this.active && !dialogueOpen) {
      this.active.elapsed += delta;
      if (this.active.elapsed >= this.active.duration) this.active = null;
    }
    // shift remove o primeiro item. O laço descarta itens expirados até achar
    // um válido ou esvaziar a fila; present define o próximo aviso ativo.
    while (!this.active && this.queue.length) {
      const item = this.queue.shift();
      if (item.expires > this.now) this.present(item);
    }
    this.text.setVisible(Boolean(this.active) && !dialogueOpen);
    this.frame.setVisible(Boolean(this.active) && !dialogueOpen);
    if (this.active && !dialogueOpen) {
      const { elapsed, duration } = this.active;
      // O menor dos limites de entrada e saída produz alpha entre 0 e 1. A
      // expressão cúbica suaviza a transição; a moldura acompanha a opacidade.
      const alpha = Math.max(0, Math.min(1, elapsed / 180, (duration - elapsed) / 240));
      this.text.setAlpha(alpha * alpha * (3 - 2 * alpha));
      this.frame.setAlpha(this.text.alpha);
    }
  }
  // Descarta referências de avisos e limpa a fila e o histórico da instância.
  destroy() { this.active = null; this.queue.length = 0; this.history.clear(); }
}
