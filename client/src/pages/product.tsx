import { useEffect, useRef, useState } from 'react'
import { buyTicket, getInventory, type Inventory } from '../api'
import './product.css'

// Codes bought in current browser, just for UI purposes.
const TICKETS_KEY = 'golden-ticket-codes'

/**
 * Read the codes from the local storage
 * @returns The codes from the local storage
 */
function readSavedTickets(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(TICKETS_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

type Notice = { kind: 'success' | 'soldout' | 'error'; text: string }

export function ProductPage() {
  const [item, setItem] = useState<Inventory | null>(null)
  const [tickets, setTickets] = useState<string[]>(readSavedTickets)
  const [buying, setBuying] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [offline, setOffline] = useState(false)

  // Drop a poll that comes back after a newer read, or after a buy.
  const freshness = useRef(0)
  const buyingRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const token = ++freshness.current
      try {
        const data = await getInventory()
        if (cancelled || token !== freshness.current) return
        setItem(data)
        setOffline(false)
      } catch {
        if (cancelled || token !== freshness.current) return
        setOffline(true)
      }
    }

    void load()
    const timer = window.setInterval(load, 2000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  /**
   * Buy a ticket
   */
  async function onBuy() {
    if (buyingRef.current || !item || item.remaining <= 0) return

    buyingRef.current = true
    setBuying(true)
    setNotice(null)

    try {
      const result = await buyTicket(item.id)
      freshness.current += 1
      setItem({ ...item, remaining: result.remaining })
      if (result.ok) {
        const next = [...tickets, result.orderNumber]
        setTickets(next)
        saveTickets(next)
        setNotice({ kind: 'success', text: `You got a ticket: ${result.orderNumber}` })
      } else {
        setNotice({ kind: 'soldout', text: 'Sorry, someone got the last one.' })
      }
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Something went wrong. Try again.',
      })
    } finally {
      buyingRef.current = false
      setBuying(false)
    }
  }

  /**
 * Save the codes to the local storage
 * @param codes - The codes to save to the local storage
 */
  function saveTickets(codes: string[]) {
    localStorage.setItem(TICKETS_KEY, JSON.stringify(codes))
  }

  if (!item) {
    return (
      <div className="page">
        <header className="bar">
          <span>Golden Ticket</span>
        </header>
        <main className="center">
          {offline ? (
            <p className="notice error">Can’t reach the server. Trying again…</p>
          ) : (
            <p className="muted">
              <span className="spinner" aria-hidden="true" /> Loading…
            </p>
          )}
        </main>
      </div>
    )
  }

  const soldOut = item.remaining === 0
  const percentLeft = (item.remaining / item.total) * 100

  // If nothing happened on this click yet, still tell people it's sold out.
  const shown: Notice | null =
    notice ?? (soldOut ? { kind: 'soldout', text: 'Sold out. All passes are gone.' } : null)

  return (
    <div className="page">
      <header className="bar">
        <span>Golden Ticket</span>
        <span className="muted">{offline ? 'Reconnecting…' : 'Live'}</span>
      </header>

      <main className="center">
        <section className="card">
          <p className="label">{item.venue}</p>
          <h1>{item.name}</h1>
          <p className="price">${item.price}</p>

          <div className="stock">
            <p>
              <strong>{item.remaining}</strong> of {item.total} left
            </p>
            <div className="meter">
              <div style={{ width: `${percentLeft}%` }} />
            </div>
          </div>

          {offline && (
            <p className="notice error">Lost connection. The count may be out of date.</p>
          )}

          <button type="button" onClick={onBuy} disabled={buying || soldOut}>
            {buying && <span className="spinner" aria-hidden="true" />}
            {buying ? 'Buying…' : soldOut ? 'Sold out' : 'Buy Now'}
          </button>

          {shown && (
            <p className={`notice ${shown.kind}`} aria-live="polite">
              {shown.text}
            </p>
          )}

          {tickets.length > 0 && (
            <div className="tickets">
              <p className="muted">
                Your tickets ({tickets.length})
              </p>
              <ul>
                {tickets.map((code) => (
                  <li key={code}>{code}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>

      <footer className="foot muted">Limited Edition</footer>
    </div>
  )
}
