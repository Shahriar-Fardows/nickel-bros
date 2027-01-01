/*
 * The fourteen projects the PORTFOLIO page shows, written into the
 * Industrial Portfolio.
 *
 * Client, place, date, title and the solution paragraph are all read
 * off the Figma frame "PORTFOLIO". Nothing in those is invented.
 *
 * The one thing the drawing does not say is which sector each project
 * belongs to: it draws the "Filter by sector" control closed, showing
 * only "All Projects". The six sector names used here are the client's
 * own, taken from the Industry dropdown on the industrial contact
 * form, and each project is filed under the one its own description
 * points at. They are ordinary editable fields — correct any of them
 * in the admin and the filter follows.
 *
 * The photographs ship with the site under
 * nickel_bros/public/seed/portfolio rather than going through the
 * media library, because a file uploaded from localhost is stored with
 * a localhost URL and is broken for everyone else.
 *
 * Run it from this folder:
 *
 *   node add-portfolio-projects.mjs
 *
 * It matches on slug, so running it twice updates rather than
 * duplicates, and it touches no project but these fourteen.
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

const PROJECTS = [
  {
    slug: 'westshore-surge-bin-gallery-installation',
    image: 'westshore-surge-bin',
    title: 'Westshore Surge Bin & Gallery Installation',
    client: 'H&H Installations',
    location: 'Westshore Terminals, Delta, BC',
    durationText: '2025 to 2026',
    year: 2025,
    sector: 'Marine and ports',
    solution:
      'An integrated logistics and execution plan covering ship offloading, temporary storage, barge loading timed to the tides, and on-site handling with SPMTs.',
  },
  {
    slug: 'babcock-hmcs-corner-brook-undocking',
    image: 'hmcs-corner-brook',
    title: 'Babcock HMCS Corner Brook Undocking',
    client: 'Babcock Canada (Department of Defense)',
    location: 'Victoria, BC',
    year: 2021,
    sector: 'Marine and ports',
    solution:
      'Transport frames, precise weighing, and 72 lines of SPMTs, then loading onto a submersible barge.',
  },
  {
    slug: 'babcock-victoria-docking',
    image: 'babcock-victoria-docking',
    title: 'Babcock Victoria Docking',
    client: 'Babcock Canada (Department of Defense)',
    location: 'Victoria, BC',
    year: 2022,
    sector: 'Marine and ports',
    solution:
      'Engineering and SPMTs moved the vessel across the shipyard to its resting supports.',
  },
  {
    slug: 'molson-coors-montreal',
    image: 'molson-coors-montreal',
    title: 'Molson Coors Montreal',
    client: 'Molson Coors Beverage Company',
    location: 'Montreal, QC',
    durationText: '2019 to 2020',
    year: 2019,
    sector: 'Manufacturing',
    solution:
      'We negotiated with the Ministry of Transport to move 4 loads per convoy instead of 2, and specialized modular hydraulic transporters kept the cargo low enough to avoid the overhead wires.',
  },
  {
    /* Two jobs of the same name, a year apart. The drawing shows both
       under the one title, so the slug is what tells them apart. */
    slug: 'stella-jones-pressure-vessel-replacement-2021',
    image: 'stella-jones',
    title: 'Stella Jones Pressure Vessel Replacement',
    client: 'Stella Jones',
    year: 2021,
    sector: 'Manufacturing',
    solution:
      'Custom engineering and unified hydraulic equipment. The new 125-ton vessel arrived in two sections and was joined on site.',
  },
  {
    slug: 'stella-jones-pressure-vessel-replacement-2022',
    image: 'stella-jones',
    title: 'Stella Jones Pressure Vessel Replacement',
    client: 'Stella Jones',
    year: 2022,
    sector: 'Manufacturing',
    solution:
      'Unified hydraulic equipment for level lifts, custom engineering on the extraction and installation system, and a transporter engineered for the road move of the replacement tank.',
  },
  {
    slug: 'united-engineering-quinsam-shiploader',
    image: 'quinsam-shiploader',
    title: 'United Engineering Quinsam Shiploader',
    client: 'United Engineering',
    location: 'Campbell River to Saltery Bay, BC',
    sector: 'Marine and ports',
    solution: 'A custom-built transporter engineered specifically for the route.',
  },
  {
    slug: 'united-engineering-kltp-platforms',
    image: 'kltp-platforms',
    title: 'United Engineering KLTP Platforms',
    client: 'United Engineering',
    year: 2022,
    sector: 'Marine and ports',
    solution:
      'A 105-ton platform and a 97-ton intake screen moved from the United Engineering shop near Pat Bay, BC, to a barge.',
  },
  {
    slug: 'bc-pulp-and-paper-green-energy-project',
    image: 'bc-pulp-paper',
    title: 'BC Pulp & Paper Green-Energy Project',
    client: '(BC pulp & paper mill)',
    sector: 'Energy',
    solution:
      'Five pieces of project cargo transported, delivered, and installed for a $13 million green-energy cogeneration project.',
  },
  {
    slug: 'thailand-and-china-to-grande-prairie-alberta',
    image: 'grande-prairie',
    title: 'Thailand And China To Grande Prairie, Alberta',
    client: 'HPD/Weyerhaeuser',
    year: 2011,
    sector: 'Manufacturing',
    solution:
      'Hauled by road from Lewiston, Idaho, setting heavy road transport records.',
  },
  {
    slug: 'copper-mine-expansion-electrical-buildings',
    image: 'copper-mine',
    title: 'Copper Mine Expansion, Electrical Buildings',
    client: 'Copper mine expansion client',
    sector: 'Mining',
    solution:
      'Heavy transport, heavy lift, and installation, including a 60-foot hoist.',
  },
  {
    slug: 'molson-coors-chilliwack-brewery',
    image: 'molson-coors-chilliwack',
    title: 'Molson Coors Chilliwack Brewery',
    client: 'Molson Coors Beverage Company',
    location: 'Chilliwack, BC',
    durationText: '2018 to 2019',
    year: 2018,
    sector: 'Manufacturing',
    solution:
      'We pre-assembled walkways and platforms on the tanks outside the building, then rolled them into place.',
  },
  {
    slug: 'polaris-minerals-shiploader',
    image: 'polaris-shiploader',
    title: 'Polaris Minerals Shiploader',
    client: 'Polaris Minerals',
    location: 'Sidney, BC to Port McNeil, BC',
    sector: 'Marine and ports',
    solution:
      'Land and marine transport engineered around the route, the offshore destination, and severe weather.',
  },
  {
    slug: 'concord-pacific-high-rise-units',
    image: 'concord-pacific',
    title: 'Concord Pacific High-Rise Units',
    client: 'Concord Pacific',
    location: 'False Creek, Vancouver',
    durationText: '2000 to 2006',
    year: 2000,
    sector: 'Construction',
    solution:
      'Precision loading techniques. One glass building was moved three times without a single broken pane.',
  },
];

