import { useState } from 'react';
import { KDataGrid, reactRenderer } from 'kdatagrid-react';
import type { ColumnDefinition, GridLifecycleEvent } from 'kdatagrid-react';
import '../themes/tema-moderno.css';
import './projects.css';

const states = {
  done: 'Completado',
  active: 'En curso',
  risk: 'En riesgo',
  pending: 'Pendiente',
};

interface Project {
  name: string;
  description?: string;
  team: string;
  owner: string;
  progress: number;
  state: keyof typeof states;
  budget: number;
}

const projects: Project[] = [
  { name: 'Portal de clientes', team: 'Diseño', owner: 'Ana Torres', progress: 100, state: 'done', budget: 12500 },
  {
    name: 'Sistema de diseño',
    description: 'Biblioteca de componentes para la web y la aplicación móvil.',
    team: 'Diseño', owner: 'Lucas Ruiz', progress: 80, state: 'active', budget: 8200,
  },
  {
    name: 'Migración de servicios',
    description: 'Pendiente de validación técnica.',
    team: 'Ingeniería', owner: 'Martín Díaz', progress: 42, state: 'risk', budget: 18600,
  },
  { name: 'Aplicación móvil', team: 'Ingeniería', owner: 'Sofía Pérez', progress: 75, state: 'active', budget: 24800 },
  { name: 'Integración de pagos', team: 'Ingeniería', owner: 'Laura Ortiz', progress: 20, state: 'pending', budget: 9400 },
  {
    name: 'Campaña de lanzamiento',
    description: 'Piezas para redes sociales y anuncios en buscadores.',
    team: 'Marketing', owner: 'Diego Silva', progress: 60, state: 'active', budget: 6700,
  },
];

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function Owner({ name }: { name: string }) {
  const initials = name.split(' ').map(word => word[0]).join('');
  const tone = Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
  return (
    <span className="project-owner">
      <span className="project-avatar" data-tone={tone} aria-hidden="true">{initials}</span>
      {name}
    </span>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <span className="project-progress">
      <span className="project-track" aria-hidden="true">
        <span style={{ width: value + '%' }} />
      </span>
      {value} %
    </span>
  );
}

const columns: ColumnDefinition<Project>[] = [
  {
    header: 'Proyecto', width: 245, minWidth: 150, wrapMode: 'word', valueAccessor: row => row.name,
    renderer: reactRenderer((_, { row }) => (
      <div className="project-name">
        {row.name}
        {row.description && <span className="project-description">{row.description}</span>}
      </div>
    )),
  },
  { header: 'Equipo', width: 204, valueAccessor: row => row.team },
  {
    header: 'Responsable', width: 186, valueAccessor: row => row.owner,
    renderer: reactRenderer((_, { row }) => <Owner name={row.owner} />),
  },
  {
    header: 'Progreso', width: 176, valueAccessor: row => row.progress,
    renderer: reactRenderer((_, { row }) => <Progress value={row.progress} />),
  },
  {
    header: 'Estado', width: 179, valueAccessor: row => states[row.state],
    renderer: reactRenderer((_, { row }) => (
      <span className="project-state" data-state={row.state}>{states[row.state]}</span>
    )),
  },
  {
    header: 'Presupuesto', width: 154, valueAccessor: row => row.budget,
    displayFormatter: value => money.format(Number(value)), cellStyle: { textAlign: 'right' },
  },
];

function prepare({ api }: GridLifecycleEvent<Project>) {
  api.sorting.set([{ columnIndex: 1, direction: 'asc' }, { columnIndex: 3, direction: 'desc' }]);
  // La selección y la celda actual reciben el índice de origen, aun después de ordenar.
  const sourceIndex = projects.findIndex(row => row.state === 'risk');
  api.selection.select([sourceIndex]);
  api.navigation.setCurrentCell({ sourceIndex, columnIndex: 0 });
}

export function ProjectsReact() {
  const [scheme, setScheme] = useState('light');
  return (
    <div className="projects">
      <label>
        Esquema de la grilla
        <select value={scheme} onChange={event => setScheme(event.target.value)}>
          <option value="light">Moderno claro</option>
          <option value="dark">Moderno oscuro</option>
        </select>
      </label>
      <div className="projects-grid" style={{ colorScheme: scheme }}>
        <KDataGrid
          className="tema-moderno"
          dataset={projects}
          columns={columns}
          onReady={prepare}
        />
      </div>
    </div>
  );
}
