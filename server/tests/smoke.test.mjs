import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create();
process.env.MONGO_URI = mongod.getUri('nickelbros_test');
process.env.NODE_ENV = 'test';
process.env.PORT = '5099';

const { default: app } = await import('../src/app.js');
const { connectDB } = await import('../src/config/db.js');
const mongoose = (await import('mongoose')).default;

await connectDB();
const server = app.listen(5099);
const BASE = 'http://127.0.0.1:5099/api/v1';

let pass = 0;
let fail = 0;
const check = (name, ok, extra = '') => {
  if (ok) {
    pass += 1;
    console.log('  ok   ' + name);
  } else {
    fail += 1;
    console.log('  FAIL ' + name + ' ' + extra);
  }
};

const call = async (method, path, opts = {}) => {
  const { body, token } = opts;
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
};

const { default: User } = await import('../src/models/User.js');
await User.create({
  name: 'Test Admin',
  email: 'admin@test.com',
  password: 'Admin@12345',
  role: 'super_admin',
});

console.log('\nhealth + auth');
check('GET /health', (await call('GET', '/health')).status === 200);

const badLogin = await call('POST', '/auth/login', {
  body: { email: 'admin@test.com', password: 'wrong' },
});
check('login rejects wrong password', badLogin.status === 401);

const badPayload = await call('POST', '/auth/login', { body: { email: 'nope' } });
check('login validates payload', badPayload.status === 400, JSON.stringify(badPayload.json));

const login = await call('POST', '/auth/login', {
  body: { email: 'admin@test.com', password: 'Admin@12345' },
});
check('login succeeds', login.status === 200 && !!login.json?.data?.accessToken);
check('password never returned', login.json?.data?.user?.password === undefined);
const token = login.json?.data?.accessToken;

check('GET /auth/me without token = 401', (await call('GET', '/auth/me')).status === 401);
check('GET /auth/me with token = 200', (await call('GET', '/auth/me', { token })).status === 200);

console.log('\nhouses (CRUD + slug + public filter)');
const created = await call('POST', '/houses', {
  token,
  body: {
    title: { en: 'Heritage Craftsman on Oak Bay' },
    price: 89000,
    squareFeet: 1800,
    stories: 2,
    region: 'bc-vancouver-island',
    currentLocation: { city: 'Victoria', province: 'BC', lat: 48.4284, lng: -123.3656 },
  },
});
check('create house', created.status === 201, JSON.stringify(created.json));
check(
  'slug auto-generated',
  created.json?.data?.slug === 'heritage-craftsman-on-oak-bay',
  created.json?.data?.slug
);
const houseId = created.json?.data?._id;

const missingRequired = await call('POST', '/houses', { token, body: { price: 1 } });
check('create rejects missing title', missingRequired.status === 400);

check('create without token = 401', (await call('POST', '/houses', { body: {} })).status === 401);

const publicList = await call('GET', '/houses');
check('draft hidden from public list', publicList.json?.data?.length === 0);

const adminList = await call('GET', '/houses', { token });
check('draft visible to admin', adminList.json?.data?.length === 1);
check('list returns meta', adminList.json?.meta?.total === 1);

await call('PATCH', '/houses/' + houseId, { token, body: { status: 'published' } });
check('published house visible publicly', (await call('GET', '/houses')).json?.data?.length === 1);

const bySlug = await call('GET', '/houses/heritage-craftsman-on-oak-bay');
check('GET by slug works', bySlug.status === 200 && bySlug.json?.data?._id === houseId);

// map: a region with a pin; the house joins it by naming the region
const zone = await call('POST', '/calculator/admin/zones', {
  token,
  body: { name: 'Vancouver Island', code: 'vi-test', baseFee: 1000, mapPin: { lat: 48.43, lng: -123.37 } },
});
check('create region with map pin', zone.status === 201 && zone.json?.data?.mapPin?.lat === 48.43);
check('no pin until a house names the region', (await call('GET', '/houses/map')).json?.data?.length === 0);
await call('PATCH', '/houses/' + houseId, { token, body: { region: 'Vancouver Island' } });
const pins = (await call('GET', '/houses/map')).json?.data;
check(
  'GET map pins counts houses by region',
  pins?.length === 1 && pins[0].count === 1 && String(pins[0].houses?.[0]?._id) === houseId
);
await call('DELETE', '/calculator/admin/zones/' + zone.json?.data?._id, { token });
check('GET filters', (await call('GET', '/houses/filters')).json?.data?.price?.max === 89000);
check('404 on unknown id', (await call('GET', '/houses/64b8f0000000000000000000')).status === 404);

