import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AudioProvider } from './contexts/AudioContext.tsx';
import { CompanionStateProvider } from './contexts/CompanionStateContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <CompanionStateProvider>
    <AudioProvider>
      <App />
    </AudioProvider>
  </CompanionStateProvider>
);
