import mongoose from 'mongoose';
import { localized, localizedRich } from '../utils/localized.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';
import { PAGE_SURFACES, PAGE_TEMPLATES, PAGE_TYPES } from '../config/constants.js';

/**
 * Editable static page (About, Developers, Winners, Privacy...).
 * `sections` is a free-form block list so the front end can render
 * section types without a schema migration for every new layout.
 */
const pageSchema = new mongoose.Schema(
  {
    title: localized({ required: true }),
    slug: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },

    /**
     * The live URL path, shown under the page name on the Website Pages
     * screen. Kept apart from `slug` because a path can be nested
     * (`/industrial/impact`) while a slug stays one segment.
     */
    path: { type: String, required: true, unique: true, index: true, trim: true },

    /**
     * The last segment of the URL, editable on its own. `path` is built from
     * the parent's path plus this, so renaming a parent moves its children.
     */
    handle: { type: String, trim: true, lowercase: true, default: '' },

    /** Breadcrumb parent. A page with none sits at the site root. */
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Page', default: null, index: true },

    /** Decides which section layouts the editor offers. */
    template: { type: String, enum: PAGE_TEMPLATES, default: 'standard' },

    /**
     * Paths this page used to live at. Written automatically whenever `path`
     * changes, so an edited URL never leaves a dead link behind.
     */
    redirects: [
      {
        _id: false,
        from: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    /** Image and text used when the page's link is shared. */
    social: {
      image: { type: fileSchema },
      /** Reuse the search listing text instead of the two fields below. */
      useSeoText: { type: Boolean, default: true },
      title: { type: String, trim: true, default: '' },
      description: { type: String, trim: true, default: '' },
    },

    /** Where the page is listed, and who can reach it. */
    visibility: {
      showInHeader: { type: Boolean, default: true },
      /** Menu wording, which may be shorter than the page title. */
      menuLabel: { type: String, trim: true, default: '' },
      showInFooter: { type: Boolean, default: true },
      /** Hidden from menus and search, but still opens by direct link. */
      unlisted: { type: Boolean, default: false },
    },

    /** Publish the current draft by hand, or at a chosen moment. */
    schedule: {
      mode: { type: String, enum: ['manual', 'schedule'], default: 'manual' },
      at: { type: Date },
      timezone: { type: String, trim: true, default: 'America/Vancouver' },
    },

    pageType: { type: String, enum: PAGE_TYPES, default: 'content', index: true },
    surface: { type: String, enum: PAGE_SURFACES, default: 'main', index: true },

    /** Heading the screen groups rows under, e.g. "Main site" or "Impact". */
    group: { type: String, trim: true, default: '' },

    /** Row thumbnail. Falls back to `heroImage` when unset. */
    thumbnail: { type: fileSchema },

    /** `global` pages only: "Used on Main and Industrial pages". */
    usageNote: localized(),

    /** `form` pages only: where submissions land. */
    formTarget: { type: String, trim: true, default: '' },

    subtitle: localized(),
    content: localizedRich(),
    heroImage: { type: fileSchema },
    sections: [
      {
        _id: false,
        /** Stable id so a reorder can be tracked across moves. */
        key: { type: String, required: true },
        /** Section type from the editor's library: hero, feature_grid, ... */
        type: { type: String, default: 'richtext' },
        order: { type: Number, default: 0 },
        /** Hidden sections stay on the page but render nowhere. */
        hidden: { type: Boolean, default: false },

        /**
         * What this slot is called on this page, e.g. "Trusted By" for a
         * logo strip. Templates name their slots so the editor's tree reads
         * like the page rather than like a parts list; empty means fall
         * back to the section library's own label.
         */
        name: { type: String, trim: true, default: '' },

        /**
         * Still holding the placeholder content a template arrived with.
         * Cleared the first time the section is edited, which is how the
         * editor can warn that sample copy would go live.
         */
        sample: { type: Boolean, default: false },

        /**
         * Every field the section's schema declares, keyed by field name.
         * Deliberately Mixed: the editor's section library is the contract,
         * so a new section type must not need a migration here.
         */
        data: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
      },
    ],
    ...baseContentFields,
  },
  baseSchemaOptions
);

/**
 * Record the old URL whenever the path moves.
 *
 * Done here rather than in the controller so it holds however the page was
 * saved — the editor, a script, or a future bulk move.
 */
pageSchema.pre('save', function recordRedirect(next) {
  if (!this.isNew && this.isModified('path')) {
    const previous = this.$locals.previousPath;
    if (previous && previous !== this.path) {
      this.redirects = [
        ...(this.redirects ?? []).filter((r) => r.from !== previous),
        { from: previous, createdAt: new Date() },
      ];
    }
  }
  next();
});

/**
 * Which half of the business a page belongs to, read from its address.
 *
 * It used to be a field somebody set by hand, and a page could end up
 * saying 'main' while sitting at /residential — which it did, for four
 * of them. The dashboard then filed them under the wrong tab and the
 * public site drew the wrong header above them.
 *
 * The address is the one thing that cannot be wrong about this, so the
 * address decides, however the page was saved: the editor, a script, or
 * a bulk move. A page outside both roots is 'main'.
 */
pageSchema.pre('save', function surfaceFromPath(next) {
  if (this.path) {
    if (this.path.startsWith('/industrial')) this.surface = 'industrial';
    else if (this.path.startsWith('/residential')) this.surface = 'residential';
    else this.surface = 'main';
  }
  next();
});

pageSchema.post('init', function rememberPath() {
  this.$locals.previousPath = this.path;
});

export default mongoose.model('Page', pageSchema);
