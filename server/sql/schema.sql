CREATE TABLE IF NOT EXISTS inventory (     
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  venue text NOT NULL,
  price integer NOT NULL,
  currency text NOT NULL,
  remaining integer NOT NULL,
  total integer NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT inventory_remaining_nonnegative CHECK (remaining >= 0),
  CONSTRAINT inventory_remaining_within_total CHECK (remaining <= total)
);


CREATE TABLE IF NOT EXISTS orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    inventory_id UUID NOT NULL,
    code text NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT orders_inventory_id_fk
        FOREIGN KEY (inventory_id)
        REFERENCES inventory(id)
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS code text;

insert into inventory (id, name, venue, price, currency, remaining, total)
values ('f47ac10b-58cc-4372-a567-0e02b2c3d479', 'Doomsday Free Pass', 'Room 11', 45, 'USD', 100, 100) on conflict do nothing;

-- rV*-jVigPr7aKcq