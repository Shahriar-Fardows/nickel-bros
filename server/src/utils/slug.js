import slugify from 'slugify';

export const makeSlug = (text) => slugify(String(text || ''), { lower: true, strict: true });

/**
 * Attaches a pre-validate hook that fills `slug` from `sourcePath`
 * and keeps it unique by appending -2, -3, ... on collision.
 */
export const withSlug = (schema, sourcePath = 'title.en') => {
  schema.pre('validate', async function generateSlug(next) {
    if (this.slug && !this.isModified(sourcePath)) return next();

    const source = sourcePath.split('.').reduce((acc, key) => acc?.[key], this);
    if (!source) return next();

    const base = makeSlug(source);
    let slug = base;
    let counter = 2;

    /* eslint-disable no-await-in-loop */
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${base}-${counter}`;
      counter += 1;
    }

    this.slug = slug;
    next();
  });
};
