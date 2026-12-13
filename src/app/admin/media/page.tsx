import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { UploadImage, DeleteImage } from "@/features/media/controls";
import { MediaSectionNav } from "@/features/media/media-section-nav";
import { MediaImage } from "@/components/media-image";
import { getPublicContent } from "@/server/services/content";
import { AdminToastTrigger } from "@/components/admin-toaster";
import { parseContent } from "@/features/content/schema";
import { Pagination } from "@/components/pagination";
import {
  pageNumber,
  valueOf,
  PAGE_SIZE,
  type SearchParams,
} from "@/lib/pagination";

export default async function MediaUploadPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireStaff();
  const query = await searchParams;
  const page = pageNumber(query.page);
  const q = valueOf(query.q).slice(0, 200);
  const deleted = valueOf(query.deleted);
  const where = q
    ? { name: { contains: q, mode: "insensitive" as const } }
    : {};
  const [items, total, home, albums] = await Promise.all([
    getDb().mediaAsset.findMany({
      where,
      include: { _count: { select: { references: true, logoFor: true } } },
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE,
    }),
    getDb().mediaAsset.count({ where }),
    getPublicContent("PAGE", "home"),
    getDb().contentRecord.findMany({
      where: { kind: "ALBUM", archivedAt: null },
      include: { revisions: { orderBy: { version: "desc" }, take: 1 } },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
  ]);
  const bannerIds = new Set([
    ...(home?.data.coverId ? [home.data.coverId] : []),
    ...(home?.data.photos || []).flatMap((photo) =>
      [photo.assetId, photo.mobileAssetId].filter(Boolean),
    ),
  ]);

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Media Upload</h1>
          <p>
            Upload images, choose them directly in content editors, or remove
            files you no longer need.
          </p>
        </div>
      </div>
      <MediaSectionNav canManageBanner={user.role !== "EDITOR"} />
      <AdminToastTrigger
        message={deleted ? "Image deleted and removed from saved content." : ""}
      />
      <section className="media-page-content">
        <div>
          <h2>Upload images</h2>
          <p className="muted">
            Select or drop up to 10 files. New images become available in image
            fields across the dashboard.
          </p>
        </div>
        <UploadImage />
      </section>
      <section className="media-gallery-manager">
        <div className="media-gallery-upload-entry">
          <div>
            <span className="section-label">PHOTO GALLERY</span>
            <h2>Create and manage photo galleries</h2>
            <p>
              Create an album, upload multiple photos, arrange their order, add
              captions, and publish when it is ready.
            </p>
          </div>
          <div className="media-gallery-actions">
            <Link className="button primary" href="/admin/gallery/new">
              Create photo gallery
            </Link>
            <Link className="button secondary" href="/admin/gallery">
              Manage all galleries
            </Link>
          </div>
        </div>
        {albums.length > 0 ? (
          <div className="media-gallery-list">
            {albums.map((album) => {
              const revision = album.revisions[0];
              const data = revision
                ? parseContent("ALBUM", revision.payload)
                : null;
              const coverId = data?.coverId || data?.photos[0]?.assetId;
              const isPublished = Boolean(
                album.publishedRevisionId &&
                album.publishedRevisionId === revision?.id,
              );
              return (
                <article className="media-gallery-card" key={album.id}>
                  {coverId ? (
                    <MediaImage
                      id={coverId}
                      alt={data?.title || "Gallery cover"}
                      className="media-gallery-card-image"
                    />
                  ) : (
                    <div className="media-gallery-card-image is-empty">
                      No cover photo
                    </div>
                  )}
                  <div className="media-gallery-card-copy">
                    <div>
                      <h3>{data?.title || album.slug}</h3>
                      <p>
                        {data?.photos.length || 0} photos
                        <span aria-hidden="true"> · </span>
                        {isPublished
                          ? "Published"
                          : album.publishedRevisionId
                            ? "Draft changes"
                            : "Draft"}
                      </p>
                    </div>
                    <Link
                      className="button secondary"
                      href={`/admin/gallery/${album.id}`}
                    >
                      Edit gallery
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="media-gallery-empty">
            No galleries yet. Create one to upload and arrange your photos.
          </p>
        )}
      </section>
      <div className="media-library-overview">
        <div>
          <span>Images stored</span>
          <strong>{total}</strong>
        </div>
        <div>
          <span>Shown on this page</span>
          <strong>{items.length}</strong>
        </div>
      </div>
      <section className="media-library-section">
        <div className="media-library-section-heading">
          <div>
            <h2>Uploaded images</h2>
            <p>Review files and remove images that are no longer needed.</p>
          </div>
          <form className="filter-form media-search-form">
            <label className="field">
              Search filenames
              <input name="q" defaultValue={q} />
            </label>
            <button className="button secondary">Search</button>
          </form>
        </div>
        <div className="media-grid media-library-grid">
          {items.map((media) => (
            <article className="panel media-library-card" key={media.id}>
              <MediaImage
                id={media.id}
                alt={media.name}
                className="media-library-image"
              />
              <div className="media-library-card-info">
                <h3 title={media.name}>{media.name}</h3>
                <p>
                  {media.width} × {media.height}
                  <span>·</span>
                  {Math.ceil(media.byteSize / 1024)} KB
                </p>
                <span
                  className={`media-reference-badge${media._count.references + media._count.logoFor ? " is-used" : ""}`}
                >
                  {media._count.references + media._count.logoFor}{" "}
                  {media._count.references + media._count.logoFor === 1
                    ? "reference"
                    : "references"}
                </span>
              </div>
              {user.role !== "EDITOR" && (
                <DeleteImage
                  id={media.id}
                  name={media.name}
                  referenced={Boolean(
                    media._count.references + media._count.logoFor,
                  )}
                  isHomeBanner={bannerIds.has(media.id)}
                />
              )}
            </article>
          ))}
        </div>
        {!items.length && (
          <div className="media-library-empty">
            <strong>
              {q ? "No matching images" : "No images uploaded yet"}
            </strong>
            <span>
              {q
                ? "Try a different filename."
                : "Upload images above; they will appear as choices in image fields."}
            </span>
          </div>
        )}
        <Pagination
          path="/admin/media"
          params={query}
          page={page}
          total={total}
        />
      </section>
    </>
  );
}
