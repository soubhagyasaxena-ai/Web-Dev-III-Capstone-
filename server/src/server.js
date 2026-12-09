// Entry point: load settings, connect to the database, then start listening.
import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

for (const name of ['MONGODB_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`Missing ${name}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

try {
  await connectDB(process.env.MONGODB_URI);
  const port = process.env.PORT || 5000;
  createApp().listen(port, () => console.log(`NEXORA API running on http://localhost:${port}`));
} catch (error) {
  console.error('Could not start:', error.message);
  process.exit(1);
}
