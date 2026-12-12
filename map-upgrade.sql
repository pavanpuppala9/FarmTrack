-- FarmTrack map upgrade: run once in Supabase SQL Editor.
-- Adds optional field-boundary coordinates and a normalized area value.
-- Existing farmer, transaction, land records and RLS policies are preserved.

alter table public.land_parcels
  add column if not exists boundary jsonb,
  add column if not exists area_sqm numeric(16,2);

-- Backfill area_sqm for existing land records.
update public.land_parcels
set area_sqm = case unit
  when 'acres' then area * 4046.8564224
  when 'cents' then area * 40.468564224
  when 'hectares' then area * 10000
  else null
end
where area_sqm is null;
