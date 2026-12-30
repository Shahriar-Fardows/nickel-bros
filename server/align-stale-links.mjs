/*
 * Two addresses on the site point at nothing, and both have a right
 * answer already in use somewhere else.
 *
 *   /residential  ->  /residential/home-listing
 *       The header's switch has always gone there. The gateway
 *       buttons on the home page went to a bare /residential, which
 *       no page answers to — the residential front page is not built.
 *
 *   /about        ->  /about-us
 *       The header says /about-us. Neither answers today, but when
 *       the page arrives it should arrive once, not at two addresses.
 *
 * It touches only these exact values, wherever they sit in a page's
 * sections, so running it twice changes nothing.
 *
 *   node align-stale-links.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

/*
 * Addresses nothing answers to, and the ones that do.
 *
 * /residential used to be in here, pointed at the list of homes,
 * because the residential front page existed only as a template and
 * the address went nowhere. It is a page now, so sending anybody past
 * it would be the mistake rather than the fix.
 */
const INSTEAD = {
  '/about': '/about-us',
};

/** Walks anything, swapping an href it recognises. Counts as it goes. */
const walk = (value, hit) => {
  if (Array.isArray(value)) return value.map((row) => walk(row, hit));
  if (!value || typeof value !== 'object') return value;

  const next = {};
  for (const [key, inner] of Object.entries(value)) {
    if (key === 'href' && typeof inner === 'string' && INSTEAD[inner]) {
      next[key] = INSTEAD[inner];
      hit.push(`${inner} -> ${INSTEAD[inner]}`);
    } else {
      next[key] = walk(inner, hit);
    }
  }
  return next;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const pages = await Page.find({});
  const report = [];

  for (const page of pages) {
    const hit = [];
    const sections = page.sections.map((section) => {
      const data = walk(section.data ?? {}, hit);
      return { section, data };
    });

    if (!hit.length) continue;

    report.push(`${page.path}: ${hit.length}`);
    hit.forEach((x) => report.push(`    ${x}`));

    if (!dry) {
      sections.forEach(({ section, data }) => {
        section.data = data;
      });
      page.markModified('sections');
      await page.save();
    }
  }

  console.log(report.length ? (dry ? 'would change:' : 'changed:') : 'nothing stale');
  report.forEach((x) => console.log(' ', x));

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
