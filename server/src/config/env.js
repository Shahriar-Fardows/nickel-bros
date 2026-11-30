import dotenv from 'dotenv';

dotenv.config();

const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(`Missing env variables: ${missing.join(', ')}`);
  process.exit(1);
}

// Refuse to boot on the placeholder secrets shipped in .env.example.
const placeholders = ['change_this_access_secret', 'change_this_refresh_secret'];
const weak = [process.env.JWT_ACCESS_SECRET, process.env.JWT_REFRESH_SECRET].filter(
  (secret) => placeholders.includes(secret) || secret.length < 32
);
if (weak.length) {
  console.error(
    'JWT secrets are placeholders or too short. Generate real ones:\n' +
      '  node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
  );
  process.exit(1);
}

const list = (value, fallback = []) =>
  (value ? value.split(',') : fallback).map((item) => item.trim()).filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  apiPrefix: process.env.API_PREFIX || '/api/v1',

  // Absolute origin this server is reachable at — uploaded files are served from here.
  // Leave empty in development and it is derived from the incoming request.
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/+$/, ''),

  mongoUri: process.env.MONGO_URI,
  // Fallback resolvers, used only when the system DNS cannot answer SRV lookups.
  dnsServers: list(process.env.DNS_SERVERS, ['8.8.8.8', '1.1.1.1']),

  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
  refreshExpires: process.env.JWT_REFRESH_EXPIRES || '30d',
  cookieDomain: process.env.COOKIE_DOMAIN || 'localhost',

  clientUrls: list(process.env.CLIENT_URLS, ['http://localhost:5173']),

  mail: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.GMAIL_USER || process.env.SMTP_USER || '',
    pass: process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || '',
  },

  upload: {
    dir: process.env.UPLOAD_DIR || 'uploads',
    maxFileMb: Number(process.env.UPLOAD_MAX_MB) || 200,
    thumbnailWidth: Number(process.env.THUMBNAIL_WIDTH) || 640,
  },

  seedAdmin: {
    name: process.env.SEED_ADMIN_NAME || 'Super Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@nickelbros.com',
    password: process.env.SEED_ADMIN_PASSWORD || '',
  },
};
