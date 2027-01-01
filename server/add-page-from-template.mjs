/*
 * A page the site already carries the content for, written into the
 * database.
 *
 * Three front pages arrived as template files rather than as pages:
 * the industrial one, the residential one and About us. A template is
 * the shape a page starts from, so until somebody opens the editor and
 * makes a page out of it, the address answers with nothing. That is why
 * /residential and /about-us were empty while their copy, and every
 * photograph they call for, sat in the repository.
 *
 * The sections are not written out here. They are read from a file the
 * site itself produced by running its own templateSections(), so what
 * lands in the database is what the editor's New page dialog would have
 * made, and the two cannot drift:
 *
 *   node add-page-from-template.mjs <name> <sections.json> [--dry]
 *
 * It matches on path, so running it twice updates rather than
 * duplicates, and it never touches a section a person has since edited
 * beyond replacing the set wholesale — run it once, then use the editor.
 */

import 'dotenv/config';
import dns from 'node:dns';
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

/* Everything about the record except its sections. The addresses are
   the ones the header already points at, not new ones. */
const PAGES = {
  residential: {
    path: '/residential',
    title: 'Residential',
    slug: 'residential',
    handle: 'residential',
    template: 'landing',
    group: 'Residential site',
    /* Reached by the switch in the header, so it does not also need a
       line of its own in the menus — the same as /industrial. */
    visibility: { showInHeader: false, showInFooter: false },
  },
  about: {
    path: '/about-us',
    title: 'About Us',
    slug: 'about-us',
    handle: 'about-us',
    template: 'landing',
    group: 'Main pages',
    visibility: { showInHeader: true, showInFooter: true },
  },
  /*
   * The twelve residential pages.
   *
   * Each is already linked from the header or the footer, so none of
   * them needs a line adding to the menus — the menus have been
   * pointing at these addresses all along and getting the 404 page.
   * The two at the end are the exception and are marked.
   */
  'why-upcycled': {
    path: '/residential/why-upcycled-homes', title: 'Why Upcycled Homes',
    slug: 'why-upcycled-homes', handle: 'why-upcycled-homes',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'residential-faq': {
    path: '/residential/faq', title: 'Residential FAQ',
    slug: 'faq', handle: 'residential-faq',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'house-moving': {
    path: '/residential/house-moving', title: 'House Moving',
    slug: 'house-moving', handle: 'house-moving',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'house-lifting': {
    path: '/residential/house-lifting-raising', title: 'House Lifting and Raising',
    slug: 'house-lifting-raising', handle: 'house-lifting-raising',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'heritage-building': {
    path: '/residential/heritage-building-relocation', title: 'Heritage Building Relocation',
    slug: 'heritage-building-relocation', handle: 'heritage-building-relocation',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'consulting-engineering': {
    path: '/residential/consulting-and-engineering', title: 'Consulting and Engineering',
    slug: 'consulting-and-engineering', handle: 'consulting-and-engineering',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'moving-legacies': {
    path: '/residential/moving-legacies', title: 'Moving Legacies',
    slug: 'moving-legacies', handle: 'moving-legacies',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'developer-resources': {
    path: '/residential/developer-resources', title: 'Developer Resources',
    slug: 'developer-resources', handle: 'developer-resources',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'expert-advice': {
    path: '/residential/get-expert-advice', title: 'Get Expert Advice',
    slug: 'get-expert-advice', handle: 'get-expert-advice',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  'winners': {
    path: '/residential/winners', title: 'Winners',
    slug: 'winners', handle: 'winners',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  /* Reached from the home it is an offer on, not from a menu. Its own
     breadcrumb reads Home, Home for sale, Purchase offer form. */
  'purchase-offer': {
    path: '/residential/purchase-offer', title: 'Purchase Offer Form',
    slug: 'purchase-offer', handle: 'purchase-offer',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  /* One move told start to finish, filled with the Madison Park
     Mansion. The template's own note says another project is this page
     saved under a new name, so it lives under a project of its own
     rather than at a bare /residential/project. */
  'project-madison-park': {
    path: '/residential/projects/madison-park-mansion', title: 'Madison Park Mansion',
    slug: 'madison-park-mansion', handle: 'madison-park-mansion',
    template: 'landing', group: 'Residential site',
    visibility: { showInHeader: false, showInFooter: false },
  },
  /*
   * The industrial featured projects.
   *
   * The only address in this list that was already being linked to
   * from a built page: the industrial front page sends both "View Our
   * Portfolio" and "View All Featured Projects" here, and until now
   * both landed on the 404.
   */
  'featured-projects': {
    path: '/industrial/featured-projects', title: 'Featured Projects',
    slug: 'featured-projects', handle: 'industrial-featured-projects',
    template: 'landing', group: 'Industrial site',
    visibility: { showInHeader: false, showInFooter: false },
  },

  /*
   * The industrial portfolio: every project, not just the featured
   * ones. The featured projects page already sends "See the full
   * portfolio" here, and until now that button landed on the 404.
   */
  /*
   * The one page design every project in the portfolio is shown
   * through. It has no address of its own — the route is
   * /industrial/portfolio/<the projects slug> and the slug belongs to
   * the record — so the path here is written as the pattern it is.
   * Nothing serves it, and the colon keeps it from reading as a place
   * a visitor could go.
   */
  "project-template": {
    path: "/industrial/portfolio/:slug", title: "Project page",
    slug: "project-page", handle: "industrial-project-template",
    pageType: "item_template", template: "landing", group: "Industrial site",
    visibility: { showInHeader: false, showInFooter: false },
  },
  portfolio: {
    path: '/industrial/portfolio', title: 'Portfolio',
    slug: 'portfolio', handle: 'industrial-portfolio',
    template: 'landing', group: 'Industrial site',
    visibility: { showInHeader: false, showInFooter: false },
  },

  /*
   * The capability statement page. It already stood at this address
   * with three rough bands in it, because the Industrial front page
   * has sent "View Equipment and Capabilities" here from the start;
   * the drawing is that page finished. No visibility here, so what the
   * record already says about the header and the footer stands.
   */
  capabilities: {
    path: '/industrial/capabilities', title: 'Capabilities',
    slug: 'capabilities', handle: 'industrial-capabilities',
    template: 'standard', group: 'Industrial site',
  },
  safety: {
    path: '/industrial/health-and-safety', title: 'Health & Safety',
    slug: 'health-and-safety', handle: 'industrial-health-and-safety',
    template: 'standard', group: 'Industrial site',
  },
  faq: {
    path: '/industrial/faq', title: 'Frequently Asked Questions',
    slug: 'industrial-faq', handle: 'industrial-faq',
    template: 'standard', group: 'Industrial site',
  },
  heavytransport: {
    path: '/industrial/heavy-transport', title: 'Heavy Transport',
    slug: 'heavy-transport', handle: 'industrial-heavy-transport',
    template: 'standard', group: 'Industrial site',
  },
  heavylift: {
    path: '/industrial/heavy-lift-and-installation', title: 'Heavy Lift & Installation',
    slug: 'heavy-lift-and-installation', handle: 'industrial-heavy-lift-and-installation',
    template: 'standard', group: 'Industrial site',
  },
  partnerships: {
    path: '/industrial/partnerships', title: 'Partnerships',
    slug: 'partnerships', handle: 'industrial-partnerships',
    template: 'standard', group: 'Industrial site',
  },
  logistics: {
    path: '/industrial/logistic-management', title: 'Logistic Management',
    slug: 'logistic-management', handle: 'industrial-logistic-management',
    template: 'standard', group: 'Industrial site',
  },
  marine: {
    path: '/industrial/marine-transport', title: 'Marine Transport',
    slug: 'marine-transport', handle: 'industrial-marine-transport',
    template: 'standard', group: 'Industrial site',
  },
  discuss: {
    path: '/industrial/discuss-your-project', title: 'Discuss Your Project',
    slug: 'discuss-your-project', handle: 'industrial-discuss-your-project',
    template: 'standard', group: 'Industrial site',
  },
};

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const [name, file] = args.filter((a) => !a.startsWith('--'));
const spec = PAGES[name];

if (!spec || !file) {
  console.error(`Usage: node add-page-from-template.mjs <${Object.keys(PAGES).join('|')}> <sections.json> [--dry]`);
  process.exit(1);
}

/* The editor numbers a page's sections s0, s1, s2 and keeps the order
   on the record rather than in the array, which is what lets a section
   be moved without rewriting the rest. */
const SECTIONS = JSON.parse(readFileSync(file, 'utf8')).map(
  (section, index) => ({
    key: section.key ?? `s${index}`,
    type: section.type,
    name: section.name,
    order: index,
    hidden: false,
    data: section.data,
  })
);

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const existing = await Page.findOne({ path: spec.path });

  if (dry) {
    console.log(existing ? `would update ${spec.path}` : `would create ${spec.path}`);
    SECTIONS.forEach((s) => console.log(' ', String(s.order).padStart(2), s.type.padEnd(20), '|', s.name));
    await mongoose.disconnect();
    return;
  }

  const page = existing ?? new Page({ path: spec.path });

  page.title = { en: spec.title, fr: '' };
  page.slug = spec.slug;
  page.handle = spec.handle;
  page.path = spec.path;
  /* "content" for an ordinary page; an item template says so, because
     that is what tells the editor it is drawn against a record. */
  page.pageType = spec.pageType ?? 'content';
  page.template = spec.template;
  page.group = spec.group;
  page.sections = SECTIONS;
  page.status = 'published';
  page.publishedAt = page.publishedAt ?? new Date();
  page.visibility = { ...page.visibility?.toObject?.(), ...spec.visibility };

  await page.save();

  console.log(existing ? 'updated' : 'created', spec.path);
  console.log('surface:', page.surface, '| sections:', page.sections.length);

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
