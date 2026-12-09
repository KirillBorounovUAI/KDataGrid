import { readFileSync } from 'node:fs';
import path from 'node:path';
import { REPO_DIR } from './routes.mjs';
import { archives, installCommand } from '../../../scripts/installation.mjs';

export type InstallPart = 'download' | 'app' | 'npm' | 'github' | 'local';
export type InstallIntegration = 'vanilla' | 'react';

const { version } = JSON.parse(readFileSync(path.join(REPO_DIR, 'package.json'), 'utf8'));

export function tarballNames(integration: InstallIntegration): string[] {
  return archives(integration, version);
}

export function installCommands(integration: InstallIntegration, part: Exclude<InstallPart, 'download'>): string {
  if (part === 'app') {
    const template = integration === 'vanilla' ? 'vanilla-ts' : 'react-ts';
    return `npm create vite@latest mi-grilla -- --template ${template} --no-interactive\ncd mi-grilla`;
  }
  return installCommand(integration, version, part);
}
