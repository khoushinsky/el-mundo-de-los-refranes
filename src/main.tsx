import { createRoot } from 'react-dom/client';
import { Game } from './game/Game';
import './styles.css';

createRoot(document.getElementById('root')!).render(<Game />);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('./sw.js', document.baseURI)).catch((error: unknown) => {
      console.warn('Offline installation is unavailable', error);
    });
  });
}
