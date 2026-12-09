const repository = 'KirillBorounovUAI/KDataGrid';

export const archive = (name, version) => `${name}-${version}.tgz`;

export function archives(integration, version) {
  const names = integration === 'vanilla' ? ['kdatagrid-core'] : ['kdatagrid-core', 'kdatagrid-react'];
  return names.map(name => archive(name, version));
}

export function distributionUrl(version) {
  return `https://raw.githubusercontent.com/${repository}/v${version}/dist/`;
}

export function installCommand(integration, version, source) {
  if (source === 'npm') {
    const name = integration === 'react' ? 'kdatagrid-react' : 'kdatagrid-core';
    return `npm install --save-exact ${name}@${version}`;
  }
  const base = source === 'local' ? './' : distributionUrl(version);
  return `npm install ${archives(integration, version).map(file => base + file).join(' ')}`;
}
