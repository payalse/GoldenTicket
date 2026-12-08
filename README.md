# Golden Ticket

A small ticket drop. There are 100 passes, one Buy Now button, and the server never sells more than 100, even when lots of people click at the same time.

check the flow.drawio.png file at the root folder for Flow Diagram

- `client/` – React + Vite page
- `server/` – Node, Express and TypeScript API
- Database – PostgreSQL on Supabase

## Running it

I used a free Supabase project becuase it is already hosted and hence can be run on any syatem for testing

### 1. Database

You don't need to create any tables. The server runs `server/sql/schema.sql` when it starts, which creates the tables and adds the 100 passes, I have already run it once so it is already created but if not then it will create once.

you need Node 20.19+ to run the application (use NVM if you do not want to switch the npm versions)
### 2. Server

```bash
cd server
npm install
npm run start
```

### 3. Client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

## API

`GET /inventory` returns `200` Returns the item and how many are left.
`POST /order` returns `200` with an order code like `R11-001`, or `409` if it's sold out.

## How it avoids overselling

The buy is a single SQL statement:

```sql
UPDATE inventory
   SET remaining = remaining - 1
 WHERE id = $1
   AND remaining > 0
RETURNING remaining, total;
```

Postgres locks the row while it updates it. If two people buy the last pass at the same moment, the second update waits for the first. It then checks `remaining > 0` again, finds 0, and updates nothing. Nothing updated means sold out, so the server returns 409.

The update and the order insert run in one transaction, so either both happen or neither does.

The count never goes through a JavaScript variable, so this still works with more than one server running.

## The page

- Refreshes the count every 2 seconds, to get the lastest remaining count
- Disables the button while a buy is in progress, so a double click can't send two requests.
- Uses the count the server returns, and never subtracts 1 on its own.
- Shows loading, success, sold out and error states.
- Keeps the codes you bought in `localStorage`, so they're still there after a refresh.

## What I'd change for a lot more traffic

All buys go through one database row, so with a huge number of users the requests would queue on that row. I'd put buy requests on a queue and process them with a few workers. I'd also replace the 2-second polling with something pushed from the server like a weboscket.

I would also change the localstorage stategoy with DB one with userID so that it will be real time an dmore optimised.

