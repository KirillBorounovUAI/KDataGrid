// Punto de entrada de la aplicación: monta <App /> en el elemento #root de
// index.html. root.unmount() desmontaría la aplicación entera, y con ella
// cada <KDataGrid>.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
