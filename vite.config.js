/* Configuração do servidor de desenvolvimento e do build. O plugin intercepta
 * somente mensagens de recarregamento completo enviadas pelo servidor Vite. */
import { defineConfig } from 'vite';

export default defineConfig({
  // O recarregamento completo do Vite reinicia o Phaser e descarta a partida.
  // Adie-o até o retorno ao menu; a atualização de CSS continua funcionando.
  plugins: [{
    name: 'wood-defer-full-reload',
    // O Vite chama este gancho ao configurar o servidor; server.ws é o canal
    // que comunica atualizações do desenvolvimento ao navegador.
    configureServer(server) {
      // bind preserva o receptor original de ws.send antes de substituí-lo;
      // ...args coleta argumentos adicionais e os repassa na chamada seguinte.
      const send = server.ws.send.bind(server.ws);
      server.ws.send = (payload, ...args) => {
        // Exige mensagem existente, do tipo objeto e com tipo full-reload.
        // Nesse caso, envia evento próprio para o cliente adiar a recarga.
        if (payload && typeof payload === 'object' && payload.type === 'full-reload') {
          return send({ type: 'custom', event: 'wood:reload-pending', data: { path: payload.path } });
        }
        // Mensagens que não atendem à condição seguem pelo canal original.
        return send(payload, ...args);
      };
    },
  }],
  // Caminhos relativos permitem servir o build a partir da pasta de distribuição.
  base: './',
  build: {
    rollupOptions: {
      // Rollup agrupa Phaser em arquivo separado; a opção seguinte controla
      // apenas o limite de aviso de tamanho, não divide nem comprime o código.
      output: { manualChunks: { phaser: ['phaser'] } },
    },
    // O motor Phaser é distribuído em um chunk próprio de aproximadamente 1,2 MB.
    chunkSizeWarningLimit: 1500,
  },
});
