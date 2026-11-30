/**
 * Creates the first super admin and the global settings document so the
 * admin panel can be logged into. No sample content — every record comes
 * from the client through the panel.
 *
 *   npm run seed
 */
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { ROLES } from '../config/constants.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';

const seedAdmin = async () => {
  if (!env.seedAdmin.password || env.seedAdmin.password.length < 8) {
    throw new Error('Set SEED_ADMIN_PASSWORD in .env (at least 8 characters) before seeding');
  }

  const exists = await User.findOne({ email: env.seedAdmin.email });
  if (exists) return console.log(`- admin already exists: ${exists.email}`);

  await User.create({
    name: env.seedAdmin.name,
    email: env.seedAdmin.email,
    password: env.seedAdmin.password,
    role: ROLES.SUPER_ADMIN,
  });
  console.log(`- admin created: ${env.seedAdmin.email}`);
};

const seedSettings = async () => {
  const exists = await Setting.findOne({ key: 'global' });
  if (exists) return console.log('- settings already exist');

  await Setting.create({
    key: 'global',
    siteName: 'Nickel Bros',
    tollFreeNumber: '1-866-BROS',
    languages: ['en', 'fr'],
  });
  console.log('- settings created');
};

const run = async () => {
  await connectDB();
  console.log('Seeding...');

  await seedAdmin();
  await seedSettings();

  console.log('Done.');
  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
