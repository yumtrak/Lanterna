// Ponto de entrada da PÁGINA DO LEITOR (leitor.html?livro=dom-casmurro).
// É uma página separada da home de propósito: o CSS do leitor não pode misturar com o da home.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/400-italic.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';

import './estilos/leitor.css';
import Leitor from './leitor/Leitor.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';

const slug = new URLSearchParams(window.location.search).get('livro') || '';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Leitor slug={slug} />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
