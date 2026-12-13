"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/server/db";
import { requireStaff } from "@/server/auth";
import { actionError } from "@/server/services/permissions";
import { parseContent, positionIsOpen } from "@/features/content/schema";
import { Prisma } from "@/generated/prisma/client";
import { saveContent } from "@/server/services/content-core";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { putImage, removeImage, storageDriver } from "@/server/storage";
import { normalizeImage } from "@/server/storage/validate";
import { sendApplicationEmails, sendEmail } from "@/server/services/email";

export type ApplicationFormState = {
  error: string;
  success?: string;
  notice?: string;
};

const applicantSchema = z.object({
  positionId: z.string().min(1).max(100),
  applicantName: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  phone: z.string().trim().max(40).default(""),
  location: z.string().trim().min(2).max(120),
  education: z
    .string()
    .trim()
    .min(2, "Enter your education details.")
    .max(400, "Education must be 400 characters or fewer."),
  qualification: z
    .string()
    .trim()
    .min(2, "Enter at least one qualification.")
    .max(1200, "Qualifications must be 1,200 characters or fewer."),
  skills: z
    .string()
    .trim()
    .min(2, "Enter at least one relevant skill.")
    .max(3000, "Skills must be 3,000 characters or fewer."),
  experience: z
    .string()
    .trim()
    .min(10, "Describe at least 10 characters of relevant experience.")
    .max(5000, "Experience must be 5,000 characters or fewer."),
  profileSummary: z.string().trim().max(1200).default(""),
  orcid: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i, "Enter a valid ORCID iD."),
    ])
    .default(""),
  researchInterests: z.string().trim().max(1500).default(""),
  departmentIds: z.array(z.string().max(100)).max(30).default([]),
  availability: z.string().trim().max(300).default(""),
  compensationExpectation: z.string().trim().max(300).default(""),
  linkedinUrl: z
    .union([
      z.literal(""),
      z
        .url()
        .refine((url) => ["https:", "http:"].includes(new URL(url).protocol)),
    ])
    .default(""),
  portfolioUrl: z
    .union([
      z.literal(""),
      z
        .url()
        .refine((url) => ["https:", "http:"].includes(new URL(url).protocol)),
    ])
    .default(""),
  coverLetter: z.string().trim().min(20).max(8000),
  consent: z.literal("on"),
  website: z.string().max(0),
});

