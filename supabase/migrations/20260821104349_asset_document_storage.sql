create function private.storage_household_id(object_name text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return split_part(object_name, '/', 1)::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;
revoke all on function private.storage_household_id(text) from public;
grant execute on function private.storage_household_id(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asset-documents', 'asset-documents', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy asset_docs_storage_select on storage.objects
for select to authenticated
using (bucket_id = 'asset-documents' and private.is_household_member(private.storage_household_id(name)));
create policy asset_docs_storage_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'asset-documents' and private.can_edit_household(private.storage_household_id(name)));
create policy asset_docs_storage_update on storage.objects
for update to authenticated
using (bucket_id = 'asset-documents' and private.can_edit_household(private.storage_household_id(name)))
with check (bucket_id = 'asset-documents' and private.can_edit_household(private.storage_household_id(name)));
create policy asset_docs_storage_delete on storage.objects
for delete to authenticated
using (bucket_id = 'asset-documents' and private.can_edit_household(private.storage_household_id(name)));
