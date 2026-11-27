// Only registered, implemented stages can be entered. Future entries describe
// campaign order without pretending that their scenes already exist.
export const CAMPAIGN_STAGES = Object.freeze([
  Object.freeze({ id: 'forest', name: 'Floresta Cibernética', scene: 'CampaignForestScene', implemented: true }),
  Object.freeze({ id: 'sawmill', name: 'Serraria Mecânica', scene: 'SawmillScene', implemented: true }),
  Object.freeze({ id: 'core', name: 'Núcleo da IA', scene: 'CoreScene', implemented: true }),
]);

export default class CampaignState {
  constructor(stages = CAMPAIGN_STAGES) {
    this.stages = stages;
    this.reset();
  }
  reset() {
    this.currentId = null;
    this.completed = [];
    this.checkpoint = null;
    this.status = 'idle';
  }
  start() {
    this.reset();
    return this.enter(this.stages[0]?.id);
  }
  enter(id) {
    const stage = this.stages.find(item => item.id === id);
    if (!stage?.implemented || !stage.scene) return null;
    const index = this.stages.indexOf(stage);
    if (index > 0 && !this.completed.includes(this.stages[index - 1].id)) return null;
    this.currentId = id;
    this.status = 'playing';
    return stage;
  }
  complete() {
    if (this.status !== 'playing') return null;
    const index = this.stages.findIndex(item => item.id === this.currentId);
    if (index < 0) return null;
    if (!this.completed.includes(this.currentId)) this.completed.push(this.currentId);
    const next = this.stages[index + 1];
    if (!next) this.status = 'victory';
    else if (!next.implemented || !next.scene) this.status = 'awaiting-stage';
    else this.status = 'stage-complete';
    return { status: this.status, next: next?.implemented && next.scene ? next : null };
  }
  advance() {
    if (this.status !== 'stage-complete') return null;
    const index = this.stages.findIndex(item => item.id === this.currentId);
    return this.enter(this.stages[index + 1]?.id);
  }
  gameOver() {
    if (this.status === 'playing') this.status = 'game-over';
  }
  retry() {
    if (this.status !== 'game-over') return null;
    return this.enter(this.currentId);
  }
}
