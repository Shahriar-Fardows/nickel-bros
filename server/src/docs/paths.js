/**
 * OpenAPI path definitions.
 *
 * The ten plain-CRUD resources share one generator, mirroring crudRouter.js —
 * if that router gains a route, add it here too and every resource picks it up.
 * tests/docs.test.mjs fails the build when a live route is missing from this file.
 */

const ref = (name) => ({ $ref: '#/components/schemas/' + name });
const param = (name) => ({ $ref: '#/components/parameters/' + name });
const response = (name) => ({ $ref: '#/components/responses/' + name });

const envelope = (dataSchema, { list = false } = {}) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Success' },
    data: list ? { type: 'array', items: dataSchema } : dataSchema,
    ...(list ? { meta: ref('Meta') } : {}),
  },
});

const ok = (description, dataSchema, options) => ({
  description,
  content: { 'application/json': { schema: envelope(dataSchema, options) } },
});

const jsonBody = (schema, required = true) => ({
  required,
  content: { 'application/json': { schema } },
});

const LIST_PARAMS = [param('page'), param('limit'), param('sort'), param('fields'), param('search')];

const AUTH = [{ bearerAuth: [] }];

/** The seven routes every crudRouter resource exposes. */
export const crudPaths = (base, modelName, { tag, listNote = '', extraListParams = [] } = {}) => {
  const tags = [tag || base];
  const label = modelName.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

  return {
    ['/' + base]: {
      get: {
        tags,
        summary: 'List ' + label + 's',
        description:
          'Public requests only see `status: published`. Send an access token to also get drafts. ' +
          listNote,
        parameters: [...LIST_PARAMS, param('status'), ...extraListParams],
        responses: {
          200: ok('A page of results', ref(modelName), { list: true }),
        },
      },
      post: {
        tags,
        summary: 'Create a ' + label,
        security: AUTH,
        description: 'Requires role editor, admin or super_admin.',
        requestBody: jsonBody(ref(modelName + 'Input')),
        responses: {
          201: ok('Created', ref(modelName)),
          400: response('BadRequest'),
          401: response('Unauthorized'),
          403: response('Forbidden'),
          409: response('Conflict'),
        },
      },
    },

    ['/' + base + '/reorder']: {
      patch: {
        tags,
        summary: 'Reorder ' + label + 's',
        security: AUTH,
        description: 'Sets the `order` field on many records at once, for drag-and-drop lists.',
        requestBody: jsonBody({
          type: 'object',
          required: ['items'],
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  order: { type: 'integer' },
                },
              },
            },
          },
        }),
        responses: {
          200: ok('Order updated', { type: 'object', properties: { count: { type: 'integer' } } }),
          401: response('Unauthorized'),
          403: response('Forbidden'),
        },
      },
    },

    ['/' + base + '/bulk-status']: {
      patch: {
        tags,
        summary: 'Publish or archive many at once',
        security: AUTH,
        requestBody: jsonBody({
          type: 'object',
          required: ['ids', 'status'],
          properties: {
            ids: { type: 'array', items: { type: 'string' } },
            status: { type: 'string', enum: ['draft', 'published', 'archived'] },
          },
        }),
        responses: {
          200: ok(
            'Records updated',
            { type: 'object', properties: { modified: { type: 'integer' } } }
          ),
          401: response('Unauthorized'),
          403: response('Forbidden'),
        },
      },
    },

    ['/' + base + '/{id}']: {
      get: {
        tags,
        summary: 'Get one ' + label + ' by id or slug',
        parameters: [param('idOrSlug')],
        responses: {
          200: ok('The record', ref(modelName)),
          404: response('NotFound'),
        },
      },
      patch: {
        tags,
        summary: 'Update a ' + label,
        security: AUTH,
        parameters: [param('id')],
        requestBody: jsonBody(ref(modelName + 'Input')),
        responses: {
          200: ok('Updated', ref(modelName)),
          400: response('BadRequest'),
          401: response('Unauthorized'),
          403: response('Forbidden'),
          404: response('NotFound'),
        },
      },
      delete: {
        tags,
        summary: 'Delete a ' + label,
        security: AUTH,
        description: 'Requires role admin or super_admin.',
        parameters: [param('id')],
        responses: {
          200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
          401: response('Unauthorized'),
          403: response('Forbidden'),
          404: response('NotFound'),
        },
      },
    },
  };
};

