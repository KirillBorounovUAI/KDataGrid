// Textos para que un agente recorra el manual por su cuenta. Los leen el
// componente AgentPrompt, la versión Markdown de la página y `/llms.txt`.

/**
 * Lugar de la dirección del manual en los textos para copiar. La página lo
 * reemplaza en el navegador por el origen del sitio que se está leyendo; en la
 * versión en texto queda así, para que lo complete el lector.
 */
export const MANUAL_ORIGIN_PLACEHOLDER = '<dirección del manual>';

const AT = MANUAL_ORIGIN_PLACEHOLDER;

export type AgentPromptKind = 'tarea' | 'proyecto';

export const AGENT_PROMPTS: Record<AgentPromptKind, { title: string; text: string }> = {
  tarea: {
    title: 'Consulta para un agente que puede abrir el manual',
    text: [
      `El manual de KDataGrid está en ${AT}.`,
      `Empezá por ${AT}/llms.txt: es el índice en texto, con un enlace a cada guía, a la referencia de la API y a cada ejemplo, y explica cómo recorrerlo.`,
      'Abrí las páginas que hagan falta para esta tarea y seguí sus enlaces. Usá sólo las importaciones, las opciones y los métodos que figuran en la referencia.',
      '',
      'Uso KDataGrid con React. Mostrame cómo ocultar la columna Precio desde un botón y volver a mostrarla.',
      '',
      'Al terminar, decime qué páginas del manual abriste.',
    ].join('\n'),
  },
  proyecto: {
    title: 'Para el archivo de instrucciones de tu proyecto',
    text: [
      '## KDataGrid',
      '',
      'Este proyecto usa KDataGrid con React (paquetes `kdatagrid-core` y `kdatagrid-react`).',
      'Antes de escribir o cambiar código que use la grilla, consultá su manual:',
      '',
      `- El índice en texto está en ${AT}/llms.txt. Enlaza cada guía, la referencia de la API y cada ejemplo, y explica cómo recorrerlo.`,
      '- Abrí la guía de la tarea y la página de referencia de cada miembro que uses. Cada página tiene versión en texto: su dirección sin la barra final y con `.md`.',
      '- Usá sólo las importaciones, opciones, métodos y eventos que figuran en la referencia. Si un nombre no está ahí, no existe en esta versión: no lo supongas a partir de otra grilla.',
      '- Si no podés abrir el manual, decilo y pedí los archivos. No respondas de memoria.',
    ].join('\n'),
  },
};

/**
 * Cómo recorrer el manual en texto. Va en `/llms.txt`, antes de las listas de
 * enlaces: es lo primero que lee un agente que llega al índice.
 */
export const AGENT_NAVIGATION: string[] = [
  'Los enlaces de este índice llevan a páginas en texto (Markdown). Dentro de cada página, los enlaces a otras páginas del manual también llevan a su versión en texto: se puede recorrer todo sin salir de `.md`.',
  'Para resolver una tarea, abrí la guía que la nombra en «Empezar», «Guías por tarea», «Estilos y temas» o «Extensiones y recetas». Después abrí la página de referencia de cada opción, método o evento que vayas a usar.',
  'La referencia trae la firma exacta de cada miembro, tomada de los paquetes. Si un nombre no figura en la referencia, no existe en esta versión. [/referencia.md](/referencia.md) lista todos los símbolos públicos y la página donde está cada uno.',
  'Para partir de código que funciona, abrí un ejemplo de «Ejemplos»: cada uno trae todos sus archivos. Un archivo suelto está en `/fuentes/<ruta del archivo>.md`.',
  'Si la grilla no se ve o no responde como se espera, [/diagnostico/sintomas.md](/diagnostico/sintomas.md) parte del síntoma.',
  'Las direcciones `/sandbox/<id>/` (un ejemplo ejecutándose) y `/probar/` (el configurador) son páginas interactivas, y el buscador del sitio también: necesitan un navegador que ejecute JavaScript. Leyendo texto no se pueden ejecutar: el código completo de cada ejemplo está en `/ejemplos/<id>.md` y lo que se busca por nombre, en este índice y en `/referencia.md`.',
  'Los enlaces empiezan con `/`: se resuelven contra el origen del sitio donde está este archivo.',
];