const filtered = await call('GET', '/houses?price[gte]=100000');
check('range filter works', filtered.json?.data?.length === 0);
const searched = await call('GET', '/houses?search=craftsman');
check('search works', searched.json?.data?.length === 1, JSON.stringify(searched.json?.meta));

console.log('\ncalculator');
const { default: DeliveryZone } = await import('../src/models/DeliveryZone.js');
await DeliveryZone.create({
  name: 'Vancouver Island',
  code: 'bc-vancouver-island',
  postalPrefixes: ['V8', 'V9'],
  provinces: ['BC'],
  baseFee: 32000,
  perKmRate: 50,
  includedKm: 40,
  minCharge: 28000,
  rangePercent: 25,
  sizeTiers: [
    { maxSquareFeet: 1200, multiplier: 1 },
    { maxSquareFeet: 2000, multiplier: 1.25, flatAddOn: 6000 },
  ],
  surcharges: [{ key: 'ferry', label: { en: 'Barge' }, amount: 15000 }],
  exclusions: [{ text: { en: 'Permits' } }],
});

check('GET /calculator/zones', (await call('GET', '/calculator/zones')).json?.data?.length === 1);

const est = await call('POST', '/calculator/estimate', {
  body: {
    houseId,
    destination: { postalCode: 'V8W 1P6', province: 'BC', lat: 49.2827, lng: -123.1207 },
    surcharges: ['ferry'],
  },
});
const d = est.json?.data;
check(
  'estimate returns a range',
  est.status === 200 && d?.delivery?.low < d?.delivery?.high,
  JSON.stringify(d?.delivery)
);
check('estimate applies ferry surcharge', !!d?.breakdown?.some((b) => b.key === 'ferry'));
check('estimate carries exclusions', d?.exclusions?.length === 1);
check('estimate flags contactSales', d?.contactSales === true);
check('estimate totals house + delivery', d?.totalWithHouse?.low > 89000);

const noZone = await call('POST', '/calculator/estimate', {
  body: { destination: { postalCode: 'M5V 2T6', province: 'ON' } },
});
check('unknown zone falls back to contact sales', noZone.json?.data?.zone === null);

console.log('\nleads + subscribers');
const lead = await call('POST', '/leads', {
  body: { name: 'Jane Dev', email: 'jane@dev.com', type: 'house_inquiry', house: houseId },
});
check('public lead submission', lead.status === 201, JSON.stringify(lead.json));
check('lead validation', (await call('POST', '/leads', { body: { name: 'x' } })).status === 400);
check('lead list needs auth', (await call('GET', '/leads')).status === 401);
check('lead list for admin', (await call('GET', '/leads', { token })).json?.data?.length === 1);

const sub = await call('POST', '/subscribers', {
  body: { email: 'buyer@test.com', regions: ['bc-lower-mainland'] },
});
check('subscribe', sub.status === 201);
const resub = await call('POST', '/subscribers', { body: { email: 'buyer@test.com' } });
check('re-subscribe is idempotent', resub.status === 200);

console.log('\nsettings + dashboard + roles');
check('GET /settings public', (await call('GET', '/settings')).status === 200);
check('PATCH /settings needs auth', (await call('PATCH', '/settings', { body: {} })).status === 401);

const stats = await call('GET', '/dashboard/stats', { token });
check(
  'dashboard stats',
  stats.json?.data?.counts?.houses === 1,
  JSON.stringify(stats.json?.data?.counts)
);