const systemPaths = {
  '/health': {
    get: {
      tags: ['System'],
      summary: 'Liveness check',
      description: 'No auth. Use it for uptime monitoring and container health checks.',
      responses: {
        200: {
          description: 'The API is up',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean' },
                  message: { type: 'string' },
                  timestamp: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
        },
      },
    },
  },
};

const authPaths = {
  '/auth/bootstrap-status': {
    get: {
      tags: ['Auth'],
      summary: 'Is first-run setup still available?',
      description:
        'Public. True only while the users collection is empty, which lets the ' +
        'login screen offer super-admin registration on a fresh deployment. ' +
        'Never reveals whether a particular account exists.',
      responses: {
        200: ok('Bootstrap status', {
          type: 'object',
          properties: { needsSetup: { type: 'boolean', example: false } },
        }),
      },
    },
  },

  '/auth/bootstrap': {
    post: {
      tags: ['Auth'],
      summary: 'Create the first super admin',
      description:
        'Public, but refused with 403 once any user exists — including when two ' +
        'visitors race, because the created account is rolled back if it is not ' +
        'the only one. Signs the new owner in on success. ' +
        'Rate limited to 5 attempts per hour.',
      requestBody: jsonBody({
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Site Owner' },
          email: { type: 'string', format: 'email' },
          password: {
            type: 'string',
            format: 'password',
            description: 'At least 10 characters with upper, lower and a number.',
          },
        },
      }),
      responses: {
        201: ok('Super admin created', {
          type: 'object',
          properties: { user: ref('User'), accessToken: { type: 'string' } },
        }),
        400: response('BadRequest'),
        403: response('Forbidden'),
        429: response('TooManyRequests'),
      },
    },
  },

  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Log in to the admin panel',
      description:
        'There is no public signup — accounts are created by an admin. ' +
        'Returns a 15-minute access token in the body and sets a 30-day refresh token ' +
        'as an httpOnly cookie. Rate limited to 10 attempts per 15 minutes.',
      requestBody: jsonBody({
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@nickelbros.com' },
          password: { type: 'string', format: 'password' },
        },
      }),
      responses: {
        200: ok('Logged in', {
          type: 'object',
          properties: { user: ref('User'), accessToken: { type: 'string' } },
        }),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        429: response('TooManyRequests'),
      },
    },
  },

  '/auth/forgot-password': {
    post: {
      tags: ['Auth'],
      summary: 'Send 4-digit password reset OTP email',
      description: 'Public. Sends a 4-digit code to the requested email address.',
      requestBody: jsonBody({
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
        },
      }),
      responses: {
        200: ok('Verification code sent', { type: 'object' }),
        400: response('BadRequest'),
        429: response('TooManyRequests'),
      },
    },
  },

  '/auth/verify-otp': {
    post: {
      tags: ['Auth'],
      summary: 'Verify 4-digit OTP code',
      description: 'Public. Checks whether the 4-digit code is valid and not expired.',
      requestBody: jsonBody({
        type: 'object',
        required: ['email', 'otp'],
        properties: {
          email: { type: 'string', format: 'email' },
          otp: { type: 'string', example: '1234' },
        },
      }),
      responses: {
        200: ok('OTP verified', { type: 'object' }),
        400: response('BadRequest'),
        429: response('TooManyRequests'),
      },
    },
  },

  '/auth/reset-password': {
    post: {
      tags: ['Auth'],
      summary: 'Reset password with 4-digit OTP',
      description: 'Public. Resets user password if OTP is valid.',
      requestBody: jsonBody({
        type: 'object',
        required: ['email', 'otp', 'newPassword'],
        properties: {
          email: { type: 'string', format: 'email' },
          otp: { type: 'string', example: '1234' },
          newPassword: { type: 'string', format: 'password' },
        },
      }),
      responses: {
        200: ok('Password updated', { type: 'object' }),
        400: response('BadRequest'),
        429: response('TooManyRequests'),
      },
    },
  },

  '/auth/refresh': {
    post: {
      tags: ['Auth'],
      summary: 'Get a new access token',
      description:
        'Reads the refresh token from the httpOnly cookie, so the browser must send ' +
        'credentials (fetch: credentials "include", axios: withCredentials true).',
      responses: {
        200: ok('New access token', {
          type: 'object',
          properties: { accessToken: { type: 'string' } },
        }),
        401: response('Unauthorized'),
      },
    },
  },

  '/auth/logout': {
    post: {
      tags: ['Auth'],
      summary: 'Clear the refresh cookie',
      responses: { 200: ok('Logged out', { type: 'object', nullable: true }) },
    },
  },

  '/auth/me': {
    get: {
      tags: ['Auth'],
      summary: 'Current user',
      security: AUTH,
      responses: { 200: ok('The logged-in user', ref('User')), 401: response('Unauthorized') },
    },
    patch: {
      tags: ['Auth'],
      summary: 'Update own profile',
      security: AUTH,
      description: 'Only name, avatar and phone can be changed here.',
      requestBody: jsonBody({
        type: 'object',
        properties: {
          name: { type: 'string' },
          avatar: { type: 'string' },
          phone: { type: 'string' },
        },
      }),
      responses: {
        200: ok('Updated', ref('User')),
        400: response('BadRequest'),
        401: response('Unauthorized'),
      },
    },
  },

  '/auth/change-password': {
    patch: {
      tags: ['Auth'],
      summary: 'Change own password',
      security: AUTH,
      description: 'Returns a fresh access token, so the client does not get logged out.',
      requestBody: jsonBody({
        type: 'object',
        required: ['currentPassword', 'newPassword'],
        properties: {
          currentPassword: { type: 'string', format: 'password' },
          newPassword: { type: 'string', format: 'password', minLength: 8 },
        },
      }),
      responses: {
        200: ok('Changed', { type: 'object', properties: { accessToken: { type: 'string' } } }),
        400: response('BadRequest'),
        401: response('Unauthorized'),
      },
    },
  },
};

