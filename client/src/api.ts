export type Inventory = {
  id: string
  name: string
  venue: string
  price: number
  remaining: number
  total: number
}

export type BuyResult =
  | { ok: true; orderNumber: string; remaining: number }
  | { ok: false; reason: 'sold_out'; remaining: number }


/**
 * Get the inventory from the server
 * @returns The inventory from the server
 */
export async function getInventory(): Promise<Inventory> {
  const res = await fetch('/inventory', { cache: 'no-store' })
  if (!res.ok) {
    throw new Error(`Inventory request failed (${res.status})`)
  }

  const data = (await res.json()) as Inventory[]
  // API returns a list. This page only needs the newest row.
  const item = data[0]
  if (!item || typeof item.remaining !== 'number' || typeof item.id !== 'string') {
    throw new Error('Inventory response was missing the count')
  }
  return item
}

/**
 * Buy a ticket from the server
 * @param inventoryId - The id of the inventory to buy from
 * @returns The result of the buy
 */
export async function buyTicket(inventoryId: string): Promise<BuyResult> {
  let res: Response
  try {
    res = await fetch('/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inventoryId }),
    })
  } catch {
    throw new Error("Can't reach the server")
  }

  const body = (await res.json().catch(() => null)) as BuyResult | null

  // 409 means sold out, not a broken server.
  if (res.status === 409 && body && body.ok === false) {
    return body
  }

  if (!res.ok || !body || body.ok !== true) {
    throw new Error('Server error. Check the count, then try again.')
  }

  return body
}
