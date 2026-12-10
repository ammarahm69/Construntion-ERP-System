create or replace function public.has_workspace_role(p_roles public.workspace_role[])
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any(p_roles));
$$;

drop policy if exists "members create projects" on public.projects;
drop policy if exists "members update projects" on public.projects;
create policy "project managers create projects" on public.projects for insert to authenticated
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager']::public.workspace_role[]));
create policy "project managers update projects" on public.projects for update to authenticated
  using (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager']::public.workspace_role[]))
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager']::public.workspace_role[]));

drop policy if exists "members create tasks" on public.tasks;
drop policy if exists "members update tasks" on public.tasks;
create policy "site team create tasks" on public.tasks for insert to authenticated
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]));
create policy "site team update tasks" on public.tasks for update to authenticated
  using (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]))
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]));

drop policy if exists "members create inventory" on public.inventory_items;
drop policy if exists "members update inventory" on public.inventory_items;
create policy "site team create inventory" on public.inventory_items for insert to authenticated
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]));
create policy "site team update inventory" on public.inventory_items for update to authenticated
  using (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]))
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]));

drop policy if exists "members create expenses" on public.expenses;
drop policy if exists "members update expenses" on public.expenses;
create policy "finance team create expenses" on public.expenses for insert to authenticated
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','accountant']::public.workspace_role[]));
create policy "finance team update expenses" on public.expenses for update to authenticated
  using (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','accountant']::public.workspace_role[]))
  with check (organization_id = public.current_organization_id() and public.has_workspace_role(array['admin','project_manager','accountant']::public.workspace_role[]));

create or replace function public.adjust_inventory_stock(
  p_item_id uuid, p_quantity numeric, p_type public.inventory_transaction_type, p_note text default ''
) returns public.inventory_items
language plpgsql security definer set search_path = public
as $$
declare v_item public.inventory_items;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.has_workspace_role(array['admin','project_manager','site_supervisor']::public.workspace_role[]) then raise exception 'Your role cannot adjust inventory stock'; end if;
  if p_quantity = 0 then raise exception 'Quantity must not be zero'; end if;
  if p_type = 'purchase' and p_quantity < 0 then raise exception 'Purchase quantities must be positive'; end if;
  if p_type = 'usage' and p_quantity > 0 then raise exception 'Usage quantities must be negative'; end if;
  select * into v_item from public.inventory_items where id = p_item_id and organization_id = public.current_organization_id() for update;
  if not found then raise exception 'Inventory item not found in this workspace'; end if;
  if v_item.available_quantity + p_quantity < 0 then raise exception 'Stock cannot become negative'; end if;
  update public.inventory_items set available_quantity = available_quantity + p_quantity where id = p_item_id returning * into v_item;
  insert into public.inventory_transactions (organization_id, inventory_item_id, transaction_type, quantity, unit_cost, note, created_by)
  values (v_item.organization_id, p_item_id, p_type, p_quantity, v_item.unit_cost, coalesce(p_note, ''), auth.uid());
  return v_item;
end;
$$;

revoke all on function public.has_workspace_role(public.workspace_role[]) from public, anon;
grant execute on function public.has_workspace_role(public.workspace_role[]) to authenticated;
revoke all on function public.adjust_inventory_stock(uuid, numeric, public.inventory_transaction_type, text) from public, anon;
grant execute on function public.adjust_inventory_stock(uuid, numeric, public.inventory_transaction_type, text) to authenticated;
