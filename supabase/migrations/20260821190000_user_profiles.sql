create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 2 and 100),
  preferred_language text not null default 'tr' check (preferred_language in ('tr', 'en', 'es')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
for select to authenticated using (user_id = (select auth.uid()));

create policy profiles_insert_own on public.profiles
for insert to authenticated with check (user_id = (select auth.uid()));

create policy profiles_update_own on public.profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy profiles_delete_own on public.profiles
for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.profiles to authenticated;
revoke all on public.profiles from anon;

create trigger set_profiles_updated_at
before update on public.profiles for each row
execute function private.set_updated_at();

create function private.create_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, full_name, preferred_language)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    case
      when new.raw_user_meta_data ->> 'preferred_language' in ('tr', 'en', 'es')
        then new.raw_user_meta_data ->> 'preferred_language'
      else 'tr'
    end
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function private.create_user_profile() from public, anon, authenticated;

create trigger create_user_profile_after_signup
after insert on auth.users for each row
execute function private.create_user_profile();

insert into public.profiles (user_id, full_name, preferred_language)
select
  id,
  nullif(trim(raw_user_meta_data ->> 'full_name'), ''),
  case
    when raw_user_meta_data ->> 'preferred_language' in ('tr', 'en', 'es')
      then raw_user_meta_data ->> 'preferred_language'
    else 'tr'
  end
from auth.users
on conflict (user_id) do nothing;
