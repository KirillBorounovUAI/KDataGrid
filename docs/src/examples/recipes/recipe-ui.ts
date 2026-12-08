// Controles mínimos de los ejemplos de recetas: botones, un panel de estado y
// un registro de eventos. Es presentación del ejemplo, no parte de la receta.

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(label: string, onClick: () => void): HTMLButtonElement {
  const node = element('button', undefined, label);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

/** Grupo de controles con un título. */
export function group(title: string, ...children: (Node | string)[]): HTMLFieldSetElement {
  const fieldset = element('fieldset', 'recipe-group');
  fieldset.append(element('legend', undefined, title), ...children);
  return fieldset;
}

/** Registro de los últimos mensajes, el más nuevo arriba. */
export function createLog(title: string): { root: HTMLElement; write(message: string): void; clear(): void } {
  const root = element('section', 'recipe-log');
  const heading = element('h4', undefined, title);
  const list = element('ol');
  list.setAttribute('aria-live', 'polite');
  root.append(heading, list);
  return {
    root,
    write(message) {
      const item = element('li', undefined, message);
      list.prepend(item);
      while (list.children.length > 12) list.lastElementChild?.remove();
    },
    clear() {
      list.replaceChildren();
    },
  };
}
