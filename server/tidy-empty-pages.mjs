/*
 * The pages nobody built.
 *
 * Every page but three holds nothing at all — a row of empty richtext
 * blocks left behind by an earlier import. The list counted those
 * blocks and reported, say, nine sections, so a page that had never
 * been written looked like one of the finished ones.
 *
 * Two different answers, because the pages are in two different
 * positions:
 *
 *   - nothing links to them, so they go
 *   - the navigation links to them, so they stay and are emptied: no
 *     broken link, and a section count of nothing, which is the truth
 *
 * The drafts are left alone except /home-legacy, which holds no words
 * either. /industrial/project-cargo keeps its template text — somebody
 * started that one.
 *
 *   node tidy-empty-pages.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

/** Nothing on the site points at these. */
const REMOVE = [
  '/residential/impact',
  '/industrial/impact',
  '/home-legacy',
  '/_global/footer',
  '/_global/residential-header',
  '/_global/industrial-header',
];

/** The navigation points at these, so they stay — empty and honest. */
const EMPTY = ['/about-us', '/contact-us', '/residential', '/industrial'];

/** Any word at all, once the markup is off. */
const hasWords = (page) => {
  const found = [];
  const walk = (value) => {
    if (!value) return;
    if (typeof value === 'string') {
      const text = value.replace(/<[^>]*>/g, '').trim();
      if (text) found.push(text);
    } else if (typeof value === 'object') Object.values(value).forEach(walk);
  };
  (page.sections ?? []).forEach((section) => walk(section.data));
  return found.length > 0;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  for (const path of REMOVE) {
    const page = await Page.findOne({ path });
    if (!page) {
      console.log(`absent   ${path}`);
      continue;
    }
    if (hasWords(page)) {
      console.log(`KEPT     ${path} — it holds writing after all`);
      continue;
    }
    console.log(`${dry ? 'would remove' : 'removed '} ${path}`);
    if (!dry) await Page.deleteOne({ _id: page._id });
  }

  for (const path of EMPTY) {
    const page = await Page.findOne({ path });
    if (!page) {
      console.log(`absent   ${path}`);
      continue;
    }
    if (hasWords(page)) {
      console.log(`KEPT     ${path} — it holds writing after all`);
      continue;
    }
    const had = (page.sections ?? []).length;
    if (had === 0) {
      console.log(`already  ${path} is empty`);
      continue;
    }
    console.log(`${dry ? 'would empty ' : 'emptied '} ${path} (${had} dead blocks)`);
    if (!dry) {
      page.sections = [];
      await page.save();
    }
  }

  const left = await Page.find({}).select('path sections status').lean();
  console.log('\npages now:');
  for (const page of left) {
    console.log(
      `  ${String((page.sections ?? []).length).padStart(2)} sections  ${page.status.padEnd(9)} ${page.path}`
    );
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
