create or replace function public.prevent_profile_identity_change()
returns trigger language plpgsql set search_path = public
as $$
begin
  if new.id <> old.id or new.organization_id <> old.organization_id then
    raise exception 'Profile identity and organization cannot be changed';
  end if;
  return new;
end;
$$;

create trigger profiles_identity_immutable
before update on public.profiles
for each row execute function public.prevent_profile_identity_change();

drop policy if exists "members create inventory transactions" on public.inventory_transactions;

create or replace function public.adjust_inventory_stock(
  p_item_id uuid, p_quantity numeric, p_type public.inventory_transaction_type, p_note text default ''
) returns public.inventory_items
language plpgsql security definer set search_path = public
as $$
declare v_item public.inventory_items;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_quantity = 0 then raise exception 'Quantity must not be zero'; end if;
  select * into v_item from public.inventory_items where id = p_item_id and organization_id = public.current_organization_id() for update;
  if not found then raise exception 'Inventory item not found in this workspace'; end if;
  if v_item.available_quantity + p_quantity < 0 then raise exception 'Stock cannot become negative'; end if;
  update public.inventory_items set available_quantity = available_quantity + p_quantity where id = p_item_id returning * into v_item;
  insert into public.inventory_transactions (organization_id, inventory_item_id, transaction_type, quantity, unit_cost, note, created_by)
  values (v_item.organization_id, p_item_id, p_type, p_quantity, v_item.unit_cost, coalesce(p_note, ''), auth.uid());
  return v_item;
end;
$$;

revoke all on function public.adjust_inventory_stock(uuid, numeric, public.inventory_transaction_type, text) from public, anon;
grant execute on function public.adjust_inventory_stock(uuid, numeric, public.inventory_transaction_type, text) to authenticated;
