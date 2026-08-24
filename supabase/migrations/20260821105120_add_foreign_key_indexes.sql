create index households_owner_idx on public.households(owner_user_id);
create index asset_documents_asset_household_idx on public.asset_documents(asset_id, household_id);
create index asset_documents_household_idx on public.asset_documents(household_id);
create index maintenance_asset_household_idx on public.maintenance_records(asset_id, household_id);
create index maintenance_household_idx on public.maintenance_records(household_id);
create index payment_records_bill_idx on public.payment_records(bill_id) where bill_id is not null;
create index reminder_preferences_household_idx on public.reminder_preferences(household_id);
create index notification_deliveries_household_idx on public.notification_deliveries(household_id);
