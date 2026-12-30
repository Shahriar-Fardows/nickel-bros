/*
 * The homes-for-sale page, as a page in the database.
 *
 * It was built as a route in the site's code, because the editor needs
 * an account to create a page and a script does not. That left it off
 * the Website Pages list and out of the editor, which is the wrong
 * place for it: it is a page of the site like any other, and whoever
 * runs the site should be able to open it and change its headings.
 *
 * The two sections are the ones the listings drawing shows: the search
 * with the map beside it, and the wall of homes underneath.
 *
 *   node add-listings-page.mjs [--dry]
 *
 * It matches on path, so running it twice updates rather than
 * duplicates.
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

const PATH = '/residential/home-listing';

const SECTIONS = [
  {
    key: 's0',
    type: 'listings_search',
    order: 0,
    hidden: false,
    data: {
      filters: ['keyword', 'region', 'price', 'bedrooms', 'advanced'],
      sort: 'newest',
      perPage: '10',
      showMap: true,
      showNew: true,
      showPdf: true,
      showBulkPrint: true,
      viewLabel: 'View',
      bands: [
        { label: 'Affordable', colour: 'light', range: 'Under $100k' },
        { label: 'Moderate', colour: 'amber', range: '$100k — $200k' },
        { label: 'Highcost', colour: 'ink', range: 'Over $200k' },
      ],
    },
  },
  {
    key: 's1',
    type: 'featured_homes',
    order: 1,
    hidden: false,
    data: {
      eyebrow: 'FEATURED HOMES',
      heading: 'Ready For Delivery To Your Land',
      which: 'all',
      count: '6',
      showNew: true,
      showRef: true,
      buttonLabel: 'VIEW HOME',
      background: 'bone',
    },
  },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const existing = await Page.findOne({ path: PATH });

  if (dry) {
    console.log(existing ? `would update ${PATH}` : `would create ${PATH}`);
    await mongoose.disconnect();
    return;
  }

  const page = existing ?? new Page({ path: PATH });

  page.title = { en: 'Homes For Sale', fr: '' };
  page.slug = 'home-listing';
  page.handle = 'home-listing';
  page.path = PATH;
  page.pageType = 'content';
  page.group = 'Residential site';
  page.sections = SECTIONS;
  page.status = 'published';
  page.publishedAt = page.publishedAt ?? new Date();
  page.visibility = { showInHeader: true, showInFooter: true };

  await page.save();

  console.log(existing ? 'updated' : 'created', PATH);
  console.log('surface:', page.surface, '| sections:', page.sections.length);

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
