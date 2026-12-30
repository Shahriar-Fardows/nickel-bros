/*
 * Every page that was never built, taken out.
 *
 * Three pages hold anything: the home page, Capabilities, and Homes
 * For Sale. The rest are records with nothing in them, and a list that
 * shows them is a list of work that does not exist.
 *
 * The navigation points at four of these — About Us, Contact Us, and
 * the two side home pages — so those links will answer with the
 * not-found page until the pages are built in the editor. That is the
 * instruction, and it is the honest state: a blank page that returns
 * 200 claims to be something.
 *
 * A page that holds any writing at all is never removed, whatever is
 * listed below.
 *
 *   node remove-unbuilt-pages.mjs [--dry]
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

/** The three that were built. Everything else goes. */
const KEEP = ['/', '/industrial/capabilities', '/residential/home-listing'];

/**
 * Started from a template and never filled in: what it holds is the
 * template's own prompts — 'Replace this with the headline for this
 * page' — so the guard below would otherwise read it as writing.
 */
const ALSO_REMOVE = ['/industrial/project-cargo'];

/** Any word at all, once the markup is off. */
const words = (page) => {
  const found = [];
  const walk = (value) => {
    if (!value) return;
    if (typeof value === 'string') {
      const text = value.replace(/<[^>]*>/g, '').trim();
      if (text) found.push(text);
    } else if (typeof value === 'object') Object.values(value).forEach(walk);
  };
  (page.sections ?? []).forEach((section) => walk(section.data));
  return found;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const pages = await Page.find({});

  for (const page of pages) {
    if (KEEP.includes(page.path)) {
      console.log(`kept     ${page.path} (built)`);
      continue;
    }

    const held = ALSO_REMOVE.includes(page.path) ? [] : words(page);
    if (held.length > 0) {
      console.log(
        `KEPT     ${page.path} — it holds writing: ${held.join(' | ').slice(0, 70)}`
      );
      continue;
    }

    console.log(`${dry ? 'would remove' : 'removed '} ${page.path}`);
    if (!dry) await Page.deleteOne({ _id: page._id });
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
