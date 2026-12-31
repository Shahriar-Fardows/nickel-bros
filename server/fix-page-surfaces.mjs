/*
 * The pages that say they belong to one part of the site while sitting
 * in another.
 *
 * The model now reads the side off the address on every save, so this
 * only has to go round the pages already stored and save them once.
 * Nothing else about them changes.
 *
 *   node fix-page-surfaces.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

const sideOf = (path) =>
  path.startsWith('/industrial')
    ? 'industrial'
    : path.startsWith('/residential')
      ? 'residential'
      : 'main';

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const pages = await Page.find({}).select('path surface');
  let moved = 0;

  for (const page of pages) {
    const want = sideOf(page.path);
    if (page.surface === want) continue;

    console.log(
      `${dry ? 'would move' : 'moved'}  ${page.path}  ${page.surface} -> ${want}`
    );
    moved += 1;
    if (!dry) await page.save();
  }

  console.log(`${dry ? 'would move' : 'moved'} ${moved} pages`);

  const after = await Page.find({}).select('path surface').lean();
  for (const side of ['main', 'industrial', 'residential']) {
    const mine = after.filter((p) => p.surface === side);
    console.log(`${side}: ${mine.length}  ${mine.map((p) => p.path).join(' ')}`);
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
