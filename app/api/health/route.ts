export const runtime = "nodejs";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "BuildFlow ERP",
    runtime: "Node.js",
  });
}
