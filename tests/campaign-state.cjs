/* Testa a máquina de estados da campanha sem abrir navegador ou executar física.
 * Verifica bloqueio de fases, derrota, retomada, transições e vitória. */
// assert/strict compara resultados e interrompe o teste ao encontrar divergência.
const assert = require('node:assert/strict');

// A função assíncrona permite importar o módulo ES a partir deste arquivo CommonJS.
// A expressão imediatamente invocada inicia o teste; catch trata rejeições no final.
(async () => {
  const { default: CampaignState, CAMPAIGN_STAGES } = await import('../src/systems/CampaignState.js');
  // O estado padrão usa o cadastro real do jogo. A primeira fase é acessível;
  // tentativas de entrar antecipadamente na segunda e terceira retornam null.
  const unfinished = new CampaignState();
  assert.equal(unfinished.start().id, 'forest');
  assert.equal(unfinished.enter('sawmill'), null);
  assert.equal(unfinished.enter('core'), null);
  // every exige que todas as fases estejam implementadas. complete prepara a
  // próxima etapa, enquanto advance efetivamente altera a fase corrente.
  assert(CAMPAIGN_STAGES.every(stage=>stage.implemented));
  assert.equal(unfinished.complete().next.id,'sawmill');
  assert.equal(unfinished.advance().id,'sawmill');
  assert.equal(unfinished.complete().next.id,'core');
  assert.equal(unfinished.advance().id,'core');
  assert.equal(unfinished.complete().status,'victory');

  // Os objetos seguintes simulam três fases pequenas para isolar o fluxo de
  // progressão das configurações reais e testar também derrota e repetição.
  const stages = [
    { id: 'one', scene: 'One', implemented: true },
    { id: 'two', scene: 'Two', implemented: true },
    { id: 'three', scene: 'Three', implemented: true },
  ];
  const campaign = new CampaignState(stages);
  assert.equal(campaign.enter('two'), null);
  assert.equal(campaign.start().id, 'one');
  campaign.gameOver();
  assert.equal(campaign.retry().id, 'one');
  assert.equal(campaign.complete().status, 'stage-complete');
  assert.equal(campaign.advance().id, 'two');
  assert.equal(campaign.complete().status, 'stage-complete');
  assert.equal(campaign.advance().id, 'three');
  assert.equal(campaign.complete().status, 'victory');
  assert.equal(campaign.advance(), null);
  // Uma fase futura marcada como não implementada deixa o estado aguardando,
  // sem permitir advance nem apresentar uma cena inexistente.
  const partial = new CampaignState([stages[0], { id: 'later', scene: null, implemented: false }]);
  partial.start();
  assert.deepEqual(partial.complete(), { status: 'awaiting-stage', next: null });
  assert.equal(partial.advance(), null);
  console.log('PASS campaign state: locking, retry, transition, unfinished stage and victory');
// Uma asserção ou importação com erro rejeita a promessa; exitCode=1 sinaliza
// falha ao processo que executa o teste, sem suprimir a mensagem de diagnóstico.
})().catch(error => { console.error(error); process.exitCode = 1; });
