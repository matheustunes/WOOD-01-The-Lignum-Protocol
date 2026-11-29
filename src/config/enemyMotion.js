// Cada quadro original mede 543 por 724 pixels; escala e âncora dos pés alinham a arte ao corpo físico.
/* Tabela de apresentação das folhas de animação dos inimigos das três fases.
 * EncounterDirector usa cada chave para localizar textura, escala e âncora. */
// Cada objeto informa key da textura, scale relativo ao desenho e foot como
// posição de referência vertical na folha. air e jumper alteram a escolha de
// quadros no componente visual; estes dados não definem a hitbox física.
export const ENEMY_MOTION=Object.freeze({
  forest_chaser:{key:'forest-chaser-motion-v1',scale:64/312,foot:492},
  forest_drone:{key:'forest-drone-motion-v1',scale:50/252,foot:362,air:true},
  forest_jumper:{key:'forest-jumper-motion-v1',scale:64/236,foot:476,jumper:true},
  forest_shooter:{key:'forest-shooter-motion-v1',scale:62/280,foot:480},
  forest_armored:{key:'forest-armored-motion-v1',scale:70/292,foot:472},
  mill_lumber:{key:'mill-lumber-motion-v1',scale:65/384,foot:556},
  mill_drone:{key:'mill-drone-flight-v1',scale:48/284,foot:362,air:true},
  mill_press:{key:'mill-press-motion-v1',scale:75/372,foot:540},
  mill_crusher:{key:'mill-crusher-motion-v1',scale:64/320,foot:508},
  core_sentinel:{key:'core-sentinel-motion-v1',scale:70/424,foot:564},
  core_watcher:{key:'core-watcher-motion-v1',scale:50/424,foot:362,air:true},
  core_corrupt:{key:'core-corrupt-motion-v1',scale:64/352,foot:524},
  core_executor:{key:'core-executor-motion-v1',scale:78/408,foot:556},
});
