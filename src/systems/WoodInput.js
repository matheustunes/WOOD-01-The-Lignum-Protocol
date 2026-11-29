// Centraliza ações do controle Xbox e informa o dispositivo usado pelas interfaces.
// Ações compartilhadas são lidas uma vez por quadro pelo plugin de controle do Phaser;
// o teclado continua atendido pelo KeyboardPlugin e pelo componente de movimento.
// A zona morta evita movimento involuntário próximo ao centro do analógico.
const DEAD_ZONE=0.35;
// Cada ação aponta para o índice do botão no mapeamento padrão do controle.
export const XBOX_BUTTONS=Object.freeze({jump:0,interact:1,fire:2,cut:3,aim:4,dash:5,slide:6,charge:7,pause:9});
export const inputDevice={current:'keyboard'};
// Guarda botões mantidos pressionados entre cenas para evitar confirmações repetidas.
const heldAcrossScenes=new WeakMap();

// Adapta entradas do Gamepad do Phaser para ações consultadas pelo jogo.
export default class WoodInput {
  // Compartilha uma instância por cena e registra eventos de entrada e limpeza.
  constructor(scene){
    // O retorno antecipado reutiliza a instância associada à cena. Assim, dois
    // componentes que solicitam entrada não registram listeners duplicados.
    if(scene.woodInput)return scene.woodInput;
    this.scene=scene;this.current={};this.pressed={};this.released={};
    // WeakMap associa o estado anterior à instância do jogo sem impedir sua
    // coleta. O objeto vazio é usado quando ainda não existe estado registrado.
    this.previous=heldAcrossScenes.get(scene.game)||{};
    // Estes callbacks atualizam o dispositivo mostrado: teclado ou ponteiro
    // selecionam símbolos de teclado. Não alteram o estado físico das teclas.
    this.onKeyboard=()=>{inputDevice.current='keyboard';};
    this.onPointer=()=>{inputDevice.current='keyboard';};
    scene.input.keyboard.on('keydown',this.onKeyboard);scene.input.on('pointerdown',this.onPointer);
    // bind fixa this na instância ao registrar update como callback de preupdate;
    // o mesmo objeto é usado posteriormente para remover o listener no shutdown.
    this.tick=this.update.bind(this);scene.events.on('preupdate',this.tick);
    // Ao encerrar a cena, remove os listeners para que não sejam acumulados.
    scene.events.once('shutdown',()=>{scene.events.off('preupdate',this.tick);scene.input.keyboard.off('keydown',this.onKeyboard);scene.input.off('pointerdown',this.onPointer);scene.woodInput=null;});
    scene.woodInput=this;
  }
  // Lê o controle a cada quadro e compara o estado atual com o quadro anterior.
  update(){
    // O leitor opcional permite fornecer um controle simulado; sem ele, usa o
    // primeiro controle disponibilizado pelo plugin Gamepad da cena Phaser.
    const pad=this.scene.game.woodPadReader?.()||this.scene.input.gamepad?.getAll()?.[0];
    // Se o controle anteriormente presente desaparecer, a interface volta a
    // símbolos de teclado quando o último dispositivo indicado era Xbox.
    if(this.hadPad&&!pad&&inputDevice.current==='xbox')inputDevice.current='keyboard';
    this.hadPad=Boolean(pad);
    // Normaliza botões digitais e valores analógicos do controle.
    // i é o índice do botão; pressed ou valor analógico maior que 0,5 conta
    // como pressionado. ?. evita falha quando o controle ou botão está ausente.
    const button=i=>Boolean(pad?.buttons?.[i]?.pressed||pad?.buttons?.[i]?.value>0.5);
    // Uma arrow function concentra a leitura: alguns provedores retornam um
    // número e outros um objeto com getValue; na ausência do eixo, retorna zero.
    const axis=i=>{const a=pad?.axes?.[i];return typeof a==='number'?a:(a?.getValue?.()||0);};
    // Combina analógico e direcional, respeitando a zona morta.
    const x=axis(0),y=axis(1),n={left:x < -DEAD_ZONE||button(14),right:x>DEAD_ZONE||button(15),up:y < -DEAD_ZONE||button(12),down:y>DEAD_ZONE||button(13)};
    // Traduz os índices físicos em ações nomeadas utilizadas pelo jogo.
    for(const [action,index] of Object.entries(XBOX_BUTTONS))n[action]=button(index);
    // As interfaces reutilizam os botões de salto e interação como confirmar e
    // voltar, sem substituir os nomes das ações usadas durante a jogabilidade.
    n.confirm=n.jump;n.back=n.interact;
    // Detecta o quadro exato de pressionamento e de liberação para cada ação.
    // Uma ação está em pressed quando é verdadeira agora e não era antes; em
    // released ocorre o inverso. current mantém o estado contínuo deste quadro.
    for(const key of Object.keys(n)){this.pressed[key]=n[key]&&!this.previous[key];this.released[key]=!n[key]&&Boolean(this.previous[key]);}
    // some interrompe a busca quando encontra uma ação recém-pressionada. Nesse
    // caso, troca os símbolos para Xbox e tenta desbloquear o áudio do navegador.
    if(Object.keys(n).some(key=>this.pressed[key])){inputDevice.current='xbox';this.scene.registry.get('audioManager')?.unlock();}
    // Salva o quadro atual também em heldAcrossScenes para impedir que uma
    // confirmação mantida pareça um novo pressionamento na próxima cena.
    this.current=n;this.previous=n;heldAcrossScenes.set(this.scene.game,n);
  }
  // Consulta se a ação permanece pressionada.
  down(action){return Boolean(this.current[action]);}
  // Consulta se a ação acabou de ser pressionada neste quadro.
  just(action){return Boolean(this.pressed[action]);}
  // Consulta se a ação acabou de ser liberada.
  up(action){return Boolean(this.released[action]);}
  // Expõe o dispositivo usado mais recentemente para os símbolos da interface.
  get device(){return inputDevice.current;}
}
