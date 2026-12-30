/*
 * The Industrial front page, as a page in the database.
 *
 * It is the "Industrial home" starting point the editor offers, written
 * once from a script because the editor needs an account and a script
 * does not. Everything in it — the copy, the photographs, the order of
 * the bands — comes from that template, so opening the page in the
 * editor afterwards shows exactly what the drawing specifies, and the
 * headings can be changed there like any other page's.
 *
 * The sections are not written out here. They are read from a file the
 * site itself produced from the template, so the two cannot drift:
 *
 *   node add-industrial-home.mjs <sections.json> [--dry]
 *
 * It matches on path, so running it twice updates rather than
 * duplicates.
 */

import 'dotenv/config';
import dns from 'node:dns';
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const file = args.find((arg) => !arg.startsWith('--'));

if (!file) {
  console.error('Give the sections file as the first argument.');
  process.exit(1);
}

const PATH = '/industrial';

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

  const existing = await Page.findOne({ path: PATH });

  if (dry) {
    console.log(existing ? `would update ${PATH}` : `would create ${PATH}`);
    SECTIONS.forEach((s) => console.log(' ', s.order, s.type, '|', s.name));
    await mongoose.disconnect();
    return;
  }

  const page = existing ?? new Page({ path: PATH });

  page.title = { en: 'Industrial', fr: '' };
  page.slug = 'industrial';
  page.handle = 'industrial';
  page.path = PATH;
  page.pageType = 'content';
  page.template = 'landing';
  page.group = 'Industrial site';
  page.sections = SECTIONS;
  page.status = 'published';
  page.publishedAt = page.publishedAt ?? new Date();
  /* The switch in the header is how somebody reaches it, so it does not
     also need a line of its own in the menus. */
  page.visibility = { showInHeader: false, showInFooter: false };

  await page.save();

  console.log(existing ? 'updated' : 'created', PATH);
  console.log('surface:', page.surface, '| sections:', page.sections.length);

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
