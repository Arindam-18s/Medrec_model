create table if not exists products (
  id          bigint generated always as identity primary key,
  name        text not null,
  category    text not null,
  price       numeric(10,2) not null,
  stock       int not null default 0,
  rx_required boolean not null default false
);

create table if not exists orders (
  id         bigint generated always as identity primary key,
  user_id    text not null,
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  order_id   bigint references orders(id) on delete cascade,
  product_id bigint references products(id),
  qty        int not null default 1,
  primary key (order_id, product_id)
);

create table if not exists product_recs (
  product_id     bigint references products(id) on delete cascade,
  rec_product_id bigint references products(id) on delete cascade,
  score          real not null,
  source         text not null,
  rank           int not null,
  primary key (product_id, rec_product_id)
);

create index if not exists idx_recs_product_rank on product_recs (product_id, rank);
create index if not exists idx_order_items_product on order_items (product_id);

-- seed a few products so you can test immediately
insert into products (name, category, price, stock, rx_required) values
  ('Digital Thermometer',      'Devices',   299.00, 40, false),
  ('Paracetamol 650mg',        'Fever',      32.00, 200, false),
  ('Cough Syrup 100ml',        'Cough',     118.00, 80, false),
  ('ORS Sachets (pack of 10)', 'Hydration',  45.00, 150, false),
  ('Vapor Rub 50ml',           'Cold',      135.00, 90, false),
  ('Pulse Oximeter',           'Devices',   899.00, 25, false),
  ('Antiseptic Liquid 500ml',  'First Aid', 210.00, 60, false),
  ('Bandage Roll 5m',          'First Aid',  42.00, 120, false);

-- synthetic orders so co-purchase has signal
insert into orders (user_id) select 'demo-user-' || g from generate_series(1, 30) g;
insert into order_items (order_id, product_id)
select o.id, p.id
from orders o
join products p on (
  (o.id % 3 = 0 and p.name in ('Digital Thermometer','Paracetamol 650mg','ORS Sachets (pack of 10)'))
  or (o.id % 3 = 1 and p.name in ('Cough Syrup 100ml','Vapor Rub 50ml'))
  or (o.id % 3 = 2 and p.name in ('Antiseptic Liquid 500ml','Bandage Roll 5m','Pulse Oximeter'))
)
on conflict do nothing;