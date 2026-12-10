create extension if not exists pgcrypto;

create type public.workspace_role as enum ('admin', 'project_manager', 'accountant', 'site_supervisor');
create type public.project_status as enum ('planning', 'active', 'on_hold', 'completed');
create type public.task_status as enum ('todo', 'in_progress', 'review', 'completed');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.expense_category as enum ('materials', 'labour', 'equipment', 'transportation', 'utilities', 'other');
create type public.payment_status as enum ('paid', 'pending', 'overdue');
create type public.inventory_transaction_type as enum ('purchase', 'adjustment', 'usage');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null,
  email text not null,
  role public.workspace_role not null default 'project_manager',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  code text not null,
  description text not null default '',
  location text not null default '',
  client_name text not null default '',
  start_date date,
  expected_completion_date date,
  total_budget numeric(14,2) not null default 0 check (total_budget >= 0),
  project_manager_id uuid references public.profiles(id) on delete set null,
  status public.project_status not null default 'planning',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text not null default '',
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assigned_to uuid references public.profiles(id) on delete set null,
  due_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  sku text not null,
  category text not null,
  unit text not null default 'unit',
  available_quantity numeric(14,3) not null default 0 check (available_quantity >= 0),
  minimum_stock numeric(14,3) not null default 0 check (minimum_stock >= 0),
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  supplier text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, sku)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  category public.expense_category not null default 'other',
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null default current_date,
  vendor text not null default '',
  payment_status public.payment_status not null default 'pending',
  description text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null default '',
  job_title text not null default '',
  department text not null default '',
  role public.workspace_role not null default 'site_supervisor',
  user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);

create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete cascade,
  transaction_type public.inventory_transaction_type not null,
  quantity numeric(14,3) not null check (quantity <> 0),
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index projects_org_status_idx on public.projects (organization_id, status);
create index projects_org_deadline_idx on public.projects (organization_id, expected_completion_date);
create index tasks_org_project_status_idx on public.tasks (organization_id, project_id, status);
create index tasks_org_due_idx on public.tasks (organization_id, due_date);
create index inventory_org_name_idx on public.inventory_items (organization_id, name);
create index expenses_org_date_idx on public.expenses (organization_id, expense_date desc);
create index expenses_org_project_idx on public.expenses (organization_id, project_id);
create index inventory_transactions_org_item_idx on public.inventory_transactions (organization_id, inventory_item_id, created_at desc);
create index activity_logs_org_date_idx on public.activity_logs (organization_id, created_at desc);

create or replace function public.current_organization_id()
returns uuid language sql stable security definer set search_path = public
as $$ select organization_id from public.profiles where id = auth.uid() limit 1 $$;

create or replace function public.is_workspace_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger inventory_items_updated_at before update on public.inventory_items for each row execute function public.set_updated_at();
create trigger expenses_updated_at before update on public.expenses for each row execute function public.set_updated_at();
create trigger team_members_updated_at before update on public.team_members for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.inventory_items enable row level security;
alter table public.expenses enable row level security;
alter table public.team_members enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.activity_logs enable row level security;

create policy "organization members read workspace" on public.organizations for select to authenticated using (id = public.current_organization_id() or created_by = auth.uid());
create policy "authenticated user creates own organization" on public.organizations for insert to authenticated with check (created_by = auth.uid());
create policy "admins update organization" on public.organizations for update to authenticated using (id = public.current_organization_id() and public.is_workspace_admin()) with check (id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read profiles" on public.profiles for select to authenticated using (id = auth.uid() or organization_id = public.current_organization_id());
create policy "user bootstraps own admin profile" on public.profiles for insert to authenticated with check (id = auth.uid() and role = 'admin' and exists (select 1 from public.organizations o where o.id = organization_id and o.created_by = auth.uid()) or id = auth.uid() and organization_id = public.current_organization_id() and public.is_workspace_admin());
create policy "admins update profiles" on public.profiles for update to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin()) with check (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read projects" on public.projects for select to authenticated using (organization_id = public.current_organization_id());
create policy "members create projects" on public.projects for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "members update projects" on public.projects for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "admins delete projects" on public.projects for delete to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read tasks" on public.tasks for select to authenticated using (organization_id = public.current_organization_id());
create policy "members create tasks" on public.tasks for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "members update tasks" on public.tasks for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "admins delete tasks" on public.tasks for delete to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read inventory" on public.inventory_items for select to authenticated using (organization_id = public.current_organization_id());
create policy "members create inventory" on public.inventory_items for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "members update inventory" on public.inventory_items for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "admins delete inventory" on public.inventory_items for delete to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read expenses" on public.expenses for select to authenticated using (organization_id = public.current_organization_id());
create policy "members create expenses" on public.expenses for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "members update expenses" on public.expenses for update to authenticated using (organization_id = public.current_organization_id()) with check (organization_id = public.current_organization_id());
create policy "admins delete expenses" on public.expenses for delete to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read team" on public.team_members for select to authenticated using (organization_id = public.current_organization_id());
create policy "admins create team" on public.team_members for insert to authenticated with check (organization_id = public.current_organization_id() and public.is_workspace_admin());
create policy "admins update team" on public.team_members for update to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin()) with check (organization_id = public.current_organization_id() and public.is_workspace_admin());
create policy "admins delete team" on public.team_members for delete to authenticated using (organization_id = public.current_organization_id() and public.is_workspace_admin());

create policy "members read inventory transactions" on public.inventory_transactions for select to authenticated using (organization_id = public.current_organization_id());
create policy "members create inventory transactions" on public.inventory_transactions for insert to authenticated with check (organization_id = public.current_organization_id() and exists (select 1 from public.inventory_items i where i.id = inventory_item_id and i.organization_id = public.current_organization_id()));
create policy "members read activity" on public.activity_logs for select to authenticated using (organization_id = public.current_organization_id());
create policy "members add activity" on public.activity_logs for insert to authenticated with check (organization_id = public.current_organization_id() and actor_id = auth.uid());

create or replace function public.adjust_inventory_stock(
  p_item_id uuid, p_quantity numeric, p_type public.inventory_transaction_type, p_note text default ''
) returns public.inventory_items language plpgsql security invoker set search_path = public
as $$
declare v_item public.inventory_items;
begin
  if p_quantity = 0 then raise exception 'Quantity must not be zero'; end if;
  select * into v_item from public.inventory_items where id = p_item_id and organization_id = public.current_organization_id() for update;
  if not found then raise exception 'Inventory item not found in this workspace'; end if;
  if v_item.available_quantity + p_quantity < 0 then raise exception 'Stock cannot become negative'; end if;
  update public.inventory_items set available_quantity = available_quantity + p_quantity where id = p_item_id returning * into v_item;
  insert into public.inventory_transactions (organization_id, inventory_item_id, transaction_type, quantity, unit_cost, note, created_by)
  values (v_item.organization_id, p_item_id, p_type, p_quantity, v_item.unit_cost, coalesce(p_note, ''), auth.uid());
  return v_item;
end $$;
grant execute on function public.adjust_inventory_stock(uuid, numeric, public.inventory_transaction_type, text) to authenticated;
