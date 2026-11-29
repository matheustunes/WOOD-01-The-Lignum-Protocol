/* Define quadros e taxas de animação de WOOD. AnimationController consulta
 * estas configurações para registrar e selecionar clipes no Phaser. */
import {COMBO_STEPS} from './characterConfig.js';
// Índices locais e FPS configuráveis. DEAD usa a animação nomeada wood-death.
// Identifica a folha, tamanho de cada quadro em pixels, número de colunas e
// referência de pivô usada pela apresentação do personagem.
export const WOOD_SHEET = Object.freeze({ key: 'wood-sheet', frameWidth: 160, frameHeight: 112, columns: 8, pivotX: 80, pivotY: 58 });
// start é o primeiro quadro, count a quantidade, fps a taxa por segundo e
// repeat=-1 indica repetição contínua; repeat=0 não acrescenta repetição.
export const BASE_WOOD_ANIMATIONS = Object.freeze({
  IDLE: { key: 'wood-idle-loop', start: 0, count: 4, fps: 5, repeat: -1 },
  RUN: { key: 'wood-run', start: 4, count: 8, fps: 12, repeat: -1 },
  JUMP: { key: 'wood-jump', start: 12, count: 3, fps: 14, repeat: 0 },
  FALL: { key: 'wood-fall', start: 15, count: 2, fps: 8, repeat: -1 },
  ATTACK: { key: 'wood-attack', start: 17, count: 6, fps: 24, repeat: 0, activeFrames: [2, 3] },
  HURT: { key: 'wood-hurt', start: 23, count: 3, fps: 12.5, repeat: 0 },
  DEAD: { key: 'wood-death', start: 26, count: 8, fps: 12, repeat: 0 },
});
// A arrow function cria um objeto novo: ...base copia o clipe base, key/fps
// substituem valores, e ...extra aplica ajustes opcionais por último.
const clip=(key,base,fps=base.fps,extra={})=>({...base,key,fps,...extra});
const B=BASE_WOOD_ANIMATIONS;
// ...B mantém as animações base; os estados adicionais reutilizam seus quadros
// com taxas ou sequências próprias. Os ataques calculam fps a partir da duração
// configurada: 6000 corresponde a seis quadros vezes 1000 ms por segundo.
export const WOOD_ANIMATIONS=Object.freeze({
  ...B,
  WALK:clip('wood-walk',B.RUN,7), START_RUN:clip('wood-start-run',B.RUN,22,{count:3,repeat:0}),
  BRAKE:clip('wood-brake',B.RUN,20,{count:3,frames:[10,8,6],repeat:0}),
  JUMP_START:clip('wood-jump-start',B.JUMP,30), JUMP_RISE:clip('wood-jump-rise',B.JUMP),
  DOUBLE_JUMP:clip('wood-double-jump',B.JUMP,18), LAND:clip('wood-land',B.IDLE,25,{repeat:0}),
  DASH:clip('wood-dash',B.RUN,40), SLIDE:clip('wood-slide',B.RUN,12,{count:4,frames:[4,6,8,10]}),
  WALL_SLIDE:clip('wood-wall-slide',B.FALL,6), WALL_JUMP:clip('wood-wall-jump',B.JUMP,16),
  ATTACK_1:clip('wood-attack-1',B.ATTACK,6000/COMBO_STEPS[0].duration,{activeFrames:COMBO_STEPS[0].activeFrames}),
  ATTACK_2:clip('wood-attack-2',B.ATTACK,6000/COMBO_STEPS[1].duration,{activeFrames:COMBO_STEPS[1].activeFrames}),
  ATTACK_3:clip('wood-attack-3',B.ATTACK,6000/COMBO_STEPS[2].duration,{activeFrames:COMBO_STEPS[2].activeFrames}), DEATH:clip('wood-death',B.DEAD),
  INTERACT:clip('wood-interact',B.IDLE,18,{repeat:0}),
});
// Retorna a duração estimada do clipe em milissegundos: quadros divididos por
// quadros por segundo e multiplicados por 1000. Espera um estado existente.
export const animationDuration = state => 1000 * WOOD_ANIMATIONS[state].count / WOOD_ANIMATIONS[state].fps;

// PNG de teste verificado, exportado do gerador procedural autoral. Não é arte final.
// VITE_WOOD_PROCEDURAL=true desativa o carregamento para testar o fallback offline.
// O ternário escolhe uma lista vazia no modo procedural ou uma folha externa
// para preload. import.meta.env é substituído pelo Vite conforme a configuração.
export const PNG_SHEETS = import.meta.env.VITE_WOOD_PROCEDURAL === 'true' ? [] : [
  { key: WOOD_SHEET.key, url: 'assets/sprites/player/wood-guardian-sheet-v1.png', frameWidth: WOOD_SHEET.frameWidth, frameHeight: WOOD_SHEET.frameHeight },
];
