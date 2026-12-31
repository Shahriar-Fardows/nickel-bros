/*
 * The demo and test records, taken out of the database.
 *
 * What goes:
 *   - every house whose slug begins with "demo-"   (41 of them)
 *   - the house, the project and the training material called "test"
 *
 * Nothing else is touched. The six homes from the listings drawing,
 * the pages, the settings and the admin account all stay.
 *
 * Run it from this folder:
 *
 *   node clear-demo-data.mjs
 *
 * Add --dry to see what it would remove without removing anything.
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/*
 * This machine's own resolver refuses the SRV lookup a mongodb+srv
 * address needs, so that one lookup goes to a resolver that answers.
 */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import House from './src/models/House.js';
import Project from './src/models/Project.js';
import TrainingMaterial from './src/models/TrainingMaterial.js';

const dry = process.argv.includes('--dry');

const JOBS = [
  { model: House, label: 'house', where: { slug: /^demo-/ } },
  { model: House, label: 'house', where: { slug: 'test' } },
  { model: Project, label: 'project', where: { slug: 'test' } },
  { model: TrainingMaterial, label: 'training', where: { slug: 'test-training' } },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  let total = 0;

  for (const { model, label, where } of JOBS) {
    const found = await model.find(where).select('slug title').lean();
    for (const doc of found) {
      console.log(`${dry ? 'would remove' : 'removed'}  ${label}  ${doc.slug}`);
    }
    if (!dry && found.length) await model.deleteMany(where);
    total += found.length;
  }

  console.log(`${dry ? 'would remove' : 'removed'} ${total} records in all`);
  console.log('houses left:', await House.countDocuments());

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
