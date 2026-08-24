create function public.move_household_records(source_household_id uuid, target_household_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if source_household_id = target_household_id then
    raise exception 'source_and_target_must_differ';
  end if;

  update public.assets set household_id = target_household_id where household_id = source_household_id;
  update public.bills set household_id = target_household_id where household_id = source_household_id;
  update public.subscriptions set household_id = target_household_id where household_id = source_household_id;
  update public.payment_records set household_id = target_household_id where household_id = source_household_id;
  delete from public.households where id = source_household_id;

  if not found then
    raise exception 'household_not_deleted';
  end if;
end;
$$;

revoke all on function public.move_household_records(uuid, uuid) from public;
revoke all on function public.move_household_records(uuid, uuid) from anon;
grant execute on function public.move_household_records(uuid, uuid) to authenticated;

create function public.settle_bill(
  target_bill_id uuid,
  target_payment_id uuid,
  target_paid_at timestamptz,
  target_next_due_date date,
  target_next_paid_state boolean
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target_bill public.bills%rowtype;
begin
  select * into target_bill
  from public.bills
  where id = target_bill_id
  for update;

  if not found then
    raise exception 'bill_not_found';
  end if;

  if target_bill.is_paid then
    update public.bills
    set is_paid = false, last_paid_at = null
    where id = target_bill_id;
    return;
  end if;

  insert into public.payment_records (
    id, household_id, bill_id, bill_name, amount, currency, due_date, paid_at
  ) values (
    target_payment_id, target_bill.household_id, target_bill.id, target_bill.name,
    target_bill.amount, target_bill.currency, target_bill.due_date, target_paid_at
  );

  update public.bills
  set due_date = target_next_due_date,
      is_paid = target_next_paid_state,
      last_paid_at = target_paid_at
  where id = target_bill_id;
end;
$$;

revoke all on function public.settle_bill(uuid, uuid, timestamptz, date, boolean) from public;
revoke all on function public.settle_bill(uuid, uuid, timestamptz, date, boolean) from anon;
grant execute on function public.settle_bill(uuid, uuid, timestamptz, date, boolean) to authenticated;
