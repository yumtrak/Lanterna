// Configuração do Vite (o "servidor de desenvolvimento" do React).
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy: tudo que o navegador pedir em /api/... é repassado ao backend Java (porta 8080).
    // Vantagem: o front e o back parecem estar no mesmo endereço, então não há problema de CORS.
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  // Duas páginas: a home (index.html) e o leitor (leitor.html), cada uma com seu próprio CSS.
  build: {
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), leitor: resolve(import.meta.dirname, 'leitor.html') },
    },
  },
  // Configuração dos testes (Vitest): simula um navegador com o jsdom.
  test: { environment: 'jsdom' },
});
