import type { WorkspaceData } from "@/types/workspace";
import { addDays, format, subDays, subMonths } from "date-fns";

const org = "demo-buildflow-workspace";
const members = [
  ["u1", "Ahmed Raza", "ahmed.raza@buildflow.demo", "+92 300 1112233", "Project Director", "Management", "admin"],
  ["u2", "Sana Khan", "sana.khan@buildflow.demo", "+92 301 2223344", "Senior Project Manager", "Projects", "project_manager"],
  ["u3", "Bilal Ahmed", "bilal.ahmed@buildflow.demo", "+92 302 3334455", "Site Supervisor", "Construction", "site_supervisor"],
  ["u4", "Maryam Hussain", "maryam.h@buildflow.demo", "+92 303 4445566", "Finance Manager", "Finance", "accountant"],
  ["u5", "Usman Sheikh", "usman.s@buildflow.demo", "+92 304 5556677", "Site Engineer", "Construction", "site_supervisor"],
  ["u6", "Hira Malik", "hira.m@buildflow.demo", "+92 305 6667788", "Project Manager", "Projects", "project_manager"],
] as const;

const projectRows = [
  ["p1", "DHA Residential Tower", "BF-2024-008", "Karachi · DHA Phase 6", "DHA Builders", 18500000, "active", 72, "2026-03-01", "2026-12-12"],
  ["p2", "Clifton Commercial Plaza", "BF-2024-006", "Karachi · Clifton Block 5", "Clifton Properties", 14200000, "active", 48, "2026-02-15", "2027-01-28"],
  ["p3", "Bahria Luxury Villas", "BF-2024-004", "Karachi · Bahria Town", "Bahria Estates", 8900000, "planning", 24, "2026-05-12", "2027-03-16"],
  ["p4", "Office Development", "BF-2024-002", "Karachi · Shahrah-e-Faisal", "Summit Holdings", 7000000, "on_hold", 86, "2025-11-04", "2026-11-04"],
] as const;

const projects = projectRows.map(([id, name, code, location, client_name, total_budget, status, , start_date, expected_completion_date]) => ({ id, organization_id: org, name, code, description: `${name} development in ${location}.`, location, client_name, start_date, expected_completion_date, total_budget, project_manager_id: id === "p1" ? "u1" : "u2", status, created_at: "2024-01-10T09:00:00.000Z", updated_at: "2024-09-23T09:00:00.000Z" } as WorkspaceData["projects"][number]));

const taskTitles = ["Complete foundation pour", "Approve structural drawings", "Inspect rebar installation", "Install ground floor columns", "Order concrete supply", "Review electrical layout", "Prepare site safety report", "Finish boundary wall", "Confirm tile samples", "Schedule plumbing inspection", "Submit weekly progress report", "Install temporary site lighting", "Review subcontractor quote", "Complete waterproofing", "Update project schedule"];
const tasks = taskTitles.map((title, index) => ({ id: `t${index + 1}`, organization_id: org, project_id: `p${(index % 4) + 1}`, title, description: `Coordinate and complete: ${title.toLowerCase()}.`, status: (["in_progress", "review", "todo", "completed"] as const)[index % 4], priority: (["high", "medium", "urgent", "low"] as const)[index % 4], assigned_to: `u${(index % 5) + 1}`, due_date: format(addDays(new Date(), index + 2), "yyyy-MM-dd"), created_at: new Date().toISOString() }));

const inventoryRows = [
  ["Cement (OPC)", "MAT-CEM-001", "Materials", "bag", 420, 100, 1450, "Lucky Cement"], ["Steel Rods 12mm", "MAT-STL-012", "Materials", "ton", 18.5, 5, 268000, "Amreli Steels"], ["Red Bricks", "MAT-BRK-001", "Masonry", "piece", 8500, 2000, 18, "Malir Brick Kiln"], ["River Sand", "MAT-SND-001", "Materials", "cft", 1200, 300, 85, "Indus Supplies"], ["Crush Stone 3/4in", "MAT-CRS-034", "Materials", "cft", 680, 200, 125, "Hassan Traders"], ["Weather Shield Paint", "MAT-PNT-WS1", "Finishes", "gallon", 24, 10, 6250, "Brighto Paints"], ["Ceramic Floor Tiles", "MAT-TIL-001", "Finishes", "sqm", 340, 120, 1850, "Master Tiles"], ["Electrical Cable 4mm", "MAT-ELC-004", "Electrical", "coil", 16, 8, 12700, "Pakistan Cables"], ["PVC Pipe 4in", "MAT-PVC-004", "Plumbing", "length", 42, 20, 1450, "Dadex"], ["Binding Wire", "MAT-BND-001", "Materials", "kg", 55, 25, 290, "Agha Steel"], ["Waterproofing Membrane", "MAT-WPM-001", "Finishes", "roll", 18, 8, 8800, "Sika Pakistan"], ["Plywood Sheet", "MAT-PLY-001", "Formwork", "sheet", 7, 12, 4200, "BuildMart"]
] as const;
const inventory_items = inventoryRows.map(([name, sku, category, unit, available_quantity, minimum_stock, unit_cost, supplier], i) => ({ id: `i${i + 1}`, organization_id: org, name, sku, category, unit, available_quantity, minimum_stock, unit_cost, supplier, updated_at: "2024-09-22T12:00:00.000Z" }));

