/**
 * Turns a Mongoose schema into an OpenAPI schema object.
 *
 * The point is drift: hand-written response schemas go stale the moment a
 * model changes. Deriving them means the documented shape is always the
 * shape the API actually returns.
 */

const SKIPPED = new Set(['__v', 'id']);

const primitive = (instance) => {
  switch (instance) {
    case 'String':
      return { type: 'string' };
    case 'Number':
      return { type: 'number' };
    case 'Boolean':
      return { type: 'boolean' };
    case 'Date':
      return { type: 'string', format: 'date-time' };
    case 'ObjectId':
      return { type: 'string', description: 'MongoDB ObjectId' };
    case 'Mixed':
      return { description: 'Free-form JSON' };
    default:
      return { type: 'string' };
  }
};

const describePath = (path) => {
  if (path.instance === 'Array') {
    // DocumentArray carries a sub-schema; a plain array only has a caster.
    const items = path.schema
      ? fromSchema(path.schema)
      : primitive(path.caster?.instance || 'String');
    if (!path.schema && path.caster?.options?.enum) items.enum = path.caster.options.enum;
    return { type: 'array', items };
  }

  if (path.schema) return fromSchema(path.schema);

  const result = primitive(path.instance);
  const { enum: values, default: fallback, ref } = path.options || {};

  if (values) result.enum = Array.isArray(values) ? values : values.values;
  if (ref) result.description = `ObjectId reference to ${ref}`;
  if (fallback !== undefined && typeof fallback !== 'function' && typeof fallback !== 'object') {
    result.default = fallback;
  }
  return result;
};

/** Nested plain objects arrive as dotted paths ("title.en") — rebuild the tree. */
const assign = (root, dottedName, value, isRequired) => {
  const segments = dottedName.split('.');
  const leaf = segments.pop();
  let container = root;

  for (const segment of segments) {
    if (!container.properties[segment]) {
      container.properties[segment] = { type: 'object', properties: {} };
    }
    container = container.properties[segment];
  }

  container.properties[leaf] = value;

  if (isRequired) {
    container.required = [...new Set([...(container.required || []), leaf])];
  }
};

export const fromSchema = (schema) => {
  const root = { type: 'object', properties: {} };

  Object.entries(schema.paths).forEach(([name, path]) => {
    if (SKIPPED.has(name)) return;
    // `select: false` fields (password) never appear in a response.
    if (path.options?.select === false) return;

    assign(root, name, describePath(path), Boolean(path.isRequired));
  });

  return root;
};

/** Response schema for a model — includes _id/timestamps that Mongoose adds. */
export const responseSchema = (Model) => {
  const schema = fromSchema(Model.schema);
  schema.properties = {
    _id: { type: 'string', description: 'MongoDB ObjectId' },
    ...schema.properties,
  };
  delete schema.required;
  return schema;
};

/**
 * Request-body schema: the same shape minus fields the client never sets.
 * `required` is kept so the docs show which fields a create call needs.
 */
export const requestSchema = (Model, { omit = [] } = {}) => {
  const serverOwned = ['createdBy', 'updatedBy', 'viewCount', 'slug', ...omit];
  const schema = fromSchema(Model.schema);

  serverOwned.forEach((field) => delete schema.properties[field]);
  if (schema.required) {
    schema.required = schema.required.filter((field) => !serverOwned.includes(field));
    if (!schema.required.length) delete schema.required;
  }
  return schema;
};
