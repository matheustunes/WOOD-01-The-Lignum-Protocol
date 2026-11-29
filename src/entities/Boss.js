/* Ponto histórico de extensão que expõe Enemy como classe de chefe. Esta
 * implementação não acrescenta atributos nem regras sobre a classe herdada. */
import Enemy from './Enemy.js';

// Ponto de extensão histórico para chefes.
// extends herda o construtor e os métodos de Enemy. Os chefes da campanha
// possuem implementações próprias em outras classes; este arquivo não as substitui.
export default class Boss extends Enemy {}
