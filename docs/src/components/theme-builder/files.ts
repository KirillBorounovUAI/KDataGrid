import { slug, type Project } from './model';
import { generate } from './css';

export function files(p: Project, base: Project) {
  const name = slug(p.name);
  const data = `const dataset = [{ producto: 'Monitor', precio: 320 }, { producto: 'Teclado', precio: 85 }];
const columns = [
  { header: 'Producto', width: 220, valueAccessor: (fila: typeof dataset[number]) => fila.producto },
  { header: 'Precio', width: 120, valueAccessor: (fila: typeof dataset[number]) => fila.precio },
];`;
  return [
    { name: name + '.css', text: generate(p, base) },
    {
      name: 'main.ts',
      text: `import { createGrid } from 'kdatagrid-core';
import './${name}.css';

${data}

// En el HTML agregá <div id="grilla" style="height: 360px"></div>.
export const grid = createGrid(document.querySelector<HTMLElement>('#grilla')!, {
  dataset, columns, className: '${name}',
});
`,
    },
    {
      name: 'Productos.tsx',
      text: `import { KDataGrid } from 'kdatagrid-react';
import './${name}.css';

${data}

export function Productos() {
  return (
    <div style={{ height: 360 }}>
      <KDataGrid dataset={dataset} columns={columns} className="${name}" />
    </div>
  );
}
`,
    },
    { name: name + '.json', text: JSON.stringify(p, null, 2) + '\n' },
  ];
}

export function download(name: string, data: Blob | string) {
  const url = URL.createObjectURL(
    typeof data === 'string' ? new Blob([data], { type: 'text/plain;charset=utf-8' }) : data,
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

// ZIP sin compresión para los cuatro archivos pequeños de texto. Los registros
// locales y el directorio central comparten CRC, tamaño y nombre UTF-8.
export function zip(entries: { name: string; text: string }[]) {
  const encoder = new TextEncoder();
  const local: BlobPart[] = [],
    directory: BlobPart[] = [];
  let offset = 0,
    length = 0;
  const u16 = (n: number) => [n & 255, (n >>> 8) & 255];
  const u32 = (n: number) => [...u16(n), ...u16(n >>> 16)];
  for (const entry of entries) {
    const data = encoder.encode(entry.text),
      name = encoder.encode(entry.name);
    let crc = -1;
    for (const b of data) {
      crc ^= b;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const common = [
      ...u16(20),
      ...u16(0x800),
      0,
      0,
      0,
      0,
      33,
      0,
      ...u32(~crc),
      ...u32(data.length),
      ...u32(data.length),
      ...u16(name.length),
      0,
      0,
    ];
    const header = Uint8Array.from([...u32(0x04034b50), ...common, ...name]);
    const record = Uint8Array.from([
      ...u32(0x02014b50),
      ...u16(20),
      ...common,
      ...Array(10).fill(0),
      ...u32(offset),
      ...name,
    ]);
    local.push(header, data);
    directory.push(record);
    offset += header.length + data.length;
    length += record.length;
  }
  const count = u16(entries.length);
  return new Blob(
    [
      ...local,
      ...directory,
      Uint8Array.from([...u32(0x06054b50), 0, 0, 0, 0, ...count, ...count, ...u32(length), ...u32(offset), 0, 0]),
    ],
    { type: 'application/zip' },
  );
}
