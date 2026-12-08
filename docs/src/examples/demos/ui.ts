/**
 * Ayudas para armar con DOM la página y los controles de las demos sin
 * framework. No tienen relación con la grilla: en tu aplicación usarías tus
 * propios controles.
 */

export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: { className?: string; text?: string } = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.className) node.className = options.className;
  if (options.text !== undefined) node.textContent = options.text;
  node.append(...children);
  return node;
}

export interface DemoPage {
  /** Barra de controles, entre el encabezado y la grilla. */
  controls: HTMLElement;
  /** Elemento con altura donde se crea la grilla. */
  gridArea: HTMLElement;
  /** Cuerpo de la página, por si la demo agrega algo al lado de la grilla. */
  body: HTMLElement;
}

/** Página de demo: título, descripción, barra de controles y un área para la grilla que ocupa el resto. */
export function demoPage(container: HTMLElement, title: string, description: string): DemoPage {
  const controls = element('div', { className: 'kdg-demos-controls' });
  const gridArea = element('div', { className: 'kdg-demos-grid-area' });
  const body = element('div', { className: 'kdg-demos-page-body' }, [gridArea]);
  const header = element('div', { className: 'kdg-demos-page-header' }, [element('h2', { text: title }), element('p', { text: description })]);
  container.append(element('div', { className: 'kdg-demos-page' }, [header, controls, body]));
  return { controls, gridArea, body };
}

export function button(label: string, onClick: () => void): HTMLButtonElement {
  const node = element('button', { text: label });
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

export interface Checkbox {
  label: HTMLLabelElement;
  input: HTMLInputElement;
}

export function checkbox(text: string, checked: boolean, onChange: (checked: boolean) => void): Checkbox {
  const input = element('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return { label: element('label', {}, [input, text]), input };
}

export interface Select<V extends string> {
  label: HTMLLabelElement;
  input: HTMLSelectElement;
  value(): V;
}

export function select<V extends string>(text: string, options: readonly { value: V; label: string }[], value: V, onChange: (value: V) => void): Select<V> {
  const input = element('select');
  for (const option of options) input.append(new Option(option.label, option.value, false, option.value === value));
  input.addEventListener('change', () => onChange(input.value as V));
  return { label: element('label', {}, [text, input]), input, value: () => input.value as V };
}

/** Grupo de controles con un rótulo, para la barra. */
export function group(text: string, children: Node[]): HTMLElement {
  return element('div', { className: 'kdg-demos-control-group' }, [element('span', { className: 'kdg-demos-control-label', text }), ...children]);
}
