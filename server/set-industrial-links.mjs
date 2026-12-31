/*
 * Gives the industrial home page's buttons somewhere to go.
 *
 * Pill buttons were drawn as plain text everywhere on the site — they
 * read their destination only to pick between the arrow and the
 * download mark, and then went nowhere. Now that they travel, the page
 * that was seeded without destinations needs them filled in.
 *
 * The addresses are the ones the header already uses, so a button and
 * the menu item above it agree. Matched on the label, so running it
 * twice changes nothing and a label edited in the editor is left be.
 *
 *   node set-industrial-links.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');
const PATH = '/industrial';

/* Label -> address. Anything not named here is left alone; "View
   Industrial Coverage" is left out on purpose, because no page on the
   site answers to it yet. */
const WHERE = {
  'Discuss Your Project': '/contact-us',
  'View Our Portfolio': '/industrial/featured-projects',
  'View Equipment and Capabilities': '/industrial/capabilities',
  'View All Featured Projects': '/industrial/featured-projects',
  'Heavy Barge Transport': '/industrial/heavy-barge-transport',
  'Heavy Transport': '/industrial/heavy-barge-transport',
  'Heavy Lift & Installation': '/industrial/capabilities',
  'Logistic Management': '/industrial/capabilities',
};

const point = (label, action) => {
  const href = WHERE[String(label ?? '').trim()];
  if (!href) return null;
  if (action && String(action.href ?? '')) return null;
  return { mode: 'page', href };
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const page = await Page.findOne({ path: PATH });
  if (!page) throw new Error(`No page at ${PATH}`);

  const done = [];

  for (const section of page.sections) {
    const d = section.data ?? {};

    /* A section's own button. */
    const one = point(d.buttonLabel, d.buttonAction);
    if (one) {
      section.data = { ...d, buttonAction: one };
      done.push(`${section.type}: ${d.buttonLabel}`);
    }

    /* Rows that each carry a button: hero links, service cards. */
    for (const key of ['links', 'cards', 'items']) {
      const list = (section.data ?? {})[key];
      if (!Array.isArray(list)) continue;
      let moved = false;
      const next = list.map((row) => {
        const to = point(row.label || row.title, row.action);
        if (!to) return row;
        moved = true;
        done.push(`${section.type}.${key}: ${row.label ?? row.title}`);
        return { ...row, action: to };
      });
      if (moved) section.data = { ...section.data, [key]: next };
    }
  }

  if (!done.length) {
    console.log('every button already points somewhere');
  } else if (dry) {
    console.log('would point:');
    done.forEach((x) => console.log(' ', x));
  } else {
    page.markModified('sections');
    await page.save();
    console.log('pointed:');
    done.forEach((x) => console.log(' ', x));
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
