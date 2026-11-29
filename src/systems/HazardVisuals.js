// A apresentação acompanha os corpos físicos e não participa das colisões.
/* Adapta a apresentação de plataformas móveis à textura artística carregada,
 * preservando os corpos físicos que já foram criados pela cena. */
// Recebe scene e items, cujos registros contêm a propriedade platform. Se a
// textura não existir, retorna sem modificar os objetos originais.
export function decorateMovingPlatforms(scene,items){
  if(!scene.textures.exists('forest-platform-v1'))return;
  // Oculta o sprite físico e cria uma TileSprite visual por plataforma. A
  // referência art é guardada em cada registro para sincronização posterior.
  for(const item of items){const p=item.platform;p.setVisible(false);item.art=scene.add.tileSprite(p.x,p.y,180,22,'forest-platform-v1').setDepth(2);}
  // Callback postupdate: copia posição, transparência e estado ativo depois
  // da atualização da cena. A arte não participa das colisões do Arcade.
  const sync=()=>{for(const item of items){const p=item.platform;item.art.setPosition(p.x,p.y).setAlpha(p.alpha).setVisible(p.active);}};
  // on registra a sincronização; once remove esse mesmo callback no shutdown,
  // impedindo que reinícios acumulem listeners associados à cena anterior.
  scene.events.on('postupdate',sync);scene.events.once('shutdown',()=>scene.events.off('postupdate',sync));
}
