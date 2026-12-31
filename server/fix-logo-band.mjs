/*
 * The industrial band was seeded with logoHeight 40, which is under
 * the 48 every logo is squared off to, so the band came out 46 tall
 * where the drawing gives it 126. Taking the setting off lets the
 * band use its own height.
 *
 *   node fix-logo-band.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const page = await Page.findOne({ path: '/industrial' });
  if (!page) throw new Error('No page at /industrial');

  const band = page.sections.find((s) => s.type === 'logo_strip');
  if (!band) throw new Error('No logo band on it');

  const was = band.data?.logoHeight;
  if (was === undefined) {
    console.log('already unset');
  } else if (dry) {
    console.log(`would clear logoHeight (${was})`);
  } else {
    const next = { ...band.data };
    delete next.logoHeight;
    band.data = next;
    page.markModified('sections');
    await page.save();
    console.log(`cleared logoHeight (was ${was})`);
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
