-- Run this in your Supabase SQL Editor to enable live cloud storage for /admin

create table if not exists waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  whatsapp text default '',
  instagram text default '',
  tiktok text default '',
  newsletter boolean default false,
  whatsapp_group boolean default false,
  created_at timestamptz default now()
);

create table if not exists host_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,
  venue text not null,
  status text default 'pending',
  created_at timestamptz default now()
);

alter table waitlist enable row level security;
alter table host_applications enable row level security;

create policy "Anyone can join waitlist" on waitlist for insert with check (true);
create policy "Anyone can read waitlist" on waitlist for select using (true);

create policy "Anyone can apply as host" on host_applications for insert with check (true);
create policy "Anyone can read host apps" on host_applications for select using (true);
create policy "Anyone can update host status" on host_applications for update using (true);
