-- Run this entire script in Supabase: SQL Editor > New query > Run.
-- Each signed-in user can access only their own rows.

create extension if not exists pgcrypto;

create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  phone text default '',
  village text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  type text not null check (type in ('income','expense','investment')),
  transaction_date date not null default current_date,
  crop text not null,
  category text not null default 'Other',
  amount numeric(14,2) not null check (amount > 0),
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.land_parcels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  name text not null,
  area numeric(12,3) not null check (area > 0),
  unit text not null check (unit in ('acres','cents','hectares')),
  crop text not null,
  created_at timestamptz not null default now()
);

create index if not exists farmers_owner_idx on public.farmers(owner_id);
create index if not exists transactions_owner_date_idx on public.transactions(owner_id, transaction_date desc);
create index if not exists transactions_farmer_idx on public.transactions(farmer_id);
create index if not exists land_owner_idx on public.land_parcels(owner_id);

alter table public.farmers enable row level security;
alter table public.transactions enable row level security;
alter table public.land_parcels enable row level security;

drop policy if exists "farmers_select_own" on public.farmers;
drop policy if exists "farmers_insert_own" on public.farmers;
drop policy if exists "farmers_update_own" on public.farmers;
drop policy if exists "farmers_delete_own" on public.farmers;
create policy "farmers_select_own" on public.farmers for select to authenticated using (owner_id = auth.uid());
create policy "farmers_insert_own" on public.farmers for insert to authenticated with check (owner_id = auth.uid());
create policy "farmers_update_own" on public.farmers for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "farmers_delete_own" on public.farmers for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "transactions_select_own" on public.transactions;
drop policy if exists "transactions_insert_own" on public.transactions;
drop policy if exists "transactions_update_own" on public.transactions;
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_select_own" on public.transactions for select to authenticated using (owner_id = auth.uid());
create policy "transactions_insert_own" on public.transactions for insert to authenticated with check (owner_id = auth.uid() and exists (select 1 from public.farmers f where f.id = farmer_id and f.owner_id = auth.uid()));
create policy "transactions_update_own" on public.transactions for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid() and exists (select 1 from public.farmers f where f.id = farmer_id and f.owner_id = auth.uid()));
create policy "transactions_delete_own" on public.transactions for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "land_select_own" on public.land_parcels;
drop policy if exists "land_insert_own" on public.land_parcels;
drop policy if exists "land_update_own" on public.land_parcels;
drop policy if exists "land_delete_own" on public.land_parcels;
create policy "land_select_own" on public.land_parcels for select to authenticated using (owner_id = auth.uid());
create policy "land_insert_own" on public.land_parcels for insert to authenticated with check (owner_id = auth.uid() and exists (select 1 from public.farmers f where f.id = farmer_id and f.owner_id = auth.uid()));
create policy "land_update_own" on public.land_parcels for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid() and exists (select 1 from public.farmers f where f.id = farmer_id and f.owner_id = auth.uid()));
create policy "land_delete_own" on public.land_parcels for delete to authenticated using (owner_id = auth.uid());

-- Automatically attach the authenticated user's id to new rows.
create or replace function public.set_owner_id()
returns trigger language plpgsql security invoker as $$
begin
  new.owner_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists farmers_set_owner on public.farmers;
create trigger farmers_set_owner before insert on public.farmers for each row execute function public.set_owner_id();
drop trigger if exists transactions_set_owner on public.transactions;
create trigger transactions_set_owner before insert on public.transactions for each row execute function public.set_owner_id();
drop trigger if exists land_set_owner on public.land_parcels;
create trigger land_set_owner before insert on public.land_parcels for each row execute function public.set_owner_id();
