import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { startSaving } from './game/save/SaveManager';
import './styles/global.css';

// Opening every planet for a look around must not touch the real save.
const sandbox = import.meta.env.DEV && new URLSearchParams(window.location.search).has('all');
if (!sandbox) startSaving();

createRoot(document.getElementById('root')!).render(<App />);
