// Primitivas de desenho da interface; as ações independem dos símbolos de entrada.
// O objeto relaciona ações internas a rótulos visíveis para cada dispositivo.
// Object.freeze impede substituição direta de propriedades no objeto externo.
export const INPUT_GLYPHS=Object.freeze({keyboard:{move:'A/D ou ←/→',jump:'ESPAÇO/W/↑',cut:'J',fire:'L',aim:'I',dash:'K/SHIFT',slide:'S + direção',interact:'E',charge:'U',pause:'ESC',advance:'ENTER',close:'⌫'},xbox:{move:'ANALÓGICO / DIRECIONAL',jump:'A',cut:'Y',fire:'X',aim:'LB',dash:'RB',slide:'LT + direção',interact:'B',charge:'RT',pause:'MENU',advance:'A',close:'B'}});
// Cores RGB diferenciam visualmente emissor e notificações nas molduras.
export const VOICE_COLORS=Object.freeze({wood:0xcaa16a,nexus:0xe48f63,system:0x79d8d2,notice:0xa6d7a7});
// Recebe o nome do emissor e usa expressões regulares sem distinção de caixa.
// O ternário devolve nexus, wood ou system para escolher o estilo visual.
export function voiceKind(name=''){return /LIGNUM|NEXUS/i.test(name)?'nexus':/WOOD/i.test(name)?'wood':'system';}
// Desenha uma moldura no Graphics recebido. width e height são dimensões em
// pixels locais; kind seleciona a cor e ?? usa a cor de sistema se não existir.
// clear remove comandos anteriores; fillPoints e strokePoints fecham o polígono.
export function drawInterfaceFrame(graphics,width,height,kind='system'){
  const c=VOICE_COLORS[kind]??VOICE_COLORS.system;
  graphics.clear().fillStyle(0x0a1c1a,.94).fillPoints([{x:0,y:8},{x:8,y:0},{x:width-14,y:0},{x:width,y:14},{x:width,y:height-8},{x:width-8,y:height},{x:12,y:height},{x:0,y:height-12}],true);
  graphics.lineStyle(3,0x78563a,.95).strokePoints([{x:0,y:8},{x:8,y:0},{x:width-14,y:0},{x:width,y:14},{x:width,y:height-8},{x:width-8,y:height},{x:12,y:height},{x:0,y:height-12}],true);
  graphics.lineStyle(1,c,.9).lineBetween(13,8,width-22,8).lineBetween(14,height-8,width-17,height-8);
  graphics.lineStyle(2,0x415b58,.95).lineBetween(5,21,5,height-20).lineBetween(width-5,22,width-5,height-20);
  graphics.lineStyle(1,c,.85).lineBetween(5,26,13,18).lineBetween(width-6,height-28,width-15,height-19);
  graphics.fillStyle(c,.85).fillCircle(14,8,2).fillCircle(width-17,height-8,2);
}
