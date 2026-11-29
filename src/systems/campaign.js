/* Compartilha uma instância de estado da campanha entre módulos do jogo.
 * O import traz a classe; as regras e transições continuam definidas nela. */
import CampaignState from './CampaignState.js';

// O estado da campanha pertence à sessão atual; demonstrações não o modificam.
// new chama o construtor de CampaignState. Como módulos ES são reutilizados
// após carregados, os consumidores desta exportação acessam a mesma referência;
// const impede reatribuir o nome, mas não congela os atributos da instância.
export const campaign = new CampaignState();