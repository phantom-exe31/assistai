-- Supabase: SQL Editor -> New query -> paste -> Run.
-- Row Level Security is ON with no policies: the browser (anon key) can read and write nothing.
-- Only the server, using the service_role key (kept secret, server-side only), can access these tables.
create table kb_entries (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('faq', 'doc')),
  title text not null,
  content text not null,
  updated_at timestamptz not null default now()
);
create table conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  escalated boolean not null default false,
  contact jsonb,
  messages jsonb not null default '[]'::jsonb
);
alter table kb_entries enable row level security;
alter table conversations enable row level security;

insert into kb_entries (type, title, content) values
 ('faq', 'Opening hours', 'We are open Monday to Friday 08:00 to 17:00 and Saturday 09:00 to 13:00. We are closed on Sundays and public holidays.'),
 ('faq', 'Delivery', 'We deliver within the city in 1 to 2 working days. Delivery costs $3 for orders under $50 and is free above that.'),
 ('faq', 'Returns and refunds', 'Unused items can be returned within 7 days with the receipt. Refunds go back to the original payment method within 5 working days.'),
 ('faq', 'Payment methods', 'We accept cash, mobile money and card. Payment is collected on delivery or in store.'),
 ('doc', 'Contact details', 'This is a demo company. Real contact details would be listed here, such as a phone number, WhatsApp number, email address and physical address.');
