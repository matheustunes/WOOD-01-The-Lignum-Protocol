/* Configuração de uma área de teste separada da campanha. O objeto fornece
 * dimensões, posições iniciais e retângulos para o construtor da cena de teste. */
export default {
  name: 'Floresta tecnológica • área de teste',
  width: 3200,
  height: 720,
  spawn: { x: 140, y: 560 },
  dummy: { x: 620, y: 596 },
  // Cada objeto informa posição x/y e dimensões width/height em pixels; o
  // consumidor define a origem e cria os corpos Arcade correspondentes.
  platforms: [
    { x: 1600, y: 680, width: 3200, height: 80 },
    { x: 430, y: 535, width: 240, height: 32 },
    { x: 750, y: 425, width: 200, height: 32 },
    { x: 1100, y: 515, width: 280, height: 32 },
    { x: 1470, y: 405, width: 220, height: 32 },
    { x: 1820, y: 510, width: 260, height: 32 },
    { x: 2190, y: 400, width: 220, height: 32 },
    { x: 2540, y: 510, width: 280, height: 32 },
  ],
};
