import Phaser from 'phaser';

// Uma instância por partida. Contribuições identificadas tornam os eventos idempotentes.
export default class MissionManager extends Phaser.Events.EventEmitter {
  constructor() { super(); this.objectives = new Map(); }
  register({ id, title, compactTitle = title, total = 1, requires = [], optional = false }) {
    if (this.objectives.has(id)) return this.get(id);
    if (!id || !title || !Number.isInteger(total) || total < 1) throw new Error('Objetivo inválido');
    this.objectives.set(id, { id, title, compactTitle, total, progress: 0, completed: false, requires: [...requires], optional, contributions: new Set() });
    return this.get(id);
  }
  get(id) {
    const objective = this.objectives.get(id);
    if (!objective) return null;
    const { contributions, ...snapshot } = objective;
    return { ...snapshot, requires: [...snapshot.requires] };
  }
  get current() {
    const all = [...this.objectives.values()].filter(objective=>!objective.optional);
    return this.get((all.find(objective => !objective.completed) ?? all.at(-1))?.id);
  }
  hasContribution(id, source) { return this.objectives.get(id)?.contributions.has(source) ?? false; }
  updateProgress(id, source, amount = 1) {
    const objective = this.objectives.get(id);
    if (!objective || objective.completed || !source || objective.contributions.has(source) || !Number.isInteger(amount) || amount < 1) return false;
    if (objective.requires.some(required => !this.objectives.get(required)?.completed)) return false;
    objective.contributions.add(source);
    objective.progress = Math.min(objective.total, objective.progress + amount);
    objective.completed = objective.progress === objective.total;
    this.emit('updated', this.get(id));
    if (objective.completed) this.emit('completed', this.get(id));
    return true;
  }
  complete(id) {
    const objective = this.objectives.get(id);
    return objective ? this.updateProgress(id, 'completion', objective.total - objective.progress) : false;
  }
}