await User.create({
  name: 'Editor',
  email: 'editor@test.com',
  password: 'Editor@12345',
  role: 'editor',
});
const editorLogin = await call('POST', '/auth/login', {
  body: { email: 'editor@test.com', password: 'Editor@12345' },
});
const editorToken = editorLogin.json?.data?.accessToken;
check(
  'editor can create content',
  (await call('POST', '/categories', { token: editorToken, body: { title: { en: 'News' } } }))
    .status === 201
);
check(
  'editor cannot delete',
  (await call('DELETE', '/houses/' + houseId, { token: editorToken })).status === 403
);
check(
  'editor cannot list users',
  (await call('GET', '/users', { token: editorToken })).status === 403
);

console.log(String.fromCharCode(10) + 'media (hosted on this server)');
const sharp = (await import('sharp')).default;
const fsp = await import('node:fs/promises');
const nodePath = await import('node:path');
const { UPLOAD_DIR } = await import('../src/middlewares/upload.js');

const pngBuffer = await sharp({
  create: { width: 1600, height: 900, channels: 3, background: '#1b3a5c' },
})
  .png()
  .toBuffer();

const uploadOne = async (buffer, filename, mime, folder, authToken) => {
  const form = new FormData();
  form.append('files', new Blob([buffer], { type: mime }), filename);
  form.append('folder', folder);
  form.append('alt', 'Mars Bomber on the barge');
  const res = await fetch(BASE + '/media', {
    method: 'POST',
    headers: authToken ? { Authorization: 'Bearer ' + authToken } : {},
    body: form,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
};

check(
  'upload needs auth',
  (await uploadOne(pngBuffer, 'a.png', 'image/png', 'projects')).status === 401
);

const uploaded = await uploadOne(pngBuffer, 'Mars Bomber (1).PNG', 'image/png', 'Projects', token);
const asset = uploaded.json?.data?.[0];
check('upload image', uploaded.status === 201, JSON.stringify(uploaded.json));
check('filename sanitised', /^mars-bomber-1-[0-9a-f]{12}\.png$/.test(nodePath.basename(asset?.path || '')), asset?.path);
const assetPath = (asset?.path || '').split(nodePath.sep).join('/');
check('stored under folder/year/month', /^projects\/\d{4}\/\d{2}\//.test(assetPath), assetPath);
check('dimensions recorded', asset?.width === 1600 && asset?.height === 900);
check('thumbnail generated', !!asset?.thumbnailUrl && asset.thumbnailPath.includes('thumb'));
check('file exists on disk', await fsp.access(nodePath.join(UPLOAD_DIR, asset.path)).then(() => true, () => false));

const served = await fetch(asset.url);
check('served over /uploads', served.status === 200 && served.headers.get('content-type') === 'image/png');
const servedThumb = await fetch(asset.thumbnailUrl);
check('thumbnail served as webp', servedThumb.status === 200 && servedThumb.headers.get('content-type') === 'image/webp');

check('tmp dir left clean', (await fsp.readdir(nodePath.join(UPLOAD_DIR, 'tmp'))).length === 0);

const badType = await uploadOne(Buffer.from('hello'), 'notes.txt', 'text/plain', 'projects', token);
check('rejects unsupported type', badType.status === 400, JSON.stringify(badType.json));

check('media folders endpoint', (await call('GET', '/media/folders', { token })).json?.data?.[0]?.folder === 'projects');
check('media list needs auth', (await call('GET', '/media')).status === 401);

const thumbAbs = nodePath.join(UPLOAD_DIR, asset.thumbnailPath);
check('delete removes db row', (await call('DELETE', '/media/' + asset._id, { token })).status === 200);
check('delete removes file', await fsp.access(nodePath.join(UPLOAD_DIR, asset.path)).then(() => false, () => true));
check('delete removes thumbnail', await fsp.access(thumbAbs).then(() => false, () => true));

check('unknown route = 404', (await call('GET', '/does-not-exist')).status === 404);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
await fsp.rm(nodePath.join(UPLOAD_DIR, 'projects'), { recursive: true, force: true });

server.close();
await mongoose.connection.close();
await mongod.stop();
process.exit(fail ? 1 : 0);
