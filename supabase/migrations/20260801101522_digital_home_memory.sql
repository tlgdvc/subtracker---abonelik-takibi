create schema if not exists private;

create type public.household_role as enum ('owner', 'editor', 'viewer');
create type public.billing_cycle as enum ('weekly', 'monthly', 'quarterly', 'yearly');

create table public.households (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null default 'home' check (kind in ('home', 'office', 'summer-house', 'other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.household_role not null,
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

create function private.add_household_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.household_members (household_id, user_id, role)
  values (new.id, new.owner_user_id, 'owner');
  return new;
end;
$$;
revoke all on function private.add_household_owner_membership() from public;
create trigger add_household_owner_membership
after insert on public.households for each row
execute function private.add_household_owner_membership();

create function private.is_household_member(target_household_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.household_members
    where household_id = target_household_id and user_id = (select auth.uid())
  );
$$;
create function private.can_edit_household(target_household_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.household_members
    where household_id = target_household_id
      and user_id = (select auth.uid()) and role in ('owner', 'editor')
  );
$$;
create function private.is_household_owner(target_household_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.households
    where id = target_household_id and owner_user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_household_member(uuid) from public;
revoke all on function private.can_edit_household(uuid) from public;
revoke all on function private.is_household_owner(uuid) from public;
grant execute on function private.is_household_member(uuid), private.can_edit_household(uuid), private.is_household_owner(uuid) to authenticated;
grant usage on schema private to authenticated;

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  category text not null,
  brand text, model text, room text,
  purchase_date date,
  purchase_price numeric(14,2) check (purchase_price >= 0),
  currency text not null default 'TRY' check (currency in ('TRY', 'USD', 'EUR')),
  warranty_end_date date,
  serial_number text,
  status text not null default 'active' check (status in ('active', 'service', 'stored', 'sold')),
  note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.assets add constraint assets_id_household_unique unique (id, household_id);
create table public.asset_documents (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  kind text not null check (kind in ('receipt', 'warranty', 'manual', 'service', 'photo', 'other')),
  file_name text not null, storage_path text not null unique,
  mime_type text not null, size_bytes bigint not null check (size_bytes between 1 and 10485760),
  extraction_status text not null default 'not_requested' check (extraction_status in ('not_requested','pending','needs_review','confirmed','failed')),
  extracted_fields jsonb check (extracted_fields is null or jsonb_typeof(extracted_fields) = 'object'),
  extraction_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint asset_documents_asset_household_fk
    foreign key (asset_id, household_id) references public.assets(id, household_id) on update cascade on delete cascade
);
create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(), asset_id uuid not null,
  household_id uuid not null references public.households(id) on delete cascade,
  title text not null, performed_on date not null, next_due_on date,
  cost numeric(14,2) check (cost >= 0), currency text not null default 'TRY' check (currency in ('TRY','USD','EUR')),
  note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint maintenance_asset_household_fk
    foreign key (asset_id, household_id) references public.assets(id, household_id) on update cascade on delete cascade
);
create table public.bills (
  id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
  name text not null, category text not null, amount numeric(14,2) not null check (amount >= 0),
  currency text not null check (currency in ('TRY','USD','EUR')), due_date date not null,
  recurring boolean not null default false, is_paid boolean not null default false,
  last_paid_at timestamptz, note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.payment_records (
  id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
  bill_id uuid references public.bills(id) on delete set null, bill_name text not null,
  amount numeric(14,2) not null check (amount >= 0), currency text not null check (currency in ('TRY','USD','EUR')),
  due_date date not null, paid_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(), household_id uuid not null references public.households(id) on delete cascade,
  service_name text not null, price numeric(14,2) not null check (price >= 0), currency text not null check (currency in ('TRY','USD','EUR')),
  category text not null, billing_cycle public.billing_cycle not null, next_payment_date date not null,
  active boolean not null default true, note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.reminder_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  enabled boolean not null default true,
  payment_days_before smallint not null default 7 check (payment_days_before between 0 and 365),
  warranty_days_before smallint not null default 60 check (warranty_days_before between 0 and 365),
  maintenance_days_before smallint not null default 30 check (maintenance_days_before between 0 and 365),
  timezone text not null default 'Europe/Istanbul', updated_at timestamptz not null default now(),
  primary key (user_id, household_id)
);
create table public.notification_deliveries (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  event_key text not null, channel text not null check (channel in ('in_app','email','push')),
  scheduled_for timestamptz not null, delivered_at timestamptz, failed_at timestamptz,
  created_at timestamptz not null default now(), unique (user_id, event_key, channel, scheduled_for)
);

create index household_members_user_household_idx on public.household_members(user_id, household_id);
create index households_owner_idx on public.households(owner_user_id);
create index assets_household_created_idx on public.assets(household_id, created_at desc);
create index asset_documents_asset_household_idx on public.asset_documents(asset_id, household_id);
create index asset_documents_household_idx on public.asset_documents(household_id);
create index maintenance_asset_household_idx on public.maintenance_records(asset_id, household_id);
create index maintenance_household_idx on public.maintenance_records(household_id);
create index bills_household_due_unpaid_idx on public.bills(household_id, due_date) where is_paid = false;
create index subscriptions_household_next_active_idx on public.subscriptions(household_id, next_payment_date) where active = true;
create index maintenance_asset_next_idx on public.maintenance_records(asset_id, next_due_on) where next_due_on is not null;
create index payment_records_household_paid_idx on public.payment_records(household_id, paid_at desc);
create index payment_records_bill_idx on public.payment_records(bill_id) where bill_id is not null;
create index reminder_preferences_household_idx on public.reminder_preferences(household_id);
create index notification_deliveries_household_idx on public.notification_deliveries(household_id);

create function private.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
do $$ declare table_name text; begin
  foreach table_name in array array['households','assets','maintenance_records','bills','subscriptions','reminder_preferences'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()', table_name);
  end loop;
end $$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.assets enable row level security;
alter table public.asset_documents enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.bills enable row level security;
alter table public.payment_records enable row level security;
alter table public.subscriptions enable row level security;
alter table public.reminder_preferences enable row level security;
alter table public.notification_deliveries enable row level security;

create policy households_select on public.households for select to authenticated using (owner_user_id = (select auth.uid()) or private.is_household_member(id));
create policy households_insert on public.households for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy households_update on public.households for update to authenticated using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
create policy households_delete on public.households for delete to authenticated using (owner_user_id = (select auth.uid()));
create policy members_select on public.household_members for select to authenticated using (private.is_household_member(household_id) or private.is_household_owner(household_id));
create policy members_insert on public.household_members for insert to authenticated with check (private.is_household_owner(household_id));
create policy members_update on public.household_members for update to authenticated using (private.is_household_owner(household_id)) with check (private.is_household_owner(household_id));
create policy members_delete on public.household_members for delete to authenticated using (private.is_household_owner(household_id));

do $$ declare table_name text; begin
  foreach table_name in array array['assets','asset_documents','maintenance_records','bills','payment_records','subscriptions'] loop
    execute format('create policy %I on public.%I for select to authenticated using (private.is_household_member(household_id))', table_name || '_select', table_name);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.can_edit_household(household_id))', table_name || '_insert', table_name);
    execute format('create policy %I on public.%I for update to authenticated using (private.can_edit_household(household_id)) with check (private.can_edit_household(household_id))', table_name || '_update', table_name);
    execute format('create policy %I on public.%I for delete to authenticated using (private.can_edit_household(household_id))', table_name || '_delete', table_name);
  end loop;
end $$;
create policy preferences_select on public.reminder_preferences for select to authenticated using (user_id = (select auth.uid()) and private.is_household_member(household_id));
create policy preferences_insert on public.reminder_preferences for insert to authenticated with check (user_id = (select auth.uid()) and private.is_household_member(household_id));
create policy preferences_update on public.reminder_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_household_member(household_id));
create policy preferences_delete on public.reminder_preferences for delete to authenticated using (user_id = (select auth.uid()));
create policy deliveries_select on public.notification_deliveries for select to authenticated using (user_id = (select auth.uid()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
