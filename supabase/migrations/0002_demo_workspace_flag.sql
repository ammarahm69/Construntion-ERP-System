alter table public.organizations
  add column is_demo_workspace boolean not null default false;
