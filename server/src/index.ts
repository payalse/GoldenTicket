import express from 'express';
import { ensureSchema, pool } from './db.js';
import { getInventory, placeOrder } from './inventory.js';

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// get all the inventory ordered by created_at descending
app.get('/inventory', async (req, res) => {
 res.set('Cache-Control', 'no-store');
  try {
    res.json(await getInventory());
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, reason: 'server_error' });
  }
});

// place an order for the inventory
app.post('/order', async (req, res) => {
  try {
    const inventoryId = req.body.inventoryId as string | undefined;
    if (!inventoryId) {
      res.status(400).json({ ok: false, reason: 'inventory id is required' });
      return;
    } 
    const result = await placeOrder(inventoryId);
    res.status(result.ok ? 200 : 409).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, reason: 'server_error' });
  }
});

app.use((req, res) => {
  res.status(404).json({ ok: false, message: 'Not found' });
});

async function main(): Promise<void> {
  try {
    await ensureSchema();
  } catch (err) {
    console.error('Could not reach the database. Check DATABASE_URL in server/.env.');
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const port = Number(process.env.PORT || 3001);
  const server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `port ${port} is already in use — another server is probably still running`,
      );
    } else {
      console.error(err);
    }
    process.exit(1);
  });

  async function shutdown(): Promise<void> {
    server.close();
    await pool.end();
    process.exit(0);
  }

  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
}

await main();
