// Contrato en ../../../../engineering/specs/03-columns.md

let sharedContext: CanvasRenderingContext2D | null = null;

function getContext(): CanvasRenderingContext2D {
  if (!sharedContext) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('kdatagrid-core: no se pudo obtener contexto 2D para medir texto.');
    sharedContext = ctx;
  }
  return sharedContext;
}

export function measureTextWidth(text: string, font: string): number {
  const ctx = getContext();
  if (ctx.font !== font) ctx.font = font;
  return ctx.measureText(text).width;
}

export function readFontFromElement(el: Element): string {
  const style = getComputedStyle(el);
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}
