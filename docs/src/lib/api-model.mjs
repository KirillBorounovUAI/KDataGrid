// Inventario de referencia y controles en ../../README.md.

import path from 'node:path';
import { existsSync } from 'node:fs';
import ts from 'typescript';
import { REPO_DIR } from './routes.mjs';

export const MEMBER_TYPES = [
  'GridApi',
  'GridDataApi',
  'GridViewApi',
  'GridSelectionApi',
  'GridSortingApi',
  'GridNavigationApi',
  'GridViewportApi',
  'GridColumnsApi',
  'GridStylesApi',
  'GridOptions',
  'ColumnDefinition',
  'GridEventMap',
  'Renderer',
  'ColumnExtensionInstance',
  'ColumnExtensionServices',
  'SelectionService',
  'KDataGridProps',
];

const OWN_MEMBERS_ONLY = new Set(['SelectionService', 'KDataGridProps']);

const ENTRIES = {
  dist: {
    'kdatagrid-core': 'packages/kdatagrid-core/dist/index.d.ts',
    'kdatagrid-react': 'packages/kdatagrid-react/dist/index.d.ts',
  },
  src: {
    'kdatagrid-core': 'packages/kdatagrid-core/src/index.ts',
    'kdatagrid-react': 'packages/kdatagrid-react/src/index.tsx',
  },
};

const cache = new Map();

/**
 * @param {'dist' | 'src'} source
 * @param {{ core?: string, react?: string }} [override] rutas alternativas (para probar el control con una copia)
 */
export function loadApiModel(source, override = {}) {
  const key = `${source}|${override.core ?? ''}|${override.react ?? ''}`;
  if (cache.has(key)) return cache.get(key);
  const entries = {
    'kdatagrid-core': override.core ?? path.join(REPO_DIR, ENTRIES[source]['kdatagrid-core']),
    'kdatagrid-react': override.react ?? path.join(REPO_DIR, ENTRIES[source]['kdatagrid-react']),
  };
  for (const [name, file] of Object.entries(entries)) {
    if (!existsSync(file)) {
      throw new Error(
        `No existe ${file}. ${source === 'dist' ? `Compilá ${name} antes (npm run build en la raíz compila las bibliotecas y después el sitio).` : ''}`,
      );
    }
  }
  const options = {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    baseUrl: REPO_DIR,
    paths:
      source === 'src'
        ? { 'kdatagrid-core': [ENTRIES.src['kdatagrid-core']], 'kdatagrid-react': [ENTRIES.src['kdatagrid-react']] }
        : { 'kdatagrid-core': [path.relative(REPO_DIR, entries['kdatagrid-core'])] },
  };
  const program = ts.createProgram(Object.values(entries), options);
  const checker = program.getTypeChecker();
  const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });

  const exports = new Map();
  for (const [packageName, file] of Object.entries(entries)) {
    const sourceFile = program.getSourceFile(file);
    const moduleSymbol = sourceFile && checker.getSymbolAtLocation(sourceFile);
    if (!moduleSymbol) throw new Error(`No se pudo leer el módulo ${file}.`);
    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
      const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
      const name = exported.getName();
      const current = exports.get(name);
      if (current) {
        if (current.symbol !== target) throw new Error(`"${name}" se exporta con dos definiciones distintas.`);
        current.packages.add(packageName);
      } else {
        exports.set(name, { symbol: target, packages: new Set([packageName]) });
      }
    }
  }

  const print = (node, sourceFile = node.getSourceFile()) => printer.printNode(ts.EmitHint.Unspecified, node, sourceFile);

  function declarationText(declaration, name) {
    if (ts.isFunctionDeclaration(declaration)) {
      const signature = ts.factory.updateFunctionDeclaration(
        declaration,
        declaration.modifiers?.filter((modifier) => modifier.kind !== ts.SyntaxKind.DefaultKeyword),
        declaration.asteriskToken,
        declaration.name,
        declaration.typeParameters,
        declaration.parameters,
        declaration.type,
        undefined,
      );
      return print(signature, declaration.getSourceFile()).replace(/;?$/, ';');
    }
    if (ts.isVariableDeclaration(declaration)) {
      const type = checker.getTypeAtLocation(declaration);
      return `declare const ${name}: ${checker.typeToString(type, declaration, ts.TypeFormatFlags.NoTruncation)};`;
    }
    return print(declaration);
  }

  function membersOf(name) {
    const entry = exports.get(name);
    if (!entry) throw new Error(`"${name}" no es un export público.`);
    const declaration = entry.symbol.declarations?.find((node) => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node));
    if (!declaration) throw new Error(`"${name}" no es una interfaz.`);
    if (ts.isInterfaceDeclaration(declaration)) {
      const names = [];
      for (const member of declaration.members) {
        const memberName = member.name && ts.isIdentifier(member.name) ? member.name.text : member.name?.getText();
        if (memberName && !names.includes(memberName)) names.push(memberName);
      }
      if (!OWN_MEMBERS_ONLY.has(name)) {
        const type = checker.getDeclaredTypeOfSymbol(entry.symbol);
        for (const property of checker.getPropertiesOfType(type)) {
          if (!names.includes(property.getName())) names.push(property.getName());
        }
      }
      return names;
    }
    return [];
  }

  function memberDeclarations(typeName, member) {
    const entry = exports.get(typeName);
    if (!entry) return [];
    const type = checker.getDeclaredTypeOfSymbol(entry.symbol);
    const property = checker.getPropertyOfType(type, member);
    return property?.declarations ?? [];
  }

  const model = {
    source,
    entries,
    exports: new Map([...exports].map(([name, entry]) => [name, [...entry.packages].sort()])),
    inventory() {
      const ids = [...exports.keys()];
      for (const typeName of MEMBER_TYPES) {
        if (!exports.has(typeName)) continue;
        for (const member of membersOf(typeName)) ids.push(`${typeName}.${member}`);
      }
      return ids.sort();
    },
    signature(id) {
      const [typeName, member] = id.split('.');
      if (member === undefined) {
        const entry = exports.get(typeName);
        if (!entry) return null;
        return (entry.symbol.declarations ?? [])
          .map((declaration) => declarationText(declaration, typeName).replace(/^(?:export\s+)?(?:declare\s+)?/, ''))
          .join('\n');
      }
      const declarations = memberDeclarations(typeName, member);
      if (declarations.length === 0) return null;
      return declarations.map((declaration) => print(declaration).replace(/;?$/, ';')).join('\n');
    },
    packagesOf(name) {
      return [...(exports.get(name)?.packages ?? [])].sort();
    },
  };
  cache.set(key, model);
  return model;
}
