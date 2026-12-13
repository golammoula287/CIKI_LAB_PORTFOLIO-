"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { purgeMediaRecord } from "@/server/services/media-core";
import { actionError, UserFacingError } from "@/server/services/permissions";
import {
  parseContent,
  positionIsOpen,
  publicPath,
} from "@/features/content/schema";
import { saveContent, publishContent } from "@/server/services/content-core";
import { removeImage, type Driver } from "@/server/storage";
import type { FormState } from "./content";
export async function deleteMedia(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireStaff();
  if (user.role === "EDITOR")
    return { error: "Only administrators can delete media." };
  try {
    const db = getDb();
    const id = String(form.get("id"));
    const asset = await purgeMediaRecord(db, user.id, id);
    try {
      await removeImage(asset.storageKey, asset.driver as Driver);
    } catch {
      console.error(
        "Storage cleanup required for deleted media",
        asset.storageKey,
      );
    }
  } catch (error) {
    return { error: actionError(error) };
  }
  revalidateTag("public-content", { expire: 0 });
  revalidateTag("site-settings", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin/media");
  revalidatePath("/admin/media");
  revalidatePath("/admin", "layout");
  redirect("/admin/media?deleted=1");
}

export async function setHomeHeroImages(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireStaff();
  if (user.role === "EDITOR")
    return { error: "Only administrators can publish a homepage image." };

  const ids = form.getAll("assetIds").map(String);
  try {
    await publishHomeBannerSelection(
      getDb(),
      user.id,
      ids,
      Object.fromEntries(
        ids.map((id) => [
          id,
          String(form.get(`bannerTitle:${id}`) ?? "").trim(),
        ]),
      ),
      Object.fromEntries(
        ids.map((id) => [id, String(form.get(`bannerMobile:${id}`) ?? "")]),
      ),
      Object.fromEntries(
        ids.map((id) => [id, String(form.get(`bannerAlt:${id}`) ?? "").trim()]),
      ),
      Object.fromEntries(
        ids.map((id) => [id, String(form.get(`bannerLink:${id}`) ?? "")]),
      ),
      true,
    );
  } catch (error) {
    return { error: actionError(error) };
  }
  revalidateTag("public-content", { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin/media");
  revalidatePath("/admin", "layout");
  return { error: "", success: "Home banner updated." };
}

async function publishHomeBannerSelection(
  db: ReturnType<typeof getDb>,
  actorId: string,
  ids: string[],
  titles: Record<string, string>,
  mobileIds: Record<string, string>,
  alts: Record<string, string>,
  links: Record<string, string>,
  requireTitles: boolean,
) {
  if (ids.length > 3)
    throw new UserFacingError(
      "Choose no more than three images for the Home banner.",
    );
  if (new Set(ids).size !== ids.length)
    throw new UserFacingError(
      "The same image cannot be selected more than once.",
    );
  const requiredIds = [
    ...new Set([...ids, ...Object.values(mobileIds).filter(Boolean)]),
  ];
  const [assets, home, recruitmentRecords] = await Promise.all([
    db.mediaAsset.findMany({
      where: { id: { in: requiredIds } },
      select: { id: true, name: true },
    }),
    db.contentRecord.findUnique({
      where: { kind_slug: { kind: "PAGE", slug: "home" } },
      include: {
        publishedRevision: true,
        revisions: { orderBy: { version: "desc" }, take: 1 },
      },
    }),
    db.contentRecord.findMany({
      where: {
        kind: "POSITION",
        archivedAt: null,
        publishedRevisionId: { not: null },
      },
      include: { publishedRevision: true },
    }),
  ]);
  if (assets.length !== requiredIds.length)
    throw new UserFacingError("One or more selected images no longer exist.");
  if (!home || home.archivedAt)
    throw new UserFacingError("The home page is unavailable.");
  const source = home.publishedRevision ?? home.revisions[0];
  if (!source)
    throw new UserFacingError("The home page has no saved content to update.");
  const data = parseContent("PAGE", source.payload);
  const submittedTitles = new Map(ids.map((id) => [id, titles[id] || ""]));
  const submittedAlts = new Map(ids.map((id) => [id, alts[id] || ""]));
  const submittedLinks = new Map(ids.map((id) => [id, links[id] || ""]));
  const openRecruitmentLinks = new Set(
    recruitmentRecords.flatMap((record) => {
      if (!record.publishedRevision) return [];
      const position = parseContent(
        "POSITION",
        record.publishedRevision.payload,
      );
      return positionIsOpen(position)
        ? [publicPath("POSITION", record.slug)]
        : [];
    }),
  );
  if (
    ids.some(
      (id) =>
        submittedLinks.get(id) &&
        !openRecruitmentLinks.has(submittedLinks.get(id)!),
    )
  )
    throw new UserFacingError(
      "Choose a currently open recruitment advert for the banner link.",
    );
  if (requireTitles && ids.some((id) => !submittedTitles.get(id)?.trim()))
    throw new UserFacingError("Add a title for every Home banner image.");
  if (requireTitles && ids.some((id) => !submittedAlts.get(id)?.trim()))
    throw new UserFacingError("Add alt text for every Home banner image.");
  const isSameSelection =
    !data.coverId &&
    data.photos.length === ids.length &&
    ids.every(
      (id, index) =>
        data.photos[index]?.assetId === id &&
        (data.photos[index]?.title || "") === submittedTitles.get(id) &&
        data.photos[index]?.alt === submittedAlts.get(id) &&
        (data.photos[index]?.mobileAssetId || "") === (mobileIds[id] || "") &&
        (data.photos[index]?.link || "") === submittedLinks.get(id),
    );
  if (isSameSelection) return;

  const existingPhotos = new Map(
    data.photos.map((photo) => [photo.assetId, photo]),
  );
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const savedId = await saveContent(db, actorId, {
    id: home.id,
    version: home.version,
    kind: "PAGE",
    slug: "home",
    data: {
      ...data,
      coverId: "",
      photos: ids.map((assetId) => ({
        assetId,
        mobileAssetId: mobileIds[assetId] || "",
        link: submittedLinks.get(assetId) || "",
        alt: submittedAlts.get(assetId) || assetsById.get(assetId)!.name,
        title: submittedTitles.get(assetId) || "",
        caption: existingPhotos.get(assetId)?.caption || "",
      })),
    },
  });
  const saved = await db.contentRecord.findUniqueOrThrow({
    where: { id: savedId },
  });
  await publishContent(db, actorId, {
    id: savedId,
    version: saved.version,
    operation: "publish",
  });
}
