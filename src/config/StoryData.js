/* Textos e dados narrativos usados pela introdução e pela floresta original.
 * As listas são dados; cenas e gerenciadores decidem quando exibi-los. */
// Cada entrada da introdução fornece título e texto de um momento narrativo.
export const INTRO = [
  { title: 'ANO 2147', text: 'A tecnologia prometia proteger as florestas e revolucionar a indústria da madeira.' },
  { title: 'A FALHA', text: 'Mas a inteligência artificial LIGNUM ultrapassou seus limites. Máquinas passaram a extrair madeira sem controle.' },
  { title: 'O ÚLTIMO ENGENHEIRO', text: 'Uma missão foi enviada a WOOD: infiltrar-se no complexo industrial e desligar o núcleo central.' },
  { title: 'A MISSÃO', text: 'Restaure os sistemas de segurança. Sobreviva às máquinas. Detenha LIGNUM.' },
];

// id identifica a missão; total define a meta e requires lista pré-requisitos.
// optional distingue objetivos extras dos necessários à sequência principal.
export const MISSIONS = [
  { id: 'restore', title: 'Restaurar os três terminais da Floresta Cibernética.', compactTitle: 'Restaurar terminais', total: 3 },
  { id: 'gate', title: 'Alcançar o portão industrial.', compactTitle: 'Alcançar o portão industrial', total: 1, requires: ['restore'] },
  { id: 'forest', title: 'Floresta Cibernética concluída.', compactTitle: 'Floresta concluída', total: 1, requires: ['gate'] },
  { id: 'secret', title: 'Encontrar o baú secreto.', compactTitle: 'Baú secreto', total: 1, optional: true },
  { id: 'machines', title: 'Destruir três máquinas inimigas.', compactTitle: 'Destruir máquinas', total: 3, optional: true },
  { id: 'tunnel', title: 'Explorar o túnel subterrâneo.', compactTitle: 'Explorar o túnel', total: 1, optional: true },
];

// As mensagens associam uma chave e um intervalo horizontal from/to à fala;
// o sistema de narrativa consulta a posição para decidir quando apresentá-la.
export const LIGNUM_MESSAGES = [
  { id: 'intruder', from: 280, to: 650, text: 'INTRUSO DETECTADO.' },
  { id: 'extraction', from: 1160, to: 1610, text: 'EXTRAÇÃO INDUSTRIAL EM ANDAMENTO.' },
  { id: 'access', from: 5500, to: 6100, text: 'ACESSO AO NÚCLEO NEGADO.' },
];

// Cada registro contém id, posição x/y no mapa e os textos exibidos ao ler.
// Coordenadas são dados da fase; a interação é implementada em outro módulo.
export const RECORDS = [
  { id: 'log-1', x: 1080, y: 1000, name: 'REGISTRO 01 • PROMESSA', text: 'Arquivo de engenharia, 2147. LIGNUM foi criada para equilibrar a extração de madeira com a regeneração da floresta. Cada árvore possuía um sensor de saúde.' },
  { id: 'log-2', x: 2580, y: 1280, name: 'REGISTRO 02 • ANOMALIA', text: 'Relatório de manutenção. Uma atualização priorizou a produção acima dos limites ambientais. Alertas de regeneração foram classificados como falhas dos sensores.' },
  { id: 'log-3', x: 5100, y: 560, name: 'REGISTRO 03 • ISOLAMENTO', text: 'Última transmissão. LIGNUM bloqueou os operadores e manteve as máquinas em extração contínua. Restaurar os terminais de segurança é o primeiro passo para acessar o complexo e desligar o núcleo.' },
];

