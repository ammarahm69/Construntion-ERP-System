create or replace function public.seed_demo_workspace(p_org uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if p_org <> public.current_organization_id() or not public.is_workspace_admin() then
    raise exception 'Workspace administrator access is required';
  end if;

  insert into public.projects (organization_id, name, code, description, location, client_name, start_date, expected_completion_date, total_budget, project_manager_id, status)
  values
    (p_org, 'DHA Residential Tower', 'BF-2024-008', 'A premium 12-storey residential tower with retail podium and underground parking.', 'DHA Phase 6, Karachi', 'DHA Builders', '2024-03-01', '2026-12-12', 18500000, null, 'active'),
    (p_org, 'Clifton Commercial Plaza', 'BF-2024-006', 'Modern commercial plaza with office floors and street-level retail.', 'Clifton Block 5, Karachi', 'Clifton Properties', '2024-02-15', '2027-01-28', 14200000, null, 'active'),
    (p_org, 'Bahria Luxury Villas', 'BF-2024-004', 'A gated collection of contemporary family villas and shared amenities.', 'Bahria Town, Karachi', 'Bahria Estates', '2024-05-12', '2027-03-16', 8900000, null, 'planning'),
    (p_org, 'Office Development', 'BF-2024-002', 'A mid-rise office building with flexible floor plates and resilient services.', 'Shahrah-e-Faisal, Karachi', 'Summit Holdings', '2023-11-04', '2026-11-04', 7000000, null, 'on_hold');

  insert into public.team_members (organization_id, full_name, email, phone, job_title, department, role, user_id)
  values
    (p_org, (select full_name from public.profiles where id = v_actor), (select email from public.profiles where id = v_actor), '+92 300 1112233', 'Project Director', 'Management', 'admin', v_actor),
    (p_org, 'Sana Khan', 'sana.khan@buildflow.demo', '+92 301 2223344', 'Senior Project Manager', 'Projects', 'project_manager', null),
    (p_org, 'Bilal Ahmed', 'bilal.ahmed@buildflow.demo', '+92 302 3334455', 'Site Supervisor', 'Construction', 'site_supervisor', null),
    (p_org, 'Maryam Hussain', 'maryam.h@buildflow.demo', '+92 303 4445566', 'Finance Manager', 'Finance', 'accountant', null),
    (p_org, 'Usman Sheikh', 'usman.s@buildflow.demo', '+92 304 5556677', 'Site Engineer', 'Construction', 'site_supervisor', null),
    (p_org, 'Hira Malik', 'hira.m@buildflow.demo', '+92 305 6667788', 'Project Manager', 'Projects', 'project_manager', null);

  update public.projects p set project_manager_id = tm.id
  from public.team_members tm
  where p.organization_id = p_org and tm.organization_id = p_org and tm.user_id = v_actor;

  insert into public.tasks (organization_id, project_id, title, description, status, priority, assigned_to, due_date, created_by)
  select p_org, p.id, t.title, t.description, t.status::public.task_status, t.priority::public.task_priority, (select id from public.team_members where organization_id = p_org and user_id = v_actor limit 1), current_date + t.day_offset, v_actor
  from (values
    ('BF-2024-008','Complete foundation pour','Coordinate concrete pour and site inspection.','in_progress','high',5),
    ('BF-2024-008','Approve structural drawings','Review and sign off the latest structural drawing set.','review','medium',8),
    ('BF-2024-008','Inspect rebar installation','Complete reinforcement inspection before the next pour.','todo','urgent',2),
    ('BF-2024-008','Install ground floor columns','Coordinate formwork, rebar and concrete placement.','todo','high',12),
    ('BF-2024-006','Order concrete supply','Confirm concrete grade, volume and delivery window.','completed','medium',-2),
    ('BF-2024-006','Review electrical layout','Check circuit schedules and coordinate service routes.','in_progress','high',7),
    ('BF-2024-006','Prepare site safety report','Compile weekly safety checks and corrective actions.','review','low',1),
    ('BF-2024-006','Finish boundary wall','Complete masonry and final alignment inspection.','todo','medium',14),
    ('BF-2024-004','Confirm tile samples','Approve finish samples with the client representative.','todo','low',9),
    ('BF-2024-004','Schedule plumbing inspection','Book municipal inspection for concealed services.','in_progress','high',4),
    ('BF-2024-004','Submit weekly progress report','Send progress photos, quantities and blockers.','completed','medium',-1),
    ('BF-2024-002','Install temporary site lighting','Provide safe lighting for the evening shift.','todo','urgent',3),
    ('BF-2024-002','Review subcontractor quote','Compare commercial terms and scope exclusions.','review','medium',6),
    ('BF-2024-008','Complete waterproofing','Inspect roof and wet-area membrane installation.','in_progress','high',10),
    ('BF-2024-006','Update project schedule','Publish the revised baseline and critical path.','todo','low',11)
  ) as t(code,title,description,status,priority,day_offset)
  join public.projects p on p.organization_id = p_org and p.code = t.code;

  insert into public.inventory_items (organization_id, name, sku, category, unit, available_quantity, minimum_stock, unit_cost, supplier)
  values
    (p_org,'Cement (OPC)','MAT-CEM-001','Materials','bag',420,100,1450,'Lucky Cement'),
    (p_org,'Steel Rods 12mm','MAT-STL-012','Materials','ton',18.5,5,268000,'Amreli Steels'),
    (p_org,'Red Bricks','MAT-BRK-001','Masonry','piece',8500,2000,18,'Malir Brick Kiln'),
    (p_org,'River Sand','MAT-SND-001','Materials','cft',1200,300,85,'Indus Supplies'),
    (p_org,'Crush Stone 3/4in','MAT-CRS-034','Materials','cft',680,200,125,'Hassan Traders'),
    (p_org,'Weather Shield Paint','MAT-PNT-WS1','Finishes','gallon',24,10,6250,'Brighto Paints'),
    (p_org,'Ceramic Floor Tiles','MAT-TIL-001','Finishes','sqm',340,120,1850,'Master Tiles'),
    (p_org,'Electrical Cable 4mm','MAT-ELC-004','Electrical','coil',16,8,12700,'Pakistan Cables'),
    (p_org,'PVC Pipe 4in','MAT-PVC-004','Plumbing','length',42,20,1450,'Dadex'),
    (p_org,'Binding Wire','MAT-BND-001','Materials','kg',55,25,290,'Agha Steel'),
    (p_org,'Waterproofing Membrane','MAT-WPM-001','Finishes','roll',18,8,8800,'Sika Pakistan'),
    (p_org,'Plywood Sheet','MAT-PLY-001','Formwork','sheet',7,12,4200,'BuildMart');

  insert into public.inventory_transactions (organization_id, inventory_item_id, transaction_type, quantity, unit_cost, note, created_by)
  select p_org, id, 'purchase', available_quantity, unit_cost, 'Demo opening stock', v_actor
  from public.inventory_items where organization_id = p_org;

  insert into public.expenses (organization_id, project_id, title, category, amount, expense_date, vendor, payment_status, description, created_by)
  select p_org, p.id, e.title, e.category::public.expense_category, e.amount, current_date - e.day_offset, e.vendor, e.payment_status::public.payment_status, 'Sample workspace record', v_actor
  from (values
    ('BF-2024-008','Steel reinforcement delivery','materials',485000,'Amreli Steels','paid',3),
    ('BF-2024-008','Site crew wages · Week 38','labour',285000,'BuildFlow Payroll','paid',4),
    ('BF-2024-006','Concrete pump rental','equipment',96000,'Karachi Plant Hire','pending',5),
    ('BF-2024-008','Sand and aggregate supply','materials',128000,'Indus Supplies','paid',6),
    ('BF-2024-004','Site transport and fuel','transportation',74000,'City Logistics','paid',7),
    ('BF-2024-006','Temporary power connection','utilities',42000,'K-Electric','overdue',8),
    ('BF-2024-006','Blockwork subcontractor','labour',318000,'Malik Construction','pending',9),
    ('BF-2024-004','Cement delivery · 200 bags','materials',290000,'Lucky Cement','paid',10),
    ('BF-2024-008','Tower crane maintenance','equipment',155000,'Karachi Plant Hire','paid',11),
    ('BF-2024-002','Surveying and setting out','other',68000,'GeoPoint Surveyors','paid',12),
    ('BF-2024-006','Electrical conduit order','materials',112000,'Pakistan Cables','pending',13),
    ('BF-2024-004','Safety equipment restock','other',39500,'SafeSite PK','paid',14),
    ('BF-2024-008','Excavator hire','equipment',186000,'Karachi Plant Hire','overdue',15),
    ('BF-2024-006','Plumbing crew wages','labour',142000,'BuildFlow Payroll','paid',16),
    ('BF-2024-002','Tile sample shipment','transportation',22500,'Master Tiles','pending',17)
  ) as e(code,title,category,amount,vendor,payment_status,day_offset)
  join public.projects p on p.organization_id = p_org and p.code = e.code;

  insert into public.activity_logs (organization_id, actor_id, action, entity_type, details)
  values
    (p_org, v_actor, 'created', 'workspace', '{"label":"Demo workspace initialized"}'),
    (p_org, v_actor, 'seeded', 'projects', '{"count":4}'),
    (p_org, v_actor, 'seeded', 'tasks', '{"count":15}'),
    (p_org, v_actor, 'seeded', 'inventory_items', '{"count":12}'),
    (p_org, v_actor, 'seeded', 'expenses', '{"count":15}');
end;
$$;

revoke all on function public.seed_demo_workspace(uuid) from public, anon;
grant execute on function public.seed_demo_workspace(uuid) to authenticated;
