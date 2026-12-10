alter table public.profiles add constraint profiles_org_id_unique unique (organization_id, id);
alter table public.projects add constraint projects_org_id_unique unique (organization_id, id);
alter table public.inventory_items add constraint inventory_items_org_id_unique unique (organization_id, id);

alter table public.projects add constraint projects_manager_same_org_fk
  foreign key (organization_id, project_manager_id) references public.profiles (organization_id, id) on delete set null (project_manager_id);
alter table public.tasks add constraint tasks_project_same_org_fk
  foreign key (organization_id, project_id) references public.projects (organization_id, id) on delete cascade;
alter table public.tasks add constraint tasks_assignee_same_org_fk
  foreign key (organization_id, assigned_to) references public.profiles (organization_id, id) on delete set null (assigned_to);
alter table public.expenses add constraint expenses_project_same_org_fk
  foreign key (organization_id, project_id) references public.projects (organization_id, id) on delete set null (project_id);
alter table public.team_members add constraint team_user_same_org_fk
  foreign key (organization_id, user_id) references public.profiles (organization_id, id) on delete set null (user_id);
alter table public.inventory_transactions add constraint inventory_tx_item_same_org_fk
  foreign key (organization_id, inventory_item_id) references public.inventory_items (organization_id, id) on delete cascade;