await mongoose.connect(process.env.MONGO_URI);

let position = 0;

for (const project of PROJECTS) {
  position += 1;
  const photo = {
    url: `/seed/portfolio/${project.image}.webp`,
    alt: project.title,
  };
  const before = await Project.findOne({ slug: project.slug }).lean();

  await Project.updateOne(
    { slug: project.slug },
    {
      $set: {
        title: local(project.title),
        slug: project.slug,
        division: 'industrial',
        client: project.client,
        location: project.location ?? '',
        country: 'Canada',
        year: project.year,
        durationText: project.durationText ?? '',
        sector: project.sector,
        solution: local(project.solution),
        /* Left empty on purpose. The drawing gives these fourteen a
           solution paragraph and nothing else, and the detail pages
           headline is a short line of its own — putting the paragraph
           there would set it at fifty-six pixels. Written in the
           admin as "Subtext", it appears. */
        excerpt: local(""),
        /* The order the drawing puts them in, which the grid reads
           when its sort is set to "As arranged". */
        order: position,
        status: 'published',
        publishedAt: before?.publishedAt ?? new Date(),
        thumbnail: photo,
        heroImage: photo,
      },
    },
    { upsert: true }
  );

  console.log(`${before ? 'updated' : 'created'}  ${project.title}`);
}

console.log(
  'published projects in all:',
  await Project.countDocuments({ status: 'published' })
);
await mongoose.disconnect();
