import { getStaff } from "@/server/auth";
import { getDb } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getStaff();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role === "EDITOR") return new Response("Forbidden", { status: 403 });
  const { id } = await params;
  const application = await getDb().recruitmentApplication.findUnique({
    where: { id },
    select: { resumeData: true, resumeType: true, resumeName: true },
  });
  if (!application?.resumeData || !application.resumeName)
    return new Response("Resume not found", { status: 404 });
  const safeName = application.resumeName.replace(/[\r\n"\\]/g, "_");
  return new Response(new Uint8Array(application.resumeData), {
    headers: {
      "Content-Type": application.resumeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
