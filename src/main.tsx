import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AISessionProvider} from './context/AISessionContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AISessionProvider>
    <App />
  </AISessionProvider>
);
