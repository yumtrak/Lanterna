import { Route, Routes } from 'react-router-dom';
import Cadastro from './paginas/Cadastro.jsx';
import Conta from './paginas/Conta.jsx';
import EstanteDetalhe from './paginas/EstanteDetalhe.jsx';
import Estantes from './paginas/Estantes.jsx';
import EsqueciSenha from './paginas/EsqueciSenha.jsx';
import Entrar from './paginas/Entrar.jsx';
import Home from './paginas/Home.jsx';
import LivroDetalhe from './paginas/LivroDetalhe.jsx';
import Marcadores from './paginas/Marcadores.jsx';
import RedefinirSenha from './paginas/RedefinirSenha.jsx';
import Resenhas from './paginas/Resenhas.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/cadastro" element={<Cadastro />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/redefinir-senha" element={<RedefinirSenha />} />
      <Route path="/conta" element={<Conta />} />
      <Route path="/estantes" element={<Estantes />} />
      <Route path="/estantes/:id" element={<EstanteDetalhe />} />
      <Route path="/marcadores" element={<Marcadores />} />
      <Route path="/resenhas" element={<Resenhas />} />
      <Route path="/livro/:slug" element={<LivroDetalhe />} />
      <Route path="*" element={<main style={{ padding: '4rem 1.25rem' }}><h1>Página não encontrada</h1><p><a href="/">Voltar ao início</a></p></main>} />
    </Routes>
  );
}
