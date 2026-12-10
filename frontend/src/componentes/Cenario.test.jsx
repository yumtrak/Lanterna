import { expect, test } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import Cenario from './Cenario.jsx';

test('desenha a imagem de fundo e posiciona o cenário sem quebrar (jsdom, sem matchMedia)', async () => {
  const { container, unmount } = render(<Cenario />);
  expect(container.querySelector('.cenario-imagem img')).toBeTruthy();
  // A posição é aplicada no próximo quadro de animação, então esperamos por ele.
  await waitFor(() => expect(container.querySelector('.cenario-imagem').style.transform).toContain('translate3d'));
  unmount(); // a limpeza dos ouvintes não pode lançar erro
});
