import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { tarballNames } from '../../lib/install';
import { REPO_DIR } from '../../lib/routes.mjs';

export function getStaticPaths() {
  return tarballNames('react').map(file => ({ params: { file }, props: { file } }));
}

export const GET: APIRoute = ({ props }) => {
  const file = props.file as string;
  const dir = process.env.KDG_PACKAGES_DIR ?? path.join(REPO_DIR, 'dist');
  return new Response(new Uint8Array(readFileSync(path.join(dir, file))), {
    headers: {
      'Content-Type': 'application/gzip',
      'Content-Disposition': `attachment; filename="${file}"`,
    },
  });
};
