/* Mantém objetivos, dependências e contribuições da floresta original e emite
 * eventos para que HUD e outros componentes reajam ao progresso. */
import Phaser from 'phaser';

// Uma instância por partida. Contribuições identificadas tornam os eventos idempotentes.
// Herda EventEmitter do Phaser: on registra ouvintes e emit comunica atualizações
// sem exigir que o gerenciador conheça diretamente cada componente visual.
export default class MissionManager extends Phaser.Events.EventEmitter {
  // super inicializa o emissor; Map associa cada identificador ao seu objetivo.
  constructor() { super(); this.objectives = new Map(); }
  // Recebe um objeto desestruturado. Valores padrão preenchem título compacto,
  // total, dependências e opcionalidade; ids repetidos devolvem o registro atual.
  register({ id, title, compactTitle = title, total = 1, requires = [], optional = false }) {
    if (this.objectives.has(id)) return this.get(id);
    // Rejeita id/título ausentes e total não inteiro ou menor que um. O Set de
    // contribuições impede contabilizar duas vezes o mesmo evento identificado.
    if (!id || !title || !Number.isInteger(total) || total < 1) throw new Error('Objetivo inválido');
    this.objectives.set(id, { id, title, compactTitle, total, progress: 0, completed: false, requires: [...requires], optional, contributions: new Set() });
    return this.get(id);
  }
  // Consulta pelo id e devolve null se faltar. A desestruturação remove o Set
  // interno; spread copia os dados e a lista requires para evitar expô-la diretamente.
  get(id) {
    const objective = this.objectives.get(id);
    if (!objective) return null;
    const { contributions, ...snapshot } = objective;
    return { ...snapshot, requires: [...snapshot.requires] };
  }
  // Seleciona objetivos obrigatórios, encontra o primeiro incompleto ou usa o
  // último se todos terminaram; get devolve uma cópia pública desse registro.
  get current() {
    const all = [...this.objectives.values()].filter(objective=>!objective.optional);
    return this.get((all.find(objective => !objective.completed) ?? all.at(-1))?.id);
  }
  // Consulta se uma origem já contribuiu; ?. e ?? retornam false se o id não existir.
  hasContribution(id, source) { return this.objectives.get(id)?.contributions.has(source) ?? false; }
  // Recebe objetivo, origem única e incremento inteiro positivo. Retorna false
  // quando faltam dados, a contribuição já existe ou o objetivo foi concluído.
  updateProgress(id, source, amount = 1) {
    const objective = this.objectives.get(id);
    if (!objective || objective.completed || !source || objective.contributions.has(source) || !Number.isInteger(amount) || amount < 1) return false;
    // some detecta qualquer pré-requisito que ainda não esteja concluído. Só
    // depois da checagem a origem é registrada e o progresso pode aumentar.
    if (objective.requires.some(required => !this.objectives.get(required)?.completed)) return false;
    objective.contributions.add(source);
    // min limita o progresso ao total. emit informa atualização e, na primeira
    // conclusão, também envia completed com uma cópia pública do objetivo.
    objective.progress = Math.min(objective.total, objective.progress + amount);
    objective.completed = objective.progress === objective.total;
    this.emit('updated', this.get(id));
    if (objective.completed) this.emit('completed', this.get(id));
    return true;
  }
  // Solicita o incremento restante usando uma origem fixa; a validação de
  // updateProgress continua responsável por dependências e duplicações.
  complete(id) {
    const objective = this.objectives.get(id);
    return objective ? this.updateProgress(id, 'completion', objective.total - objective.progress) : false;
  }
}
