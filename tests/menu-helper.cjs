/* Função auxiliar dos testes de interface: localiza uma opção do MenuScene
 * pelo texto exibido e executa um clique de mouse em sua área interativa. */
// page é a página Playwright e label o texto esperado. async permite aguardar
// a importação, a opção aparecer e o clique antes de devolver o controle ao teste.
exports.menuClick=async(page,label)=>{
  // evaluate executa a função no navegador. A importação dinâmica obtém a
  // instância exportada pelo módulo principal carregado pela página.
  await page.evaluate(async()=>{window.__woodTestGame=(await import(document.querySelector('script[src*="/src/main.js"]').src)).game;});
  // Aguarda tanto a cena ativa quanto uma entrada com o texto procurado. some
  // retorna true quando encontra pelo menos um item que satisfaz a comparação.
  await page.waitForFunction(label=>{const game=window.__woodTestGame,scene=game.scene.getScene('MenuScene');return game.scene.isActive('MenuScene')&&Boolean(scene.menuEntries?.some(entry=>entry.label.text===label));},label);
  // find recupera a entrada correspondente; as coordenadas hit são usadas no
  // clique com duração de 50 ms, simulando pressionamento e liberação do mouse.
  // A função só encontra opções presentes em menuEntries; rótulos removidos ou
  // ocultos no fluxo atual não são acessíveis por esta busca.
  const pos=await page.evaluate(label=>{const entry=window.__woodTestGame.scene.getScene('MenuScene').menuEntries.find(item=>item.label.text===label);return{x:entry.hit.x,y:entry.hit.y};},label);
  await page.mouse.click(pos.x,pos.y,{delay:50});
};