const userPaths = {
  '/users': {
    get: {
      tags: ['Users'],
      summary: 'List admin users',
      security: AUTH,
      description: 'Requires role admin or super_admin.',
      parameters: LIST_PARAMS,
      responses: {
        200: ok('A page of users', ref('User'), { list: true }),
        401: response('Unauthorized'),
        403: response('Forbidden'),
      },
    },
    post: {
      tags: ['Users'],
      summary: 'Create an admin user',
      security: AUTH,
      requestBody: jsonBody({
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password', minLength: 8 },
          role: { type: 'string', enum: ['super_admin', 'admin', 'editor'], default: 'editor' },
          phone: { type: 'string' },
          avatar: { type: 'string' },
        },
      }),
      responses: {
        201: ok('Created', ref('User')),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        403: response('Forbidden'),
        409: response('Conflict'),
      },
    },
  },

  '/users/{id}': {
    get: {
      tags: ['Users'],
      summary: 'Get one user',
      security: AUTH,
      parameters: [param('id')],
      responses: { 200: ok('The user', ref('User')), 404: response('NotFound') },
    },
    patch: {
      tags: ['Users'],
      summary: 'Update a user',
      security: AUTH,
      description: 'Password is ignored here — use the password endpoint so hashing runs.',
      parameters: [param('id')],
      requestBody: jsonBody({
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['super_admin', 'admin', 'editor'] },
          phone: { type: 'string' },
          avatar: { type: 'string' },
          isActive: { type: 'boolean' },
        },
      }),
      responses: {
        200: ok('Updated', ref('User')),
        400: response('BadRequest'),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
    delete: {
      tags: ['Users'],
      summary: 'Delete a user',
      security: AUTH,
      description: 'You cannot delete yourself, and super_admin cannot be deleted.',
      parameters: [param('id')],
      responses: {
        200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
        400: response('BadRequest'),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },

  '/users/{id}/password': {
    patch: {
      tags: ['Users'],
      summary: 'Reset another user password',
      security: AUTH,
      parameters: [param('id')],
      requestBody: jsonBody({
        type: 'object',
        required: ['newPassword'],
        properties: { newPassword: { type: 'string', format: 'password', minLength: 8 } },
      }),
      responses: {
        200: ok('Password reset', { type: 'object', nullable: true }),
        400: response('BadRequest'),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },
};

const mediaPaths = {
  '/media': {
    get: {
      tags: ['Media'],
      summary: 'List media library items',
      security: AUTH,
      parameters: [
        ...LIST_PARAMS,
        {
          name: 'type',
          in: 'query',
          schema: { type: 'string', enum: ['image', 'video', 'document'] },
        },
        { name: 'folder', in: 'query', schema: { type: 'string' }, example: 'projects' },
      ],
      responses: {
        200: ok('A page of media', ref('Media'), { list: true }),
        401: response('Unauthorized'),
      },
    },
    post: {
      tags: ['Media'],
      summary: 'Upload files',
      security: AUTH,
      description:
        'multipart/form-data. Files are stored on this server under /uploads and served from there. ' +
        'Raster images also get a webp thumbnail and their width/height recorded. ' +
        'Max 20 files per request; per-file size limit comes from UPLOAD_MAX_MB (default 200MB). ' +
        'Allowed: jpeg, png, webp, avif, svg, mp4, webm, mov, pdf.',
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['files'],
              properties: {
                files: {
                  type: 'array',
                  items: { type: 'string', format: 'binary' },
                  description: 'Up to 20 files, field name "files"',
                },
                folder: {
                  type: 'string',
                  example: 'projects',
                  description: 'Storage bucket, also the media-library folder. Default "general".',
                },
                alt: { type: 'string', description: 'Alt text applied to every file in this call' },
                tags: { type: 'string', description: 'Comma separated' },
              },
            },
          },
        },
      },
      responses: {
        201: ok('Uploaded', ref('Media'), { list: true }),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        403: response('Forbidden'),
      },
    },
  },

  '/media/folders': {
    get: {
      tags: ['Media'],
      summary: 'Folder list with counts',
      security: AUTH,
      description: 'For the media-library sidebar.',
      responses: {
        200: ok(
          'Folders',
          {
            type: 'object',
            properties: { folder: { type: 'string' }, count: { type: 'integer' } },
          },
          { list: true }
        ),
        401: response('Unauthorized'),
      },
    },
  },

  '/media/{id}': {
    patch: {
      tags: ['Media'],
      summary: 'Edit alt text, folder or tags',
      security: AUTH,
      parameters: [param('id')],
      requestBody: jsonBody({
        type: 'object',
        properties: {
          alt: { type: 'string' },
          folder: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
        },
      }),
      responses: {
        200: ok('Updated', ref('Media')),
        401: response('Unauthorized'),
        404: response('NotFound'),
      },
    },
    delete: {
      tags: ['Media'],
      summary: 'Delete a file',
      security: AUTH,
      description: 'Removes the database row, the original file and its thumbnail.',
      parameters: [param('id')],
      responses: {
        200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
        401: response('Unauthorized'),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },
};

const housePaths = {
  '/houses/map': {
    get: {
      tags: ['Houses'],
      summary: 'Map pins, one per region',
      description:
        'The listings map. A pin is a region (delivery zone) whose `mapPin` is set in the ' +
        'admin Map Points screen; a house is on it when its `region` equals the zone `name`, ' +
        'so choosing the region on a listing is what puts it on the map. Each pin carries ' +
        '`count` and `houses`: the published houses that are available or reserved, with only ' +
        'the fields a popup card needs. Regions with no such house are left out.',
      responses: {
        200: ok(
          'Pins',
          {
            type: 'object',
            properties: {
              _id: { type: 'string' },
              name: { type: 'string', example: 'BC Lower Mainland' },
              code: { type: 'string' },
              lat: { type: 'number' },
              lng: { type: 'number' },
              count: { type: 'integer' },
              houses: { type: 'array', items: ref('House') },
            },
          },
          { list: true }
        ),
      },
    },
  },

  '/houses/filters': {
    get: {
      tags: ['Houses'],
      summary: 'Filter facets',
      description: 'Distinct regions, building types and the price range, for the filter bar.',
      responses: {
        200: ok('Facets', {
          type: 'object',
          properties: {
            regions: { type: 'array', items: { type: 'string' } },
            buildingTypes: { type: 'array', items: { type: 'string' } },
            price: {
              type: 'object',
              properties: { min: { type: 'number' }, max: { type: 'number' } },
            },
          },
        }),
      },
    },
  },

  '/houses/{id}/view': {
    patch: {
      tags: ['Houses'],
      summary: 'Increment the view counter',
      description: 'Public and fire-and-forget — call it once per detail-page load.',
      parameters: [param('id')],
      responses: { 200: ok('Recorded', { type: 'object', nullable: true }), 404: response('NotFound') },
    },
  },
};

const projectPaths = {
  '/projects/flagship': {
    get: {
      tags: ['Projects'],
      summary: 'Flagship case studies',
      description: 'The hero projects for the industrial page, ordered by "order" then year.',
      parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', default: 4 } }],
      responses: { 200: ok('Flagship projects', ref('Project'), { list: true }) },
    },
  },

  '/projects/facets': {
    get: {
      tags: ['Projects'],
      summary: 'Sector and year facets',
      responses: {
        200: ok('Facets', {
          type: 'object',
          properties: {
            sectors: { type: 'array', items: { type: 'string' } },
            years: { type: 'array', items: { type: 'integer' } },
          },
        }),
      },
    },
  },
};

const calculatorPaths = {
  '/calculator/zones': {
    get: {
      tags: ['Calculator'],
      summary: 'Active delivery zones',
      description: 'Public. Powers the destination dropdown on the listings page.',
      responses: { 200: ok('Zones', ref('DeliveryZone'), { list: true }) },
    },
  },

  '/calculator/estimate': {
    post: {
      tags: ['Calculator'],
      summary: 'Move cost estimate',
      description:
        'Deliberately a ballpark, not a quote. The destination is matched to a zone by ' +
        'postal prefix (longest wins) then province; the result is ' +
        'baseFee + distance + size tier + surcharges, clamped to minCharge and widened ' +
        'to a low/high range. Every response carries the exclusions list and contactSales: true. ' +
        'If no zone matches, "zone" is null and no price is returned — send the user to sales.',
      requestBody: jsonBody({
        type: 'object',
        properties: {
          houseId: {
            type: 'string',
            description: 'When given, square footage, storeys and origin come from the listing',
          },
          squareFeet: { type: 'number' },
          stories: { type: 'number', minimum: 1, maximum: 5 },
          zoneCode: { type: 'string', description: 'Skip matching and force a zone' },
          destination: {
            type: 'object',
            properties: {
              postalCode: { type: 'string', example: 'V8W 1P6' },
              province: { type: 'string', example: 'BC' },
              city: { type: 'string' },
              lat: { type: 'number' },
              lng: { type: 'number' },
            },
          },
          surcharges: {
            type: 'array',
            items: { type: 'string' },
            description: 'Surcharge keys defined on the zone, e.g. ferry, over_width',
          },
        },
      }),
      responses: {
        200: ok('Estimate, or a contact-sales fallback', ref('Estimate')),
        400: response('BadRequest'),
        404: response('NotFound'),
      },
    },
  },

  '/calculator/admin/zones': {
    get: {
      tags: ['Calculator'],
      summary: 'List delivery zones',
      parameters: LIST_PARAMS,
      responses: { 200: ok('Zones', ref('DeliveryZone'), { list: true }) },
    },
    post: {
      tags: ['Calculator'],
      summary: 'Create a delivery zone',
      security: AUTH,
      description:
        'The whole rate table lives here, so the calculator can get smarter without a code change.',
      requestBody: jsonBody(ref('DeliveryZoneInput')),
      responses: {
        201: ok('Created', ref('DeliveryZone')),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        409: response('Conflict'),
      },
    },
  },

  '/calculator/admin/zones/{id}': {
    get: {
      tags: ['Calculator'],
      summary: 'Get one delivery zone',
      parameters: [param('idOrSlug')],
      responses: { 200: ok('The zone', ref('DeliveryZone')), 404: response('NotFound') },
    },
    patch: {
      tags: ['Calculator'],
      summary: 'Update a delivery zone',
      security: AUTH,
      parameters: [param('id')],
      requestBody: jsonBody(ref('DeliveryZoneInput')),
      responses: {
        200: ok('Updated', ref('DeliveryZone')),
        401: response('Unauthorized'),
        404: response('NotFound'),
      },
    },
    delete: {
      tags: ['Calculator'],
      summary: 'Delete a delivery zone',
      security: AUTH,
      parameters: [param('id')],
      responses: {
        200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },
};

const leadPaths = {
  '/leads': {
    post: {
      tags: ['Leads'],
      summary: 'Submit a form',
      description:
        'Public. Every website form goes here — contact, quote request, house inquiry. ' +
        'Rate limited to 20 per hour per IP.',
      requestBody: jsonBody({
        type: 'object',
        required: ['name', 'email'],
        properties: {
          type: {
            type: 'string',
            enum: ['general', 'quote', 'house_inquiry', 'consulting', 'careers'],
            default: 'general',
          },
          division: { type: 'string', enum: ['industrial', 'residential', 'both'] },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: 'string' },
          company: { type: 'string' },
          message: { type: 'string', maxLength: 5000 },
          house: { type: 'string', description: 'House id, for a listing inquiry' },
          service: { type: 'string' },
          deliveryPostalCode: { type: 'string' },
          estimateSnapshot: {
            description: 'The calculator result the visitor saw, stored verbatim',
          },
          pageUrl: { type: 'string' },
          utm: { type: 'object', additionalProperties: { type: 'string' } },
        },
      }),
      responses: {
        201: ok('Received', { type: 'object', properties: { id: { type: 'string' } } }),
        400: response('BadRequest'),
        429: response('TooManyRequests'),
      },
    },
    get: {
      tags: ['Leads'],
      summary: 'List leads',
      security: AUTH,
      parameters: [
        ...LIST_PARAMS,
        {
          name: 'status',
          in: 'query',
          schema: { type: 'string', enum: ['new', 'contacted', 'qualified', 'won', 'lost'] },
        },
        {
          name: 'type',
          in: 'query',
          schema: {
            type: 'string',
            enum: ['general', 'quote', 'house_inquiry', 'consulting', 'careers'],
          },
        },
      ],
      responses: {
        200: ok('A page of leads', ref('Lead'), { list: true }),
        401: response('Unauthorized'),
      },
    },
  },

  '/leads/{id}': {
    get: {
      tags: ['Leads'],
      summary: 'Get one lead',
      security: AUTH,
      parameters: [param('id')],
      responses: { 200: ok('The lead', ref('Lead')), 404: response('NotFound') },
    },
    patch: {
      tags: ['Leads'],
      summary: 'Change status or assignee',
      security: AUTH,
      parameters: [param('id')],
      requestBody: jsonBody({
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['new', 'contacted', 'qualified', 'won', 'lost'] },
          assignedTo: { type: 'string', nullable: true, description: 'User id' },
        },
      }),
      responses: {
        200: ok('Updated', ref('Lead')),
        400: response('BadRequest'),
        404: response('NotFound'),
      },
    },
    delete: {
      tags: ['Leads'],
      summary: 'Delete a lead',
      security: AUTH,
      parameters: [param('id')],
      responses: {
        200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },

  '/leads/{id}/notes': {
    post: {
      tags: ['Leads'],
      summary: 'Add an internal note',
      security: AUTH,
      parameters: [param('id')],
      requestBody: jsonBody({
        type: 'object',
        required: ['text'],
        properties: { text: { type: 'string' } },
      }),
      responses: {
        200: ok('Note added', ref('Lead')),
        400: response('BadRequest'),
        404: response('NotFound'),
      },
    },
  },
};

const subscriberPaths = {
  '/subscribers': {
    post: {
      tags: ['Subscribers'],
      summary: 'Newsletter signup',
      description:
        'Public and idempotent — an existing email is reactivated and its regions updated ' +
        'instead of erroring. Returns 201 for a new subscriber, 200 for an update. ' +
        'Rate limited to 20 per hour per IP.',
      requestBody: jsonBody({
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          regions: {
            type: 'array',
            items: { type: 'string' },
            description: 'Drives the "notify me when a home is listed near me" mail',
          },
          interests: {
            type: 'array',
            items: { type: 'string', enum: ['industrial', 'home_sales', 'events', 'blog'] },
          },
          language: { type: 'string', enum: ['en', 'fr'], default: 'en' },
          source: { type: 'string' },
        },
      }),
      responses: {
        200: ok('Subscription updated', { type: 'object', properties: { id: { type: 'string' } } }),
        201: ok('Subscribed', { type: 'object', properties: { id: { type: 'string' } } }),
        400: response('BadRequest'),
        429: response('TooManyRequests'),
      },
    },
    get: {
      tags: ['Subscribers'],
      summary: 'List subscribers',
      security: AUTH,
      parameters: [
        ...LIST_PARAMS,
        { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
        { name: 'regions', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: ok('A page of subscribers', ref('Subscriber'), { list: true }),
        401: response('Unauthorized'),
      },
    },
  },

  '/subscribers/export': {
    get: {
      tags: ['Subscribers'],
      summary: 'Export active subscribers as CSV',
      security: AUTH,
      description: 'For loading into the email platform.',
      parameters: [
        { name: 'region', in: 'query', schema: { type: 'string' } },
        {
          name: 'interest',
          in: 'query',
          schema: { type: 'string', enum: ['industrial', 'home_sales', 'events', 'blog'] },
        },
      ],
      responses: {
        200: {
          description: 'CSV file',
          content: { 'text/csv': { schema: { type: 'string' } } },
        },
        401: response('Unauthorized'),
      },
    },
  },

  '/subscribers/unsubscribe/{token}': {
    get: {
      tags: ['Subscribers'],
      summary: 'One-click unsubscribe',
      description: 'Public. The token is generated per subscriber and goes in the email footer.',
      parameters: [
        { name: 'token', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: ok('Unsubscribed', { type: 'object', nullable: true }),
        404: response('NotFound'),
      },
    },
  },

  '/subscribers/{id}': {
    delete: {
      tags: ['Subscribers'],
      summary: 'Delete a subscriber',
      security: AUTH,
      parameters: [param('id')],
      responses: {
        200: ok('Deleted', { type: 'object', properties: { id: { type: 'string' } } }),
        403: response('Forbidden'),
        404: response('NotFound'),
      },
    },
  },
};

const settingPaths = {
  '/settings': {
    get: {
      tags: ['Settings'],
      summary: 'Global site settings',
      description:
        'Public — logo, navigation, footer, phone numbers, default SEO, analytics ids. ' +
        'The document is created on first call.',
      responses: { 200: ok('Settings', ref('Setting')) },
    },
    patch: {
      tags: ['Settings'],
      summary: 'Update global settings',
      security: AUTH,
      description: 'Requires role admin or super_admin.',
      requestBody: jsonBody(ref('SettingInput')),
      responses: {
        200: ok('Updated', ref('Setting')),
        401: response('Unauthorized'),
        403: response('Forbidden'),
      },
    },
  },
};

const dashboardPaths = {
  '/dashboard/stats': {
    get: {
      tags: ['Dashboard'],
      summary: 'Admin panel landing stats',
      security: AUTH,
      description: 'Counts, leads by type over the last 30 days, and the 8 newest leads.',
      responses: {
        200: ok('Stats', ref('DashboardStats')),
        401: response('Unauthorized'),
      },
    },
  },
};

/** Resources whose entire API is the shared CRUD router. */
const CRUD_RESOURCES = [
  { base: 'services', model: 'Service', tag: 'Services' },
  { base: 'equipment', model: 'Equipment', tag: 'Equipment' },
  { base: 'posts', model: 'Post', tag: 'Blog' },
  { base: 'categories', model: 'Category', tag: 'Blog' },
  { base: 'events', model: 'Event', tag: 'Events' },
  { base: 'clients', model: 'Client', tag: 'Clients & partners' },
  { base: 'testimonials', model: 'Testimonial', tag: 'Clients & partners' },
  { base: 'team', model: 'TeamMember', tag: 'Company' },
  { base: 'locations', model: 'Location', tag: 'Company' },
  { base: 'pages', model: 'Page', tag: 'Company' },
  { base: 'banner-tags', model: 'BannerTag', tag: 'Home sales' },
  { base: 'training-materials', model: 'TrainingMaterial', tag: 'Admin' },
  { base: 'museum-projects', model: 'MuseumProject', tag: 'Move Museum' },
];

export const paths = {
  ...systemPaths,
  ...authPaths,
  ...userPaths,
  ...mediaPaths,
  ...dashboardPaths,
  ...settingPaths,

  ...crudPaths('houses', 'House', {
    tag: 'Houses',
    listNote: 'Filter with region, houseStatus, audience, buildingType and price ranges.',
    extraListParams: [
      { name: 'region', in: 'query', schema: { type: 'string' } },
      {
        name: 'houseStatus',
        in: 'query',
        schema: { type: 'string', enum: ['available', 'reserved', 'sold', 'moved'] },
      },
      {
        name: 'audience',
        in: 'query',
        schema: { type: 'string', enum: ['buyer', 'developer', 'both'] },
      },
      {
        name: 'price[gte]',
        in: 'query',
        schema: { type: 'number' },
        description: 'Range operators: gte, gt, lte, lt, in, ne',
      },
    ],
  }),
  ...housePaths,
  ...calculatorPaths,

  ...crudPaths('projects', 'Project', {
    tag: 'Projects',
    listNote: 'Filter with sector, year, division and isFlagship.',
    extraListParams: [
      { name: 'sector', in: 'query', schema: { type: 'string' } },
      { name: 'year', in: 'query', schema: { type: 'integer' } },
      { name: 'isFlagship', in: 'query', schema: { type: 'boolean' } },
    ],
  }),
  ...projectPaths,

  ...CRUD_RESOURCES.reduce(
    (acc, { base, model, tag }) => ({ ...acc, ...crudPaths(base, model, { tag }) }),
    {}
  ),

  ...leadPaths,
  ...subscriberPaths,
};
