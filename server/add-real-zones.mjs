/*
 * The regions the homes actually stand in, as map points.
 *
 * The listings map draws a pin for a delivery zone, and a home joins
 * that pin by carrying the zone's name in its `region`. The six real
 * homes name five regions; not one of them had a zone, so the map had
 * nothing to draw and came up empty.
 *
 * Each pin is the region's main town — the place the region is named
 * after or built around — because that is a fact about geography
 * rather than a claim about the business. Where the business would
 * rather put the pin is a decision for the admin, and Map Points lets
 * them drag it.
 *
 * The calculator's money is left at zero on purpose. A zone carries
 * both the map pin and the move-cost rates, and the rates are the
 * business's to set — a number invented here would read as a quote.
 *
 *   node add-real-zones.mjs [--dry]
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

/**
 * Name must match House.region exactly — that string is the join.
 * `at` names the town the pin sits on, so the choice can be argued
 * with rather than guessed at.
 */
const ZONES = [
  { name: 'North Island', code: 'north-island', at: 'Campbell River, BC', lat: 50.0244, lng: -125.2475, provinces: ['BC'], country: 'CA' },
  { name: 'South Island', code: 'south-island', at: 'Victoria, BC', lat: 48.4284, lng: -123.3656, provinces: ['BC'], country: 'CA' },
  { name: 'Fraser Valley', code: 'fraser-valley', at: 'Abbotsford, BC', lat: 49.0504, lng: -122.3045, provinces: ['BC'], country: 'CA' },
  { name: 'Greater Seattle', code: 'greater-seattle', at: 'Seattle, WA', lat: 47.6062, lng: -122.3321, provinces: ['WA'], country: 'US' },
  { name: 'Puget Sound South', code: 'puget-sound-south', at: 'Tacoma, WA', lat: 47.2529, lng: -122.4443, provinces: ['WA'], country: 'US' },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  /* Only regions a real home stands in get a zone. Nothing is invented
     to fill the map out. */
  const regions = new Set(
    (await House.find({ status: 'published' }).select('region').lean())
      .map((house) => house.region)
      .filter(Boolean)
  );

  for (const zone of ZONES) {
    if (!regions.has(zone.name)) {
      console.log(`skipped  ${zone.name} — no home stands in it`);
      continue;
    }

    const existing = await DeliveryZone.findOne({ name: zone.name });
    if (existing) {
      console.log(`already  ${zone.name}`);
      continue;
    }

    console.log(
      `${dry ? 'would add' : 'added   '} ${zone.name.padEnd(20)} pin on ${zone.at} (${zone.lat}, ${zone.lng})`
    );

    if (!dry) {
      await DeliveryZone.create({
        name: zone.name,
        code: zone.code,
        provinces: zone.provinces,
        country: zone.country,
        /* The business's to set; zero means nobody has set it. */
        baseFee: 0,
        mapPin: { lat: zone.lat, lng: zone.lng },
      });
    }
  }

  /* Anything left that no home stands in is a map point for a place
     the business was never asked about. */
  const stale = (await DeliveryZone.find({}).lean()).filter(
    (zone) => !regions.has(zone.name)
  );
  for (const zone of stale) {
    console.log(`${dry ? 'would remove' : 'removed '} ${zone.name} — no home stands in it`);
    if (!dry) await DeliveryZone.deleteOne({ _id: zone._id });
  }

  const left = await DeliveryZone.find({}).lean();
  console.log(`\nmap points now: ${left.length}`);
  for (const zone of left) {
    const homes = await House.countDocuments({
      region: zone.name,
      status: 'published',
      houseStatus: { $in: ['available', 'reserved'] },
    });
    console.log(
      `  ${String(zone.name).padEnd(20)} ${String(`${zone.mapPin?.lat}, ${zone.mapPin?.lng}`).padEnd(24)} ${homes} home${homes === 1 ? '' : 's'}`
    );
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
