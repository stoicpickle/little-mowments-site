import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

// Compare with the production Worker before zone-level HTML transformations.
const origin = 'https://little-mowments.russwonsley.workers.dev';
let checked = 0;
async function compareDirectory(dir, prefix) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    const urlPath = prefix + '/' + entry.name;
    if (entry.isDirectory()) {
      await compareDirectory(file, urlPath);
      continue;
    }
    if (!prefix && ['_headers', '_redirects'].includes(entry.name)) continue;
    const route = urlPath.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    const response = await fetch(new URL(route, origin), { redirect: 'manual' });
    assert.equal(response.status, 200, route);
    const liveBytes = Buffer.from(await response.arrayBuffer());
    assert.ok(liveBytes.equals(await readFile(file)), 'Production differs at ' + route);
    checked++;
  }
}
await compareDirectory('public', '');
console.log('Verified ' + checked + ' repository files against the active production Worker.');
