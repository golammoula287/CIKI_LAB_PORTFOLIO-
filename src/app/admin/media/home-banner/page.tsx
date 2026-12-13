import Link from "next/link";
import { HomeBannerPicker } from "@/features/media/controls";
import { MediaSectionNav } from "@/features/media/media-section-nav";
import { getPublicContent } from "@/server/services/content";
import { getDb } from "@/server/db";
import { requireStaff } from "@/server/auth";
import {
  parseContent,
  positionIsOpen,
  publicPath,
} from "@/features/content/schema";

export default async function HomeBannerPage() {
  const user = await requireStaff();
  const canManageBanner = user.role !== "EDITOR";
  const [home, mediaOptions, recruitmentRecords] = await Promise.all([
    getPublicContent("PAGE", "home"),
    getDb().mediaAsset.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    getDb().contentRecord.findMany({
      where: {
        kind: "POSITION",
        archivedAt: null,
        publishedRevisionId: { not: null },
      },
      include: { publishedRevision: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);
  const recruitmentOptions = recruitmentRecords.flatMap((record) => {
    if (!record.publishedRevision) return [];
    const position = parseContent("POSITION", record.publishedRevision.payload);
    return positionIsOpen(position)
      ? [{ href: publicPath("POSITION", record.slug), label: position.title }]
      : [];
  });
  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Home banner</h1>
          <p>Choose and publish the images shown in the Home page banner.</p>
        </div>
      </div>
      <MediaSectionNav canManageBanner={canManageBanner} />
      {canManageBanner ? (
        <section className="media-page-content">
          <HomeBannerPicker
            initialSlides={(home?.data.photos || []).map((photo) => ({
              assetId: photo.assetId,
              title: photo.title || "",
              alt: photo.alt,
              mobileAssetId: photo.mobileAssetId || "",
              link: photo.link || "",
            }))}
            mediaOptions={mediaOptions.map((media) => ({
              id: media.id,
              label: media.name,
            }))}
            recruitmentOptions={recruitmentOptions}
          >
            <p className="muted">
              Need another image?{" "}
              <Link href="/admin/media">Upload it here</Link>.
            </p>
          </HomeBannerPicker>
        </section>
      ) : (
        <p className="notice">
          Only administrators can update the Home banner.
        </p>
      )}
    </>
  );
}
