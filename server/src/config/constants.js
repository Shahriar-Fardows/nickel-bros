export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  EDITOR: 'editor',
};

export const ROLE_LIST = Object.values(ROLES);

export const DIVISIONS = ['industrial', 'residential', 'both'];

export const STATUS = ['draft', 'published', 'archived'];

/** Which part of nickelbros.com a page belongs to — the Website Pages tabs. */
export const PAGE_SURFACES = ['main', 'industrial', 'residential'];

/**
 * How a page gets its content, which decides what the editor offers:
 *   content        hand-built from section blocks
 *   collection     lists items from Portfolio / Listing / Blog
 *   item_template  the layout one of those items renders in
 *   form           content blocks plus form fields and a submission target
 *   global         a header or footer shared across pages
 */
/**
 * Which section layouts the editor offers on a page. A service page and a
 * landing page should not be built from the same shelf.
 */
export const PAGE_TEMPLATES = [
  'standard',
  'service',
  'resource',
  'collection',
  'landing',
  'legal',
  'form',
];

export const PAGE_TYPES = ['content', 'collection', 'item_template', 'form', 'global'];

export const HOUSE_STATUS = ['available', 'reserved', 'sold', 'moved'];

export const LEAD_TYPES = [
  'general',
  'quote',
  'house_inquiry',
  'consulting',
  'careers',
];

export const LEAD_STATUS = ['new', 'contacted', 'qualified', 'won', 'lost'];

export const MEDIA_TYPES = ['image', 'video', 'document'];
