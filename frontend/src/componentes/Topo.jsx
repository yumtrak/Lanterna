import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

// Cabeçalho. Na home os links com # rolam a página; nas outras telas levam à home (prefixo "/").
export default function Topo({ home = true }) {
  const { carregando, usuario, sair } = useAuth();
  const pref = home ? '' : '/';
  return (
    <header className="topo">
      <a className="marca" href={`${pref}#inicio`} aria-label="Lanterna, página inicial">
        <svg className="marca-icone" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 2h6v2H9z" />
          <path d="M7 6h10l1.5 11a2 2 0 0 1-2 2.3h-9a2 2 0 0 1-2-2.3z" />
          <path d="M12 9v6" className="marca-chama" />
        </svg>
        <span>Lanterna</span>
      </a>
      <nav aria-label="Principal">
        <ul className="menu">
          <li><a href={`${pref}#inicio`}>Início</a></li>
          <li><a href={`${pref}#categorias`}>Categorias</a></li>
          <li><a href={`${pref}#acervo`}>Acervo</a></li>
          <li><a href={`${pref}#sobre`}>Sobre</a></li>
          {!carregando && !usuario && <li><Link to="/entrar">Entrar</Link></li>}
          {!carregando && usuario && <li><Link to="/estantes">Estantes</Link></li>}
          {!carregando && usuario && <li><Link to="/marcadores">Marcadores</Link></li>}
          {!carregando && usuario && <li><Link to="/resenhas">Resenhas</Link></li>}
          {!carregando && usuario && <li><Link to="/conta">Minha conta</Link></li>}
          {!carregando && usuario && (
            <li><button type="button" className="link-sair" onClick={sair}>Sair</button></li>
          )}
        </ul>
      </nav>
    </header>
  );
}
