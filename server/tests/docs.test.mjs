/**
 * Documentation drift guard.
 *
 * Walks the live Express router and checks every route against the OpenAPI
 * spec in src/docs/. A new endpoint that nobody documented fails here, which
 * is the whole point: the docs cannot silently go stale.
 *
 *   npm run docs:check
 */
import app from '../src/app.js';
import { openapiSpec } from '../src/docs/openapi.js';

const METHODS = ['get', 'post', 'patch', 'put', 'delete'];

/** Express mount regexps back into path segments. */
const mountPath = (source) => {
  let segment = source;
  if (segment.includes('(?=')) segment = segment.split('(?=')[0];
  segment = segment.replace(/^\^/, '').replace(/\$$/, '');
  segment = segment.split('\\/').join('/');
  segment = segment.replace(/\/\?$/, '');
  return segment === '/' ? '' : segment;
};

const normalise = (path) => {
  const withBraces = path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
  const trimmed = withBraces.length > 1 ? withBraces.replace(/\/$/, '') : withBraces;
  return trimmed || '/';
};

const collectRoutes = (stack, prefix, found) => {
  stack.forEach((layer) => {
    if (layer.route) {
      const path = normalise(prefix + layer.route.path);
      Object.keys(layer.route.methods)
        .filter((method) => METHODS.includes(method))
        .forEach((method) => found.add(`${method.toUpperCase()} ${path}`));
    } else if (layer.name === 'router' && layer.handle?.stack) {
      collectRoutes(layer.handle.stack, prefix + mountPath(layer.regexp.source), found);
    }
  });
};

const liveRoutes = new Set();
collectRoutes(app._router.stack, '', liveRoutes);

// The docs UI serves itself; it is not part of the documented API surface.
const IGNORED = (route) => route.includes(' /api/v1/docs');

const apiPrefix = openapiSpec.servers[0].url.replace(/^https?:\/\/[^/]+/, '');

const documented = new Set();
Object.entries(openapiSpec.paths).forEach(([path, operations]) => {
  Object.keys(operations)
    .filter((method) => METHODS.includes(method))
    .forEach((method) => documented.add(`${method.toUpperCase()} ${apiPrefix}${path}`));
});

const actual = [...liveRoutes].filter((route) => !IGNORED(route)).sort();

const undocumented = actual.filter((route) => !documented.has(route));
const stale = [...documented].filter((route) => !liveRoutes.has(route)).sort();

console.log(`live routes: ${actual.length}`);
console.log(`documented operations: ${documented.size}`);

if (undocumented.length) {
  console.log('\nRoutes missing from the OpenAPI spec (add them to src/docs/paths.js):');
  undocumented.forEach((route) => console.log('  - ' + route));
}

if (stale.length) {
  console.log('\nDocumented operations that no longer exist (remove them from src/docs/paths.js):');
  stale.forEach((route) => console.log('  - ' + route));
}

if (undocumented.length || stale.length) {
  console.log(`\nFAIL: ${undocumented.length} undocumented, ${stale.length} stale`);
  process.exit(1);
}

console.log('\nOK: every route is documented and every documented route exists.');
process.exit(0);
