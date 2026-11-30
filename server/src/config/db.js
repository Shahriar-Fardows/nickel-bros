import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * `mongodb+srv://` makes the driver do an SRV/TXT lookup, and Node resolves
 * those through c-ares against the network adapter's DNS server directly —
 * not through the OS resolver. On machines whose adapter points at a local
 * DNS proxy (127.0.0.1) that is not running, that lookup fails with
 * ECONNREFUSED even though the rest of the system resolves names fine.
 * So: probe once, and fall back to public resolvers if the probe fails.
 */
const ensureSrvResolvable = async () => {
  if (!env.mongoUri.startsWith('mongodb+srv://')) return;

  const host = env.mongoUri.split('@')[1]?.split(/[/?]/)[0];
  if (!host) return;

  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
  } catch (err) {
    console.warn(
      `DNS SRV lookup failed via ${dns.getServers().join(', ')} (${err.code}) — ` +
        `falling back to ${env.dnsServers.join(', ')}`
    );
    dns.setServers(env.dnsServers);
  }
};

export const connectDB = async ({ retries = 3, delayMs = 2000 } = {}) => {
  mongoose.set('strictQuery', true);
  await ensureSrvResolvable();

  for (let attempt = 1; ; attempt += 1) {
    try {
      const conn = await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (err) {
      if (attempt > retries) throw err;
      console.warn(`MongoDB connection attempt ${attempt} failed (${err.message}), retrying...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
};
