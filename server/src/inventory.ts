import type { PoolClient } from 'pg';

import { pool } from './db.js';

export type Inventory = {
  id: string;
  name: string;
  venue: string;
  price: number;
  remaining: number;
  total: number;
};

export type OrderResult =
  | { ok: true; orderNumber: string; remaining: number }
  | { ok: false; reason: 'sold_out'; remaining: number };

type CountRow = {
  remaining: number;
  total: number;
};

function asInventory(row: Inventory): Inventory {
  return {
    id: row.id,
    name: row.name,
    venue: row.venue,
    price: Number(row.price),
    remaining: Number(row.remaining),
    total: Number(row.total),
  };
}

/**
 * Get all the inventory ordered by created_at descending
 * @returns The inventory
 */
export async function getInventory(): Promise<Inventory[]> {
  const result = await pool.query<Inventory>(
    `SELECT id, name, venue, price, remaining, total
       FROM inventory
      ORDER BY created_at DESC`,
  );
  if (result.rows.length === 0) {
    return [];
  }
  return result.rows.map(asInventory);
}


/**
 * Place an order for the inventory
 * @param inventoryId - The ID of the inventory
 * @returns The result of the order
 */
export async function placeOrder(inventoryId: string): Promise<OrderResult> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Update the inventory remaining count
    const updated = await client.query<CountRow>(
      `UPDATE inventory
          SET remaining = remaining - 1
        WHERE id = $1
          AND remaining > 0
        RETURNING remaining, total`,
      [inventoryId],
    );

    if (updated.rowCount !== 1) {
      await client.query('ROLLBACK');
      const current = await client.query<{ remaining: number }>(
        'SELECT remaining FROM inventory WHERE id = $1',
        [inventoryId],
      );
      return {
        ok: false,
        reason: 'sold_out',
        remaining: Number(current.rows[0]?.remaining ?? 0),
      };
    }

    const remaining = Number(updated.rows[0].remaining);
    const total = Number(updated.rows[0].total);
    const orderNumber = `R11-${String(total - remaining).padStart(3, '0')}`;

    await client.query('INSERT INTO orders (inventory_id, code) VALUES ($1, $2)', [
      inventoryId,
      orderNumber,
    ]);

    await client.query('COMMIT');
    return { ok: true, orderNumber, remaining };
    } catch (err) {
      await rollbackQuietly(client);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Rollback the transaction quietly
 * @param client - The client
 * @returns The result of the rollback
 */
async function rollbackQuietly(client: PoolClient): Promise<void> {
  try {
    await client.query('ROLLBACK');
  } catch {
    // The connection is already dead, or we never got as far as BEGIN.
  }
}