const expenseRows = [
  ["Steel reinforcement delivery", "p1", "materials", 485000, "2024-09-20", "Amreli Steels", "paid"], ["Site crew wages · Week 38", "p1", "labour", 285000, "2024-09-19", "BuildFlow Payroll", "paid"], ["Concrete pump rental", "p2", "equipment", 96000, "2024-09-18", "Karachi Plant Hire", "pending"], ["Sand and aggregate supply", "p1", "materials", 128000, "2024-09-17", "Indus Supplies", "paid"], ["Site transport and fuel", "p3", "transportation", 74000, "2024-09-16", "City Logistics", "paid"], ["Temporary power connection", "p2", "utilities", 42000, "2024-09-15", "K-Electric", "overdue"], ["Blockwork subcontractor", "p2", "labour", 318000, "2024-09-14", "Malik Construction", "pending"], ["Cement delivery · 200 bags", "p3", "materials", 290000, "2024-09-13", "Lucky Cement", "paid"], ["Tower crane maintenance", "p1", "equipment", 155000, "2024-09-12", "Lahore Crane Co.", "paid"], ["Surveying and setting out", "p4", "other", 68000, "2024-09-11", "GeoPoint Surveyors", "paid"], ["Electrical conduit order", "p2", "materials", 112000, "2024-09-10", "Pakistan Cables", "pending"], ["Safety equipment restock", "p3", "other", 39500, "2024-09-09", "SafeSite PK", "paid"], ["Excavator hire", "p1", "equipment", 186000, "2024-09-08", "Karachi Plant Hire", "overdue"], ["Plumbing crew wages", "p2", "labour", 142000, "2024-09-07", "BuildFlow Payroll", "paid"], ["Tile sample shipment", "p4", "transportation", 22500, "2024-09-06", "Master Tiles", "pending"]
] as const;
const expenses = expenseRows.map(([title, project_id, category, amount, , vendor, payment_status], i) => { const expense_date = format(subDays(subMonths(new Date(), Math.floor(i / 3)), (i % 3) * 6 + 1), "yyyy-MM-dd"); return { id: `e${i + 1}`, organization_id: org, project_id, title, category, amount, expense_date, vendor, payment_status, description: "Demo workspace sample expense", created_at: `${expense_date}T10:00:00.000Z` }; });

export const demoWorkspace: WorkspaceData = {
  organization: { id: org, name: "BuildFlow Demo Workspace", is_demo_workspace: true },
  currentUser: { id: "u1", full_name: "Ahmed Raza", email: "ahmed.raza@buildflow.demo", role: "admin" },
  projects, tasks, inventory_items, expenses,
  team_members: members.map(([id, full_name, email, phone, job_title, department, role]) => ({ id, organization_id: org, full_name, email, phone, job_title, department, role, user_id: id } as WorkspaceData["team_members"][number])),
  activities: [
    { id: "a1", actor: "Sana Khan", action: "added a progress update to", target: "Clifton Commercial Plaza", created_at: new Date(Date.now() - 22 * 60000).toISOString() },
    { id: "a2", actor: "Maryam Hussain", action: "recorded an expense for", target: "DHA Residential Tower", created_at: new Date(Date.now() - 74 * 60000).toISOString() },
    { id: "a3", actor: "Bilal Ahmed", action: "completed a task in", target: "Bahria Luxury Villas", created_at: new Date(Date.now() - 4 * 3600000).toISOString() },
    { id: "a4", actor: "Ahmed Raza", action: "created project", target: "Office Development", created_at: new Date(Date.now() - 26 * 3600000).toISOString() },
  ],
};
