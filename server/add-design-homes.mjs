/*
 * The six homes the residential listings design shows, written into the
 * database.
 *
 * Name, reference number, floor area, place, price and which of them
 * carries the "New" badge are all read off the Figma frame
 * "RESIDENTIAL LISTINGS PAGE". Nothing here is invented.
 *
 * The photographs ship with the site under nickel_bros/public/seed/homes
 * rather than going through the media library, because a file uploaded
 * from localhost is stored with a localhost URL and is broken for
 * everyone else.
 *
 * Run it from this folder:
 *
 *   node add-design-homes.mjs
 *
 * It matches on slug, so running it twice updates rather than
 * duplicates, and it touches no listing but these six. Delete this file
 * once the six are in.
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/*
 * This machine's own resolver refuses the SRV lookup a mongodb+srv
 * address needs — it answers ECONNREFUSED rather than a record — so
 * the lookup is sent to a resolver that answers it. Only the cluster's
 * host name goes there; the connection itself is the same as ever.
 */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);
import House from './src/models/House.js';

const local = (en) => ({ en, fr: '' });

const HOMES = [
  { slug: 'sunbeach-waterfront', name: 'Sunbeach Waterfront', ref: '03-23-6803',
    squareFeet: 2315, price: 189200, currency: 'USD', isNew: true,
    region: 'Puget Sound South', city: 'Puget Sound South', province: 'WA' },
  { slug: 'marshall-tudor', name: 'Marshall Tudor', ref: '01-21-33430',
    squareFeet: 1130, price: 115500, currency: 'CAD', isNew: false,
    region: 'Fraser Valley', city: 'Fraser Valley', province: 'British Columbia' },
  { slug: 'heritage-farmhouse', name: 'Heritage Farmhouse', ref: '02-22-462',
    squareFeet: 2300, price: 181000, currency: 'CAD', isNew: true,
    region: 'South Island', city: 'South Island', province: 'British Columbia' },
  { slug: 'the-garden-studio', name: 'The Garden Studio', ref: '02-21-1701',
    squareFeet: 480, price: 65000, currency: 'CAD', isNew: false,
    region: 'South Island', city: 'South Island', province: 'British Columbia' },
  { slug: 'magnolia-cottage', name: 'Magnolia Cottage', ref: '03-24-4052',
    squareFeet: 700, areaNote: '700 sq. ft. plus 260 with garage',
    price: 114800, currency: 'USD', isNew: true,
    region: 'Greater Seattle', city: 'Greater Seattle', province: 'Washington' },
  { slug: 'buckley-shores', name: 'Buckley Shores', ref: '02-23-6280',
    squareFeet: 2030, price: 349000, currency: 'CAD', isNew: true,
    region: 'North Island', city: 'North Island', province: 'British Columbia' },
];

await mongoose.connect(process.env.MONGO_URI);

for (const home of HOMES) {
  const photo = { url: `/seed/homes/${home.slug}.webp`, alt: home.name };
  const before = await House.findOne({ slug: home.slug }).lean();

  await House.updateOne(
    { slug: home.slug },
    {
      $set: {
        title: local(home.name),
        slug: home.slug,
        price: home.price,
        currency: home.currency,
        status: 'published',
        publishedAt: before?.publishedAt ?? new Date(),
        houseStatus: 'available',
        squareFeet: home.squareFeet,
        region: home.region,
        isFeatured: true,
        tags: home.isNew ? ['new'] : [],
        'currentLocation.city': home.city,
        'currentLocation.province': home.province,
        customFields: [
          { label: 'Ref', value: home.ref },
          ...(home.areaNote ? [{ label: 'Floor area', value: home.areaNote }] : []),
        ],
        thumbnail: photo,
        gallery: [photo],
      },
    },
    { upsert: true }
  );

  console.log(`${before ? 'updated' : 'created'}  ${home.name}`);
}

console.log('published listings in all:', await House.countDocuments({ status: 'published' }));
await mongoose.disconnect();
