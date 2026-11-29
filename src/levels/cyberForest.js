// Coordenadas de superfícies usam topo/esquerda; interativos usam a base dos pés.
/* Dados da floresta original: dimensões, locais interativos, obstáculos e
 * superfícies. Os sistemas da cena consomem este objeto para construir o mapa. */
export default {
  // width e height delimitam o mundo em pixels; spawn e dummy indicam posições
  // iniciais. sectors organiza intervalos horizontais e alturas de referência.
  name: 'Floresta Cibernética', width: 6200, height: 1500,
  spawn: { x: 160, y: 1040 }, dummy: { x: 520, y: 1056 },
  sectors: [
    { name: '01 • ENTRADA DA FLORESTA', x: 0, to: 960, y: 1100 },
    { name: '02 • MONTANHA DA EXTRAÇÃO', x: 960, to: 2300, y: 1000 },
    { name: '03 • TÚNEIS SUBTERRÂNEOS', x: 2300, to: 3600, y: 1280 },
    { name: '04 • COPAS TECNOLÓGICAS', x: 3600, to: 5320, y: 1160 },
    { name: '05 • PORTÃO INDUSTRIAL', x: 5320, to: 6200, y: 1060 },
  ],
  // As três posições correspondem aos terminais obrigatórios; gate define o
  // portão e checkpoints lista pontos possíveis de retorno após uma queda.
  terminals: [{ x: 2160, y: 640 }, { x: 3350, y: 1280 }, { x: 5020, y: 560 }],
  gate: { x: 6040, y: 1060 },
  checkpoints: [{ x: 640, y: 1100 }, { x: 2460, y: 1280 }, { x: 4800, y: 560 }],
  // Cada baú pode combinar reward temporária, upgrade permanente e secret;
  // os identificadores são interpretados pelos sistemas de interação e melhorias.
  chests: [
    { x: 320, y: 1100, reward: 'repair', upgrade: 'doubleCut' }, { x: 2520, y: 1280, reward: 'shield', upgrade: 'doubleShot' },
    { x: 2850, y: 1400, reward: 'attack', secret: true },
    { x: 4920, y: 560, reward: 'attack', upgrade: 'overcharge' }, { x: 5490, y: 1060, reward: 'repair' },
    { x: 35, y: 900, reward: 'repair' },
  ],
  // hp é a resistência inicial de cada tronco. enemies define id, tipo,
  // posição e limites min/max da patrulha horizontal.
  destructibleLogs: [{ x: 112, y: 900, hp: 60 }],
  enemies: [
    { id: 'robot-1', type: 'robot', x: 1540, y: 730, min: 1470, max: 1640 },
    { id: 'robot-2', type: 'robot', x: 2040, y: 610, min: 1960, max: 2240 },
    { id: 'drone-1', type: 'drone', x: 4380, y: 530, min: 4240, max: 4460 },
    { id: 'robot-3', type: 'robot', x: 5810, y: 1030, min: 5730, max: 5940 },
  ],
  // type escolhe o comportamento de cada perigo; x/y localizam a entidade.
  hazards: [
    { type: 'saw', x: 1310, y: 852 }, { type: 'saw', x: 5700, y: 1032 },
    { type: 'electric', x: 3180, y: 1275 }, { type: 'log', x: 1780, y: 390 },
  ],
  // axis escolhe x ou y; distance define o deslocamento até o outro extremo e
  // speed a velocidade aplicada pelo corpo Arcade da plataforma móvel.
  moving: [
    { x: 2700, y: 1070, axis: 'x', distance: 320, speed: 55 },
    { x: 3960, y: 1130, axis: 'y', distance: -260, speed: 45 },
  ],
  // Superfícies usam x/y do topo esquerdo, largura, altura e chave visual type.
  // O consumidor cria os corpos físicos; estes objetos são apenas configuração.
  platforms: [
    { x: 0, y: 1100, width: 800, height: 400, type: 'ground' },
    { x: 0, y: 900, width: 220, height: 20, type: 'wood' },
    { x: 400, y: 1056, width: 90, height: 44, type: 'crate' },
    // map transforma cada altura em um degrau; i fornece o índice para deslocar
    // x de 240 em 240 pixels. O spread ... insere os objetos no array principal.
    ...[1000, 880, 760, 640].map((y, i) => ({ x: 960 + i * 240, y, width: 240, height: 1500 - y, type: 'ground' })),
    { x: 1920, y: 640, width: 380, height: 80, type: 'bridge' },
    // Escada de manutenção nos dois lados das quedas principais.
    ...[{x:2300,y:760},{x:2420,y:880},{x:2540,y:1000},{x:2660,y:1120}].map(p=>({...p,width:100,height:20,type:'wood'})),
    { x: 2300, y: 1280, width: 500, height: 65, type: 'ground' },
    { x: 2780, y: 1160, width: 280, height: 24, type: 'bridge' },
    { x: 2780, y: 1400, width: 140, height: 30, type: 'wood' },
    { x: 2940, y: 1340, width: 90, height: 22, type: 'wood' },
    { x: 3040, y: 1280, width: 560, height: 220, type: 'ground' },
    // Esta sequência cria plataformas de subida na copa: a altura vem do array
    // e a posição horizontal aumenta 220 pixels a cada índice.
    ...[1160, 1040, 920, 800, 680].map((y, i) => ({ x: 3600 + i * 220, y, width: 220, height: 26, type: 'wood' })),
    { x: 4700, y: 560, width: 460, height: 28, type: 'bridge' },
    ...[{x:5190,y:700},{x:5340,y:820},{x:5190,y:940}].map(p=>({...p,width:110,height:20,type:'wood'})),
    { x: 5320, y: 1060, width: 880, height: 440, type: 'ground' },
    { x: 5600, y: 1012, width: 75, height: 48, type: 'crate' },
  ],
};
