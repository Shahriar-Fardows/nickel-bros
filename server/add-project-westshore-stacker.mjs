/*
 * The Westshore Stacker Reclaimer, written into the Industrial
 * Portfolio with everything a project detail page shows.
 *
 * Every word here is read off the Figma frame "PORTFOLIO - Details
 * page 1": the sector line, the title, the client line, the overview
 * headline and paragraph, the challenge, the solution, and the four
 * figures under them. Nothing is invented, and nothing is shortened.
 *
 * One thing in it does not line up with the rest of the portfolio. The
 * drawing's eyebrow reads "Mining & Forestry", while the sector names
 * the other fourteen projects use are the client's own six from the
 * Industry dropdown, where the nearest is plain "Mining". The drawing
 * is the client's copy, so it is kept as written — which means the
 * portfolio's sector filter now offers both. Change this field in the
 * admin to "Mining" and the filter closes up again.
 *
 * The two photographs ship with the site under
 * nickel_bros/public/seed/portfolio rather than going through the
 * media library, because a file uploaded from localhost is stored with
 * a localhost URL and is broken for everyone else.
 *
 * Run it from this folder:
 *
 *   node add-project-westshore-stacker.mjs
 *
 * It matches on slug, so running it twice updates rather than
 * duplicates, and it touches no other project.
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
import Project from './src/models/Project.js';

const local = (en) => ({ en, fr: '' });

const SLUG = 'westshore-stacker-reclaimer';

const PROJECT = {
  title: 'Westshore Stacker Reclaimer',
  client: 'Sandvik Group',
  location: 'Westshore Terminals, Delta, BC',
  durationText: '2016 to 2018',
  year: 2016,
  sector: 'Mining & Forestry',
  weightTons: 2200,

  /* The short line under the title, which the overview section reads
     as its headline. The admin form calls this field "Subtext". */
  excerpt: 'Three 2,200-Ton Assemblies, Delivered And Installed',

  body:
    'Nickel Bros completed the delivery and installation of three stacker ' +
    'reclaimer assemblies, weighing 4,387,335 lbs (2,200 tons) each, from ' +
    '2016 to 2018. This project was a great opportunity for our engineering ' +
    'and management teams to show off their skills within environmentally ' +
    'sensitive marine reef zones, as well as coordinate logistics within ' +
    'limited tide windows, allowing the plant to remain operational ' +
    'throughout execution.',

  challenge:
    'Three 2,200-ton stacker reclaimer assemblies had to travel from China ' +
    'to Westshore Terminals through environmentally sensitive marine reef ' +
    'zones, within limited tide windows and a limited rail crossing window, ' +
    'while the plant stayed operational.',

  solution:
    'An engineered mobile ballasting operation let the cargo roll off the ' +
    'barge without the barge touching the foreshore. Rocker beam axle ' +
    'mounting handled steep ramp grades and elevation changes, and an ' +
    'engineered bulkhead matched the barge to tidal predictions. The cargo ' +
    'then crossed the rail tracks with minimal interference to site ' +
    'operations.',

  /* The four boxes under the challenge and the solution. The admin
     form writes these as custom fields, which is why they are stored
     as custom fields rather than as stats. */
  customFields: [
    { label: 'assemblies', value: '3' },
    { label: 'tons each', value: '2,200' },
    { label: 'breakbulk cargo items', value: '26' },
    { label: 'Delta, BC', value: '2016 to 2018' },
  ],
};

const photo = (file, alt) => ({ url: `/seed/portfolio/${file}.webp`, alt });

await mongoose.connect(process.env.MONGO_URI);

const before = await Project.findOne({ slug: SLUG }).lean();

await Project.updateOne(
  { slug: SLUG },
  {
    $set: {
      slug: SLUG,
      title: local(PROJECT.title),
      client: PROJECT.client,
      location: PROJECT.location,
      division: 'industrial',
      country: 'Canada',
      year: PROJECT.year,
      durationText: PROJECT.durationText,
      sector: PROJECT.sector,
      weightTons: PROJECT.weightTons,
      excerpt: local(PROJECT.excerpt),
      body: local(PROJECT.body),
      challenge: local(PROJECT.challenge),
      solution: local(PROJECT.solution),
      customFields: PROJECT.customFields,
      /* After the fourteen the portfolio drawing lists, because it is
         not one of them: it arrived with its own page. */
      order: 15,
      status: 'published',
      publishedAt: before?.publishedAt ?? new Date(),
      thumbnail: photo('wsr-hero', PROJECT.title),
      heroImage: photo('wsr-hero', PROJECT.title),
      gallery: [
        photo(
          'wsr-1',
          'The Happy Dover alongside a loaded barge at Westshore Terminals'
        ),
        photo('wsr-2', 'A BigLift vessel carrying the assemblies under a bridge'),
      ],
    },
  },
  { upsert: true }
);

console.log(`${before ? 'updated' : 'created'}  ${PROJECT.title}`);
console.log(
  'published projects in all:',
  await Project.countDocuments({ status: 'published' })
);
await mongoose.disconnect();
