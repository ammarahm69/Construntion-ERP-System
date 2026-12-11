-- Repair assignment keys if the earlier team member migration was skipped or only partly applied.
alter table public.projects drop constraint if exists projects_project_manager_id_fkey;
alter table public.projects drop constraint if exists projects_manager_same_org_fk;
alter table public.tasks drop constraint if exists tasks_assigned_to_fkey;
alter table public.tasks drop constraint if exists tasks_assignee_same_org_fk;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.team_members'::regclass
      and conname = 'team_members_org_id_unique'
  ) then
    alter table public.team_members
      add constraint team_members_org_id_unique unique (organization_id, id);
  end if;
end;
$$;

-- Convert any assignments left pointing at auth profiles to their team directory records.
update public.projects p
set project_manager_id = tm.id
from public.team_members tm
where p.organization_id = tm.organization_id and p.project_manager_id = tm.user_id;

update public.tasks t
set assigned_to = tm.id
from public.team_members tm
where t.organization_id = tm.organization_id and t.assigned_to = tm.user_id;

update public.projects p set project_manager_id = null
where project_manager_id is not null and not exists (
  select 1 from public.team_members tm where tm.organization_id = p.organization_id and tm.id = p.project_manager_id
);
update public.tasks t set assigned_to = null
where assigned_to is not null and not exists (
  select 1 from public.team_members tm where tm.organization_id = t.organization_id and tm.id = t.assigned_to
);

alter table public.projects add constraint projects_manager_same_org_fk
  foreign key (organization_id, project_manager_id)
  references public.team_members (organization_id, id) on delete set null (project_manager_id);
alter table public.tasks add constraint tasks_assignee_same_org_fk
  foreign key (organization_id, assigned_to)
  references public.team_members (organization_id, id) on delete set null (assigned_to);
