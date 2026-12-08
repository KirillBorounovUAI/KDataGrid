/**
 * Treinta filas con textos que suelen dar problemas: HTML, saltos de línea,
 * símbolos, cadenas sin espacios y escritura de derecha a izquierda. La grilla
 * los muestra siempre como texto: nunca interpreta un valor como HTML.
 */
export interface SpecialRow {
  id: number;
  label: string;
  content: string;
}

export function buildSpecialRows(): SpecialRow[] {
  const base: Array<[string, string]> = [
    ['HTML como texto', '<script>alert(1)</script> <b>negrita</b> <img src=x onerror=alert(1)> &amp;entidad&lt;'],
    ['Salto de línea explícito (\\n)', 'Línea uno\nLínea dos\nLínea tres'],
    ['Salto de línea CRLF (\\r\\n)', 'Primera línea\r\nSegunda línea'],
    ['Símbolos y otros alfabetos', '🚀🔥💯 café ☕ €100 ± ∞ ñáéíóú 中文 日本語'],
    ['Cadena larga sin espacios', 'a'.repeat(400)],
    ['Caracteres invisibles y combinados', 'a​b‌c‍d‎ é̀̂'],
    ['Derecha a izquierda (árabe y hebreo)', 'مرحبا بالعالم — שלום עולם — hola mundo'],
    ['Comillas y barras invertidas', `"comillas dobles" 'simples' \`backticks\` \\barra\\invertida\\`],
    ['Tabulaciones y espacios seguidos', 'col1\tcol2\tcol3     (cinco espacios)'],
    ['Sólo espacios', '   '],
  ];
  const rows: SpecialRow[] = [];
  let id = 1;
  for (let rep = 0; rep < 3; rep++) {
    for (const [label, content] of base) {
      rows.push({ id: id++, label: rep === 0 ? label : `${label} (variante ${rep + 1})`, content: rep === 0 ? content : `${content} ${'·'.repeat(rep)}` });
    }
  }
  return rows;
}
