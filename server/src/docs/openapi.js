import { env } from '../config/env.js';
import { components } from './components.js';
import { paths } from './paths.js';

const DESCRIPTION = `
API for the Nickel Bros website and admin panel. The same endpoints serve both:
a request without a token sees only published content, a request with an admin
token also sees drafts.

### Response envelope

Every JSON response has the same shape, so the client needs one handler:

\`\`\`json
{ "success": true, "message": "Success", "data": {}, "meta": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 } }
\`\`\`

\`meta\` is present on list endpoints only. Errors come back as
\`{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }\`.

### Auth

\`POST /auth/login\` returns a 15-minute access token and sets a 30-day refresh
token as an httpOnly cookie. Send the access token as \`Authorization: Bearer <token>\`.
On a 401, call \`POST /auth/refresh\` (with credentials included) and retry once.

Roles: **super_admin** — everything, including user management.
**admin** — all content plus delete plus user management.
**editor** — create and update content, but cannot delete or manage users.

### List query language

Works on every list endpoint:
\`?page=2&limit=12&sort=-createdAt&fields=title,slug&search=craftsman&price[gte]=50000&region=bc-lower-mainland\`

Range operators: \`gte\`, \`gt\`, \`lte\`, \`lt\`, \`in\`, \`ne\`.

### Bilingual fields

Text the site displays is stored as \`{ "en": "...", "fr": "..." }\`. English is
required, French is optional and falls back to English in the front end.

### Media

Files are hosted on this server and served from \`/uploads\`. Upload returns the
absolute \`url\` (and \`thumbnailUrl\` for raster images) — store those on the
content record, do not rebuild paths by hand.
`.trim();

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Nickel Bros API',
    version: '1.0.0',
    description: DESCRIPTION,
    contact: { name: 'Höski', url: 'https://hoski.ca' },
  },

  servers: [
    {
      url: (env.publicUrl || 'http://localhost:' + env.port) + env.apiPrefix,
      description: env.isProd ? 'Production' : 'Local development',
    },
  ],

  tags: [
    { name: 'System', description: 'Health check' },
    { name: 'Auth', description: 'Login, token refresh, own profile' },
    { name: 'Users', description: 'Admin panel accounts and roles' },
    { name: 'Media', description: 'Uploads, hosted on this server' },
    { name: 'Dashboard', description: 'Admin landing statistics' },
    { name: 'Settings', description: 'Global site configuration' },
    { name: 'Houses', description: 'Home-sales listings' },
    { name: 'Calculator', description: 'Move cost estimate and its rate table' },
    { name: 'Projects', description: 'Industrial case studies' },
    { name: 'Services', description: 'Service offerings and the factory-to-foundation journey' },
    { name: 'Equipment', description: 'Fleet' },
    { name: 'Blog', description: 'Posts and categories' },
    { name: 'Events', description: 'Major moves, tours, workshops' },
    { name: 'Clients & partners', description: 'Logo strips and testimonials' },
    { name: 'Company', description: 'Team, locations, editable pages' },
    { name: 'Leads', description: 'Form submissions and the admin CRM view' },
    { name: 'Subscribers', description: 'Newsletter list' },
  ],

  components,
  paths,
};
