alter table public.asset_documents drop constraint asset_documents_asset_household_fk;
alter table public.asset_documents add constraint asset_documents_asset_household_fk
  foreign key (asset_id, household_id)
  references public.assets(id, household_id)
  on update cascade on delete cascade;

alter table public.maintenance_records drop constraint maintenance_asset_household_fk;
alter table public.maintenance_records add constraint maintenance_asset_household_fk
  foreign key (asset_id, household_id)
  references public.assets(id, household_id)
  on update cascade on delete cascade;
