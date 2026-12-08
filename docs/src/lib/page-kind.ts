/** Tipo de página según su sección del manual. */
export function pageKind(id: string): string {
  const section = id.split('/')[0];
  switch (section) {
    case 'inicio':
      return 'Inicio rápido';
    case 'guias':
    case 'estilos':
      return 'Guía';
    case 'extensiones':
      return id === 'extensiones/crear-una-extension' || id === 'extensiones/columna-de-checkbox' || id === 'extensiones' ? 'Guía' : 'Receta';
    case 'referencia':
      return 'Referencia';
    case 'diagnostico':
      return 'Diagnóstico';
    case 'galeria':
    case 'probar':
      return 'Ejemplos';
    case 'asistentes':
      return 'Ayuda';
    case 'index':
    case '':
      return 'Portada';
    default:
      return 'Manual';
  }
}