export async function submitApplication(
  _previous: ApplicationFormState,
  form: FormData,
): Promise<ApplicationFormState> {
  const parsed = applicantSchema.safeParse({
    ...Object.fromEntries(form),
    departmentIds: form.getAll("departmentIds").map(String),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || "Check the form and try again.",
    };
  }
  const file = form.get("resume");
  if (!(file instanceof File) || file.size < 1 || file.size > 1024 * 1024)
    return { error: "Attach a CV or resume no larger than 1 MB." };
  const extension = file.name.toLowerCase().split(".").pop();
  if (!(extension === "pdf" || extension === "docx"))
    return { error: "Upload your CV as a PDF or DOCX file." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = extension === "pdf" && bytes[0] === 0x25 && bytes[1] === 0x50;
  const docx = extension === "docx" && bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (!pdf && !docx) return { error: "The CV file could not be verified." };

  const photo = form.get("profilePhoto");
  let profilePhoto: { name: string; data: Uint8Array<ArrayBuffer> } | undefined;
  if (!(photo instanceof File) || photo.size < 1)
    return { error: "Please attach a profile image." };
  {
    if (photo.size > 300 * 1024)
      return { error: "Your profile image must be 300 KB or smaller." };
    try {
      const input = Buffer.from(await photo.arrayBuffer());
      const image = sharp(input, {
        failOn: "error",
        limitInputPixels: 40_000_000,
      });
      const metadata = await image.metadata();
      if (
        !(
          metadata.format && ["jpeg", "png", "webp"].includes(metadata.format)
        ) ||
        (metadata.pages ?? 1) > 1
      )
        return { error: "Upload a single JPEG, PNG, or WebP profile image." };
      const data = await image
        .rotate()
        .resize(900, 900, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      if (data.length > 300 * 1024)
        return {
          error:
            "This profile image is too detailed. Please choose a smaller image under 300 KB.",
        };
      profilePhoto = {
        name: photo.name.replace(/[\r\n"\\]/g, "_").slice(0, 180),
        data: new Uint8Array(data),
      };
    } catch {
      return {
        error:
          "The profile image could not be read. Choose a valid image and try again.",
      };
    }
  }

  try {
    const db = getDb();
    const position = await db.contentRecord.findFirst({
      where: {
        id: parsed.data.positionId,
        kind: "POSITION",
        archivedAt: null,
        publishedRevisionId: { not: null },
      },
      include: { publishedRevision: true },
    });
    if (!position?.publishedRevision)
      return { error: "This opportunity is no longer accepting applications." };
    const advert = parseContent("POSITION", position.publishedRevision.payload);
    if (!positionIsOpen(advert))
      return { error: "This opportunity is closed to applications." };
    const departmentIds = [...new Set(parsed.data.departmentIds)];
    if (departmentIds.length) {
      const validDepartments = await db.contentRecord.count({
        where: {
          id: { in: departmentIds },
          kind: "DEPARTMENT",
          archivedAt: null,
          publishedRevisionId: { not: null },
        },
      });
      if (validDepartments !== departmentIds.length)
        return { error: "Choose from the available research departments." };
    }
    const recent = await db.recruitmentApplication.count({
      where: {
        email: parsed.data.email.toLowerCase(),
        createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (recent >= 3)
      return { error: "Too many submissions. Please try again in an hour." };

    const application = await db.recruitmentApplication.create({
      data: {
        positionId: position.id,
        positionTitle: position.publishedRevision.title,
        applicantName: parsed.data.applicantName,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        location: parsed.data.location,
        education: parsed.data.education,
        qualification: parsed.data.qualification,
        skills: parsed.data.skills,
        experience: parsed.data.experience,
        profileSummary: parsed.data.profileSummary,
        orcid: parsed.data.orcid,
        researchInterests: parsed.data.researchInterests,
        departmentIds,
        availability: parsed.data.availability,
        compensationExpectation: parsed.data.compensationExpectation,
        linkedinUrl: parsed.data.linkedinUrl,
        portfolioUrl: parsed.data.portfolioUrl,
        coverLetter: parsed.data.coverLetter,
        profilePhotoName: profilePhoto?.name,
        profilePhotoType: profilePhoto ? "image/webp" : undefined,
        profilePhotoData: profilePhoto?.data,
        resumeName: file.name.replace(/[\r\n"\\]/g, "_").slice(0, 180),
        resumeType:
          extension === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        resumeData: new Uint8Array(bytes),
        consentAt: new Date(),
      },
    });
    const emailResult = await sendApplicationEmails({
      applicantName: parsed.data.applicantName,
      applicantEmail: parsed.data.email.toLowerCase(),
      positionTitle: position.publishedRevision.title,
      applicationId: application.id,
    }).catch(() => ({ configured: true, sent: false }));
    revalidatePath("/admin/applications");
    return {
      error: "",
      success:
        "Your application has been received. Thank you for your interest.",
      ...(!emailResult.configured
        ? {
            notice:
              "Email notifications are not configured yet. Recruitment staff can still review your application.",
          }
        : !emailResult.sent
          ? {
              notice:
                "Your application was received, but one or more email notifications could not be sent. Recruitment staff can still review it.",
            }
          : {}),
    };
  } catch (error) {
    console.error("Recruitment application submission failed", error);
    return {
      error:
        "We couldn’t save your application due to a temporary issue. Your form details are saved in this browser for 24 hours. Please try again; reselect your image and CV if you reload the page.",
    };
  }
}

export type ApplicantEmailState = { error: string; success?: string };

export async function sendApplicantEmail(
  _previous: ApplicantEmailState,
  form: FormData,
): Promise<ApplicantEmailState> {
  const user = await requireStaff();
  if (user.role === "EDITOR") return { error: "Not authorized." };
  const parsed = z
    .object({
      id: z.string().min(1).max(100),
      subject: z
        .string()
        .trim()
        .min(1)
        .max(180)
        .refine((value) => !/[\r\n]/.test(value), "Subject must be one line."),
      message: z.string().trim().min(1).max(10000),
    })
    .safeParse({
      id: form.get("id"),
      subject: form.get("subject"),
      message: form.get("message"),
    });
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message || "Check the email details.",
    };
  const db = getDb();
  const application = await db.recruitmentApplication.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, applicantName: true, email: true },
  });
  if (!application) return { error: "Application not found." };
  try {
    await sendEmail({
      to: application.email,
      subject: parsed.data.subject,
      text: parsed.data.message,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error && error.message === "SMTP_NOT_CONFIGURED"
          ? "Email is not configured. Add the SMTP settings to the server environment."
          : "The email could not be sent. Check the SMTP settings and try again.",
    };
  }
  await db.auditEvent.create({
    data: {
      actorId: user.id,
      entityId: application.id,
      operation: "APPLICATION_EMAIL_SENT",
    },
  });
  revalidatePath(`/admin/applications/${application.id}`);
  return { error: "", success: `Email sent to ${application.applicantName}.` };
}

export async function updateApplicationStatus(
  _previous: ApplicationFormState,
  form: FormData,
): Promise<ApplicationFormState> {
  const user = await requireStaff();
  if (user.role === "EDITOR") return { error: "Not authorized." };
  const id = String(form.get("id") || "");
  const status = z
    .enum(["NEW", "REVIEWING", "SHORTLISTED", "INTERVIEW", "REJECTED", "HIRED"])
    .safeParse(form.get("status"));
  if (!status.success || !id)
    return { error: "Choose a valid application status." };
  try {
    await getDb().$transaction(async (tx) => {
      await tx.recruitmentApplication.update({
        where: { id },
        data: { status: status.data },
      });
      await tx.auditEvent.create({
        data: {
          actorId: user.id,
          entityId: id,
          operation: `APPLICATION_${status.data}`,
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    )
      return { error: "Application not found." };
    return { error: actionError(error) };
  }
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${id}`);
  return { error: "", success: "Application status updated." };
}

type ApplicationPortraitSource = {
  profilePhotoData: Uint8Array<ArrayBuffer> | null;
  profilePhotoName: string | null;
};

async function createApplicationPortraitAsset(
  db: ReturnType<typeof getDb>,
  actorId: string,
  application: ApplicationPortraitSource,
  fallbackName: string,
) {
  if (!application.profilePhotoData?.byteLength) return null;
  const image = await normalizeImage(
    new Uint8Array(application.profilePhotoData),
  );
  const key = `${randomUUID()}.webp`;
  const driver = storageDriver();
  await putImage(key, image.bytes, driver);
  try {
    const asset = await db.$transaction(async (tx) => {
      const activeUser = await tx.user.findUnique({ where: { id: actorId } });
      if (!activeUser?.active) throw new Error("Account revoked");
      const item = await tx.mediaAsset.create({
        data: {
          storageKey: key,
          driver,
          name: application.profilePhotoName || fallbackName,
          mimeType: "image/webp",
          byteSize: image.bytes.length,
          width: image.width,
          height: image.height,
          createdBy: actorId,
        },
      });
      await tx.auditEvent.create({
        data: {
          actorId,
          operation: "MEDIA_UPLOADED",
          entityId: item.id,
        },
      });
      return item;
    });
    return { id: asset.id, key, driver };
  } catch (error) {
    await removeImage(key, driver).catch(() => undefined);
    throw error;
  }
}

async function removeUnusedApplicationPortrait(
  db: ReturnType<typeof getDb>,
  portrait: {
    id: string;
    key: string;
    driver: ReturnType<typeof storageDriver>;
  },
) {
  const references = await db.revisionMedia.count({
    where: { assetId: portrait.id },
  });
  if (references) return;
  await db.mediaAsset
    .delete({ where: { id: portrait.id } })
    .catch(() => undefined);
  await removeImage(portrait.key, portrait.driver).catch(() => undefined);
}

export async function createPeopleDraftFromApplication(form: FormData) {
  const user = await requireStaff();
  if (user.role === "EDITOR") throw new Error("Not authorized.");
  const id = String(form.get("id") || "");
  const db = getDb();
  const application = await db.recruitmentApplication.findUnique({
    where: { id },
  });
  if (!application) throw new Error("Application not found.");
  if (application.personDraftId) {
    const existingDraft = await db.contentRecord.findUnique({
      where: { id: application.personDraftId },
      include: { revisions: { orderBy: { version: "desc" }, take: 1 } },
    });
    const latestRevision = existingDraft?.revisions[0];
    if (existingDraft && latestRevision && !existingDraft.archivedAt) {
      const data = parseContent("PERSON", latestRevision.payload);
      const currentImage = data.coverId
        ? await db.mediaAsset.findUnique({
            where: { id: data.coverId },
            select: { id: true },
          })
        : null;
      if (!currentImage) {
        const portrait = await createApplicationPortraitAsset(
          db,
          user.id,
          application,
          `${existingDraft.slug}-portrait.webp`,
        );
        if (portrait) {
          try {
            const revisionPayload = latestRevision.payload as { slug?: string };
            await saveContent(db, user.id, {
              id: existingDraft.id,
              version: existingDraft.version,
              kind: "PERSON",
              slug: revisionPayload.slug || existingDraft.slug,
              data: { ...data, coverId: portrait.id },
            });
          } catch (error) {
            await removeUnusedApplicationPortrait(db, portrait);
            throw error;
          }
        }
      }
    }
    revalidatePath(`/admin/people/${application.personDraftId}`);
    redirect(`/admin/people/${application.personDraftId}`);
  }

  const base =
    application.applicantName
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "applicant";
  let slug = base;
  let suffix = 2;
  while (
    await db.contentRecord.findUnique({
      where: { kind_slug: { kind: "PERSON", slug } },
    })
  ) {
    slug = `${base}-${suffix++}`;
  }

  const portrait = await createApplicationPortraitAsset(
    db,
    user.id,
    application,
    `${slug}-portrait.webp`,
  );
  const coverId = portrait?.id || "";

  let personId: string;
  try {
    const biography = application.profileSummary || application.coverLetter;
    personId = await saveContent(db, user.id, {
      kind: "PERSON",
      slug,
      version: 0,
      data: {
        title: application.applicantName,
        body: [
          `Biography:\n${biography}`,
          ...(application.profileSummary
            ? [`Application cover letter:\n${application.coverLetter}`]
            : []),
          `Applied for: ${application.positionTitle}`,
          `Location: ${application.location}`,
          `Education: ${application.education}`,
          `Qualifications: ${application.qualification}`,
          `Skills: ${application.skills}`,
          `Experience: ${application.experience}`,
          ...(application.researchInterests
            ? [`Research interests: ${application.researchInterests}`]
            : []),
          ...(application.availability
            ? [`Availability: ${application.availability}`]
            : []),
          ...(application.compensationExpectation
            ? [
                `Compensation expectation: ${application.compensationExpectation}`,
              ]
            : []),
          ...(application.linkedinUrl
            ? [`LinkedIn: ${application.linkedinUrl}`]
            : []),
          ...(application.portfolioUrl
            ? [`Portfolio: ${application.portfolioUrl}`]
            : []),
        ].join("\n\n"),
        summary: application.profileSummary,
        email: application.email,
        phone: application.phone,
        website: application.linkedinUrl || application.portfolioUrl || "",
        orcid: application.orcid,
        departmentIds: application.departmentIds,
        coverId,
      },
    });
  } catch (error) {
    if (portrait) await removeUnusedApplicationPortrait(db, portrait);
    throw error;
  }
  const linked = await db.recruitmentApplication.updateMany({
    where: { id, personDraftId: null },
    data: { personDraftId: personId },
  });
  if (!linked.count) {
    const latest = await db.recruitmentApplication.findUnique({
      where: { id },
      select: { personDraftId: true },
    });
    if (latest?.personDraftId)
      redirect(`/admin/people/${latest.personDraftId}`);
  }
  await db.auditEvent.create({
    data: {
      actorId: user.id,
      entityId: personId,
      operation: "PERSON_DRAFT_FROM_APPLICATION",
    },
  });
  revalidatePath("/admin/people");
  revalidatePath("/admin/applications");
  redirect(`/admin/people/${personId}?createdFromApplication=1`);
}
