/*
 * The second project the portfolio detail design was drawn for.
 *
 * "PORTFOLIO - Details page 2" in Figma is the same five bands as page
 * one, with another project's words in them — so nothing here is a new
 * page. The record already existed, listed in the portfolio grid with
 * a title, a client and one short line; this fills in the rest of what
 * the drawing writes, which is everything the detail page shows.
 *
 * Two notes on where this differs from the drawing, both deliberate:
 *
 *  - The drawing's eyebrow reads "Department of Defense". That is part
 *    of the client's name, not an industry, and the eyebrow is fed by
 *    the sector — which is also what the portfolio filter is built
 *    from. Writing it there would put "Department of Defense" in the
 *    filter beside Mining and Construction. The sector stays "Marine
 *    and ports", which is the client's own Industry value and is true
 *    of a submarine undocking.
 *
 *  - The hero keeps the photograph already on the record only if the
 *    drawing has none; it has one, so the drawing's wins.
 *
 * Run:  node add-project-hmcs-corner-brook.mjs
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/*
 * This machine's own resolver refuses the SRV lookup a mongodb+srv
 * address needs, so the lookup is sent to one that answers it. Only
 * the cluster's host name goes there.
 */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

const SLUG = 'babcock-hmcs-corner-brook-undocking';

const local = (value) => ({ en: value, fr: '' });

const file = (url, alt) => ({ url, alt, mimeType: 'image/webp' });

/* Straight off the drawing, unchanged. */
const WORDS = {
  excerpt: 'Undocking A 1,990-Ton Submarine Inside An Active Shipyard',

  body:
    'This project, commissioned in 2021 by Babcock Canada for the ' +
    'Department of Defense, had all of our teams collaborating. To ' +
    'undock the HMCS Corner Brook submarine, we first installed ' +
    'transport frames under it within its hangar, which let us weigh ' +
    'it precisely at 3,980,000 lbs (1,990 tons). Thanks to the ' +
    'cooperation of other shipyard firms and trades, we transported ' +
    'the submarine across the site and loaded it over ro-ro ramps ' +
    'onto a submersible barge and floating drydock for its future ' +
    'sailings.',

  challenge:
    'Multiple obstructions on the move pathway, including buildings; ' +
    'displacement and equipment capacity to match an exceptional ' +
    'cargo weight; active shipyard trades to schedule around; and ' +
    'transport frames to install in congested areas.',

  solution:
    'We surveyed all shipyard obstructions and planned the submarine ' +
    'movements carefully. 72 lines of SPMTs lifted and moved the ' +
    'cargo, after a weighted proof roll tested ground conditions and ' +
    'axle loadings. We coordinated delivery and other trade pathways ' +
    'during the move.',

  figures: [
    { value: '1,990', label: 'TONS' },
    { value: '72', label: 'lines of SPMTs' },
    { value: '400m', label: 'transport distance' },
    { value: '2021', label: 'Victoria, BC' },
  ],
};

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set');

  await mongoose.connect(uri);
  const projects = mongoose.connection.collection('projects');

  const found = await projects.findOne({ slug: SLUG });
  if (!found) {
    throw new Error(
      `no project at "${SLUG}" — run add-portfolio-projects.mjs first`
    );
  }

  const { modifiedCount } = await projects.updateOne(
    { _id: found._id },
    {
      $set: {
        excerpt: local(WORDS.excerpt),
        body: local(WORDS.body),
        challenge: local(WORDS.challenge),
        solution: local(WORDS.solution),
        customFields: WORDS.figures,
        durationText: '2021',
        heroImage: file(
          '/seed/portfolio/hmcs-hero.webp',
          'HMCS Corner Brook on self-propelled modular transporters at the Victoria shipyard'
        ),
        gallery: [
          file(
            '/seed/portfolio/hmcs-1.webp',
            'The submarine emerging from its hangar on the transporter'
          ),
          file(
            '/seed/portfolio/hmcs-2.webp',
            'The submarine on the quayside beside the floating drydock'
          ),
        ],
        updatedAt: new Date(),
      },
    }
  );

  console.log(
    modifiedCount ? 'updated  ' : 'unchanged',
    found.title?.en ?? SLUG
  );

  const published = await projects.countDocuments({ status: 'published' });
  console.log('published projects in all:', published);

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
