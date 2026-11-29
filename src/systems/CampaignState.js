// Controla a ordem das fases e os estados de progresso usados pela campanha.
// Só é possível entrar em fases registradas e implementadas. Entradas futuras
// descrevem a ordem da campanha sem afirmar que suas cenas já existem.
// O registro associa cada identificador à cena que pode ser iniciada.
// Object.freeze impede alterações diretas na lista e em cada registro. Isso
// mantém identificadores e cenas estáveis para a progressão e o salvamento.
export const CAMPAIGN_STAGES = Object.freeze([
  Object.freeze({ id: 'forest', name: 'Floresta Cibernética', scene: 'CampaignForestScene', implemented: true }),
  Object.freeze({ id: 'sawmill', name: 'Serraria Mecânica', scene: 'SawmillScene', implemented: true }),
  Object.freeze({ id: 'core', name: 'Núcleo da IA', scene: 'CoreScene', implemented: true }),
]);

// Mantém em memória a fase atual, as conclusões e o checkpoint da campanha.
export default class CampaignState {
  // Recebe uma lista de fases e prepara um estado inicial vazio.
  constructor(stages = CAMPAIGN_STAGES) {
    this.stages = stages;
    this.reset();
  }
  // Descarta o progresso em memória para iniciar uma nova campanha.
  reset() {
    this.currentId = null;
    this.completed = [];
    this.checkpoint = null;
    this.status = 'idle';
  }
  // Reinicia o estado e tenta entrar na primeira fase cadastrada.
  start() {
    this.reset();
    return this.enter(this.stages[0]?.id);
  }
  // Só permite entrar em uma fase implementada depois da conclusão da fase anterior.
  enter(id) {
    // find percorre a lista até localizar o id e devolve undefined se faltar.
    // O encadeamento opcional evita acessar propriedades de uma fase inexistente.
    const stage = this.stages.find(item => item.id === id);
    if (!stage?.implemented || !stage.scene) return null;
    // indexOf obtém a posição do objeto encontrado; para fases posteriores à
    // primeira, includes exige que a fase imediatamente anterior esteja concluída.
    const index = this.stages.indexOf(stage);
    if (index > 0 && !this.completed.includes(this.stages[index - 1].id)) return null;
    this.currentId = id;
    this.status = 'playing';
    return stage;
  }
  // Registra a fase atual e distingue vitória, espera e transição disponível.
  complete() {
    if (this.status !== 'playing') return null;
    const index = this.stages.findIndex(item => item.id === this.currentId);
    if (index < 0) return null;
    // A condição evita registrar a mesma fase duas vezes. O próximo índice
    // determina se haverá vitória, espera por conteúdo ou transição disponível.
    if (!this.completed.includes(this.currentId)) this.completed.push(this.currentId);
    const next = this.stages[index + 1];
    if (!next) this.status = 'victory';
    else if (!next.implemented || !next.scene) this.status = 'awaiting-stage';
    else this.status = 'stage-complete';
    return { status: this.status, next: next?.implemented && next.scene ? next : null };
  }
  // Após concluir uma fase, tenta abrir a próxima respeitando a ordem cadastrada.
  advance() {
    if (this.status !== 'stage-complete') return null;
    const index = this.stages.findIndex(item => item.id === this.currentId);
    return this.enter(this.stages[index + 1]?.id);
  }
  // A derrota só altera o estado enquanto uma fase está em andamento.
  gameOver() {
    if (this.status === 'playing') this.status = 'game-over';
  }
  // Retoma a fase atual apenas quando a campanha está em estado de derrota.
  retry() {
    if (this.status !== 'game-over') return null;
    return this.enter(this.currentId);
  }
}
