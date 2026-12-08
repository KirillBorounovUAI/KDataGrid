// Punto de entrada de la página: carga los estilos y monta la grilla en el
// marcado de index.html.
import './styles.css';
import { mountFirstGrid } from './grid';

const root = document.querySelector<HTMLElement>('.first-grid-example');
if (!root) throw new Error('Falta el elemento .first-grid-example en index.html.');

mountFirstGrid(root);
