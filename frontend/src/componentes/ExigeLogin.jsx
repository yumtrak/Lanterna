import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import LayoutConta from './LayoutConta.jsx';

/** Envolve telas que exigem login: sem login, leva a /entrar e volta para cá depois. */
export default function ExigeLogin({ de, children }) {
  const { carregando, usuario } = useAuth();
  if (carregando) return <LayoutConta titulo="Carregando…"><p className="sub">Um instante…</p></LayoutConta>;
  if (!usuario) return <Navigate to="/entrar" state={{ de }} replace />;
  return children;
}
