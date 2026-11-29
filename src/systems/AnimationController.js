/* Registra animações da spritesheet de WOOD no Phaser e acompanha o estado
 * visual de cada sprite. A configuração dos quadros permanece no módulo importado. */
import { WOOD_ANIMATIONS, WOOD_SHEET } from '../config/animationConfig.js';

// Recebe a cena que fornece o Animation Manager compartilhado pelo jogo.
// Object.values percorre as configurações; exists impede registrar a mesma chave
// novamente quando outra cena reutiliza o gerenciador.
export function registerPlayerAnimations(scene) {
  for(const animation of Object.values(WOOD_ANIMATIONS))if(!scene.anims.exists(animation.key)){
    // generateFrameNumbers monta os quadros: usa a lista explícita quando ela
    // existe ou o intervalo inicial/final calculado a partir de start e count.
    // frameRate define quadros por segundo e repeat quantas repetições ocorrem.
    scene.anims.create({key:animation.key,frames:scene.anims.generateFrameNumbers(WOOD_SHEET.key,animation.frames?{frames:animation.frames}:{start:animation.start,end:animation.start+animation.count-1}),frameRate:animation.fps,repeat:animation.repeat});
  }
}

// Cada instância associa um estado lógico ao sprite recebido, sem criar nem
// movimentar seu corpo físico. O estado DEATH tem prioridade permanente aqui.
export default class AnimationController {
  // sprite é o objeto Phaser animado. O callback onComplete registra qual estado
  // terminou quando o sprite emite animationcomplete; transitions conta mudanças.
  constructor(sprite) {
    this.sprite=sprite;this.state=null;this.transitions=0;this.completed=null;
    this.onComplete=()=>{this.completed=this.state;};sprite.on('animationcomplete',this.onComplete);
  }
  // Recebe a chave lógica e uma opção de reinício. Ignora transição após morte
  // ou repetição do mesmo estado, salvo se restart for verdadeiro; play solicita
  // ao Phaser a animação correspondente à configuração do estado.
  setState(state, restart=false) {
    if(this.state==='DEATH'&&state!=='DEATH')return;
    if(this.state===state&&!restart)return;
    this.state=state;this.completed=null;this.transitions++;
    this.sprite.play(WOOD_ANIMATIONS[state].key);
  }
  // currentFrame pode não existir antes da primeira animação. ?. e ?? usam 1
  // nesse caso; subtrair 1 converte o índice da animação para base zero e max
  // evita resultado negativo.
  get frameIndex() { return Math.max(0,(this.sprite.anims.currentFrame?.index??1)-1); }
  // A janela visual só é ativa para estados ATTACK_, enquanto a animação toca
  // e o índice atual pertence à lista activeFrames. Boolean devolve true/false.
  get attackActive() { return Boolean(this.state?.startsWith('ATTACK_')&&this.sprite.anims.isPlaying&&WOOD_ANIMATIONS[this.state].activeFrames.includes(this.frameIndex)); }
  // Compara o estado pedido e aceita o evento concluído ou uma animação que já
  // não está tocando; não inicia nem altera a animação.
  isComplete(state) { return this.state===state&&(this.completed===state||!this.sprite.anims.isPlaying); }
  // Remove o mesmo callback registrado no construtor para não manter um
  // listener antigo depois que o componente deixa de ser utilizado.
  destroy() { this.sprite.off('animationcomplete',this.onComplete); }
}
