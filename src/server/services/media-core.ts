import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { actorIn, UserFacingError } from "./permissions";
export async function mediaIsPublic(db: PrismaClient, id: string) {
  return Boolean(
    await db.mediaAsset.findFirst({
      where: {
        id,
        OR: [
          {
            references: {
              some: {
                revision: { publishedFor: { is: { archivedAt: null } } },
              },
            },
          },
          { logoFor: { some: { id: "site" } } },
        ],
      },
      select: { id: true },
    }),
  );
}
export async function deleteMediaRecord(
  db: PrismaClient,
  actorId: string,
  id: string,
) {
  return db.$transaction(async (tx) => {
    await actorIn(tx, actorId, "publish");
    const asset = await tx.mediaAsset.findUnique({
      where: { id },
      include: { _count: { select: { references: true, logoFor: true } } },
    });
    if (!asset) throw new UserFacingError("Image not found.");
    if (asset._count.references || asset._count.logoFor)
      throw new UserFacingError(
        "This image is referenced by content or its revision history and cannot be deleted.",
      );
    await tx.mediaAsset.delete({ where: { id } });
    await tx.auditEvent.create({
      data: { actorId, entityId: id, operation: "MEDIA_DELETED" },
    });
    return asset;
  });
}

export async function purgeMediaRecord(
  db: PrismaClient,
  actorId: string,
  id: string,
) {
  return db.$transaction(async (tx) => {
    await actorIn(tx, actorId, "publish");
    const asset = await tx.mediaAsset.findUnique({
      where: { id },
      include: { _count: { select: { logoFor: true } } },
    });
    if (!asset) throw new UserFacingError("Image not found.");
    if (asset._count.logoFor)
      throw new UserFacingError("Remove this image as the site logo first.");

    const home = await tx.contentRecord.findUnique({
      where: { kind_slug: { kind: "PAGE", slug: "home" } },
      include: { publishedRevision: true },
    });
    if (home?.publishedRevision) {
      const payload = home.publishedRevision.payload as Prisma.JsonObject;
      const selectedAsBanner =
        payload.coverId === id ||
        (Array.isArray(payload.photos) &&
          payload.photos.some(
            (photo) =>
              typeof photo === "object" &&
              !!photo &&
              !Array.isArray(photo) &&
              photo.assetId === id,
          ));
      if (selectedAsBanner)
        throw new UserFacingError(
          "Uncheck this image from the Home banner before deleting it.",
        );
    }

    const references = await tx.revisionMedia.findMany({
      where: { assetId: id },
      select: { revisionId: true },
    });
    for (const { revisionId } of references) {
      const revision = await tx.contentRevision.findUnique({
        where: { id: revisionId },
        select: { id: true, payload: true },
      });
      if (
        !revision ||
        typeof revision.payload !== "object" ||
        !revision.payload
      )
        continue;
      const payload = { ...(revision.payload as Prisma.JsonObject) };
      if (payload.coverId === id) payload.coverId = "";
      if (Array.isArray(payload.photos)) {
        payload.photos = payload.photos.flatMap((photo) => {
          if (typeof photo !== "object" || !photo || Array.isArray(photo))
            return [photo];
          if (photo.assetId === id) return [];
          if (photo.mobileAssetId === id)
            return [{ ...photo, mobileAssetId: "" }];
          return [photo];
        });
      }
      await tx.contentRevision.update({
        where: { id: revision.id },
        data: { payload: payload as Prisma.InputJsonValue },
      });
    }
    await tx.revisionMedia.deleteMany({ where: { assetId: id } });
    await tx.mediaAsset.delete({ where: { id } });
    await tx.auditEvent.create({
      data: { actorId, entityId: id, operation: "MEDIA_DELETED_REFERENCED" },
    });
    return asset;
  });
}
