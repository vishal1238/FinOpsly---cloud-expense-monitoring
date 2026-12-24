import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import { connectDB, isDBConnected } from './config/db.js';
import { ensureDemoDataSeeded } from './data/seedDemoData.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import costRoutes from './routes/costRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import awsRoutes from './routes/awsRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../client/dist');

function corsOriginDelegate(req, callback) {
  const origin = req.header('Origin');
  const host = req.header('Host');
  const configured = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const isSameOrigin =
    origin && host && (origin === `https://${host}` || origin === `http://${host}`);

  if (!origin || isSameOrigin || configured.includes('*') || configured.includes(origin)) {
    return callback(null, { origin: true });
  }
  return callback(new Error(`CORS blocked for origin: ${origin}`));
}

export function createApp() {
  const app = express();

  app.use(cors(corsOriginDelegate));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const awsConfigured = Boolean(
      process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    );

    res.json({
      status: 'ok',
      service: 'finopsly-api',
      database: isDBConnected() ? 'connected' : 'in-memory-fallback',
      mode: awsConfigured ? 'aws' : 'demo',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/costs', costRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/aws', awsRoutes);

  if (process.env.NODE_ENV === 'production' && fs.existsSync(path.join(clientDistPath, 'index.html'))) {
    app.use(express.static(clientDistPath));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const isMainModule =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isMainModule) {
  const PORT = Number(process.env.PORT) || 5000;
  const app = createApp();

  connectDB().then(async (connected) => {
    if (connected) {
      await ensureDemoDataSeeded();
    }
    app.listen(PORT, () => {
      console.log(`[Server] FinOpsly API running on http://localhost:${PORT}`);
    });
  });
}
