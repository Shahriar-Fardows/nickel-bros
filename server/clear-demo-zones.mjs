/*
 * The demo map points, taken out.
 *
 * Map Points edits delivery zones: each zone is a region with a pin,
 * and the public map draws a pin for a region once a home carries that
 * region's name. Eight of the nine zones are seed data, named "Demo ·
 * ..." and pinned across the prairies.
 *
 * None of them matches a region any real home carries, so no pin on
 * the site comes from them — they only filled the admin's map with
 * places the business was not asked about.
 *
 *   node clear-demo-zones.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import DeliveryZone from './src/models/DeliveryZone.js';
import House from './src/models/House.js';

const dry = process.argv.includes('--dry');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  /* Named demo by whoever seeded them. Nothing is guessed here: a zone
     is removed because it says so itself. */
  const demo = await DeliveryZone.find({ name: /^demo\s*·/i });

  /* A region a real home stands in is never removed, whatever it is
     called. */
  const regions = new Set(
    (await House.find({}).select('region').lean())
      .map((house) => house.region)
      .filter(Boolean)
  );

  for (const zone of demo) {
    if (regions.has(zone.name)) {
      console.log(`KEPT     ${zone.name} — a home stands in it`);
      continue;
    }
    console.log(`${dry ? 'would remove' : 'removed '} ${zone.name}`);
    if (!dry) await DeliveryZone.deleteOne({ _id: zone._id });
  }

  const left = await DeliveryZone.find({}).lean();
  console.log(`\nzones left: ${left.length}`);
  for (const zone of left) {
    const pin = zone.mapPin?.lat != null ? `${zone.mapPin.lat},${zone.mapPin.lng}` : '—';
    console.log(`  ${String(zone.name).padEnd(28)} pin ${pin}`);
  }

  console.log('\nregions the real homes carry:');
  for (const region of regions) {
    const zone = left.find((item) => item.name === region);
    console.log(`  ${String(region).padEnd(28)} ${zone ? 'has a zone' : 'no zone, so no pin on the map'}`);
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
