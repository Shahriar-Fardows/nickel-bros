/*
 * The third price band is called "Highest" in the drawing.
 *
 * The page was saved with "Highcost", which is neither the design's
 * word nor two words — it read as a typo in the one place on the map
 * that explains what the colours mean.
 *
 *   node fix-legend-label.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const page = await Page.findOne({ path: '/residential/home-listing' });
  if (!page) throw new Error('the homes page is not there');

  let changed = 0;
  for (const section of page.sections ?? []) {
    for (const band of section.data?.bands ?? []) {
      if (band.label === 'Highcost' || band.label === 'High cost') {
        console.log(`${dry ? 'would rename' : 'renamed '} "${band.label}" -> "Highest"`);
        band.label = 'Highest';
        changed += 1;
      }
    }
  }

  if (!changed) console.log('nothing to rename');
  if (changed && !dry) {
    page.markModified('sections');
    await page.save();
  }

  const after = await Page.findOne({ path: '/residential/home-listing' }).lean();
  for (const section of after.sections ?? []) {
    if (section.data?.bands) {
      console.log('\nbands now:');
      for (const band of section.data.bands) console.log(`  ${band.label} — ${band.range}`);
    }
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
