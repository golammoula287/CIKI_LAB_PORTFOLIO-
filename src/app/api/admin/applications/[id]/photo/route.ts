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
    select: { profilePhotoData: true, profilePhotoType: true },
  });
  if (!application?.profilePhotoData)
    return new Response("Profile image not found", { status: 404 });
  return new Response(new Uint8Array(application.profilePhotoData), {
    headers: {
      "Content-Type": application.profilePhotoType || "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
