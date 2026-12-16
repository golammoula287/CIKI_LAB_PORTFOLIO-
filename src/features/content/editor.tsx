"use client";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import { MediaImage } from "@/components/media-image";
import { useActionToast, useAdminToast } from "@/components/admin-toaster";
import {
  saveContentAction,
  publishContentAction,
  changeContentFromList,
} from "@/server/actions/content";
import { modules, pageKeys, type ModuleKey, type ContentData } from "./schema";
import { ResearchProfileFields } from "./research-profile-fields";
export type Choice = { id: string; label: string };

export function ContentListActions({
  module,
  id,
  version,
  canPublish,
  published,
  hasPublished,
  archived,
}: {
  module: ModuleKey;
  id: string;
  version: number;
  canPublish: boolean;
  published: boolean;
  hasPublished: boolean;
  archived: boolean;
}) {
  const [state, action, pending] = useActionState(changeContentFromList, {
    error: "",
  });
  useActionToast(state);

  return (
    <div className="people-row-actions">
      <Link
        className="button secondary"
        href={`/admin/${module}/${id}`}
        aria-label={`Edit ${modules[module].singular}`}
      >
        Edit
      </Link>
      {(["draft", "publish"] as const).map((operation) => (
        <form action={action} key={operation}>
          <input type="hidden" name="module" value={module} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={version} />
          <button
            className={`button ${operation === "publish" ? "primary" : "secondary"}`}
            name="operation"
            value={operation}
            disabled={
              pending ||
              !canPublish ||
              archived ||
              (operation === "draft" ? !hasPublished : published)
            }
            title={
              archived
                ? "Restore this item before changing publication"
                : undefined
            }
          >
            {pending
              ? "Saving…"
              : operation === "draft"
                ? "Make draft"
                : "Publish"}
          </button>
        </form>
      ))}
      {archived && <span className="badge">Archived</span>}
      {state.error && <span className="form-error">{state.error}</span>}
    </div>
  );
}

function MemberPortraitUpload({
  value,
  title,
  media,
  inputRef,
  onChange,
}: {
  value: string;
  title: string;
  media: Choice[];
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (id: string) => void;
}) {
  const [preview, setPreview] = useState("");
  const toast = useAdminToast();
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  return (
    <div className="member-portrait-uploader">
      <input type="hidden" name="coverId" value={value} />
      <label className="field">
        Upload a new portrait
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Upload member portrait"
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : "");
          }}
        />
      </label>
      <label className="field">
        Or choose an existing image
        <select
          value={value}
          onChange={(event) => {
            setPreview("");
            if (inputRef.current) inputRef.current.value = "";
            onChange(event.target.value);
          }}
        >
          <option value="">No portrait</option>
          {value && !media.some((item) => item.id === value) && (
            <option value={value}>Current portrait</option>
          )}
          {media.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <p className="muted">
        Choose an existing image or select a new portrait. New uploads are saved
        with the draft.
      </p>
      {preview ? (
        <div className="member-selection-preview-wrap">
          <span className="muted">New portrait preview</span>
          {/* Local preview of the file that will upload on save. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt={`${title || "Member"} portrait preview`}
            className="member-selection-preview"
          />
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              setPreview("");
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            Clear selected file
          </button>
        </div>
      ) : value ? (
        <div className="member-selection-preview-wrap">
          <span className="muted">Selected portrait preview</span>
          <MediaImage
            id={value}
            alt={`${title || "Member"} portrait preview`}
            className="member-selection-preview"
          />
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              onChange("");
              toast("success", "Portrait removed from this draft.");
            }}
          >
            Remove portrait
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function TextField({
  name,
  label,
  value = "",
  type = "text",
  required = false,
  multiline = false,
  placeholder,
}: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
}) {
  return (
    <label className={`field ${multiline ? "full-width" : ""}`}>
      {label}
      {multiline ? (
        <textarea
          name={name}
          defaultValue={value}
          required={required}
          maxLength={20000}
          placeholder={placeholder}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value}
          required={required}
          placeholder={placeholder}
        />
      )}
    </label>
  );
}
export function ContentEditor({
  module,
  initial,
  id,
  version,
  slug,
  media,
  departments,
  categories,
}: {
  module: ModuleKey;
  initial: ContentData;
  id?: string;
  version: number;
  slug: string;
  media: Choice[];
  departments: Choice[];
  categories: Choice[];
}) {
  const [state, action, pending] = useActionState(saveContentAction, {
    error: "",
  });
  useActionToast(state);
  const [coverId, setCoverId] = useState(initial.coverId);
  const portraitInputRef = useRef<HTMLInputElement>(null);
  const [portraitUploading, setPortraitUploading] = useState(false);
  const [portraitUploadError, setPortraitUploadError] = useState("");
  const [albumUploadIndex, setAlbumUploadIndex] = useState<number | null>(null);
  const [albumUploadError, setAlbumUploadError] = useState("");
  const [albumBatchProgress, setAlbumBatchProgress] = useState("");
  const toast = useAdminToast();
  const [sections, setSections] = useState(initial.sections);
  const kind = modules[module].kind;
  const isHome = kind === "PAGE" && slug === "home";
  const [photos, setPhotos] = useState(() =>
    isHome
      ? Array.from(
          { length: 3 },
          (_, index) =>
            initial.photos[index] ?? {
              assetId: "",
              mobileAssetId: "",
              link: "",
              alt: "",
              title: "",
              caption: "",
            },
        )
      : initial.photos,
  );
  const selectedPhotos = isHome
    ? photos.filter((photo) => photo.assetId)
    : photos;

  async function savePersonWithPortrait(event: FormEvent<HTMLFormElement>) {
    const file = portraitInputRef.current?.files?.[0];
    if (!file) return;

    event.preventDefault();
    const form = event.currentTarget;
    if (file.size > 4 * 1024 * 1024) {
      const message = "Choose a portrait image no larger than 4 MB.";
      setPortraitUploadError(message);
      toast("error", message);
      return;
    }

    setPortraitUploading(true);
    setPortraitUploadError("");
    try {
      const uploadForm = new FormData();
      uploadForm.set("file", file);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: uploadForm,
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Portrait upload failed.");

      const formData = new FormData(form);
      formData.set("coverId", String(result.id));
      setCoverId(String(result.id));
      if (portraitInputRef.current) portraitInputRef.current.value = "";
      action(formData);
    } catch (uploadError) {
      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "Portrait upload failed. Try again.";
      setPortraitUploadError(message);
      toast("error", message);
    } finally {
      setPortraitUploading(false);
    }
  }

  async function uploadAlbumPhoto(index: number, file?: File) {
    if (!file) return;
    if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type)) {
      setAlbumUploadError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAlbumUploadError("Choose an image no larger than 4 MB.");
      return;
    }
    setAlbumUploadIndex(index);
    setAlbumUploadError("");
    try {
      const upload = new FormData();
      upload.set("file", file);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: upload,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Photo upload failed.");
      setPhotos((current) =>
        current.map((photo, position) =>
          position === index
            ? {
                ...photo,
                assetId: String(result.id),
                mobileAssetId: "",
                title: photo.title || file.name.replace(/\.[^.]+$/, ""),
              }
            : photo,
        ),
      );
      toast(
        "success",
        "Photo uploaded to the media library and added to this album.",
      );
    } catch (uploadError) {
      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "Photo upload failed. Try again.";
      setAlbumUploadError(message);
      toast("error", message);
    } finally {
      setAlbumUploadIndex(null);
    }
  }

  async function uploadAlbumPhotos(selection: FileList | File[]) {
    const files = Array.from(selection);
    if (!files.length) return;
    const maxFiles = Math.min(10, 100 - photos.length);
    if (files.length > maxFiles) {
      const message = `Choose up to ${maxFiles} more photo${maxFiles === 1 ? "" : "s"} for this album.`;
      setAlbumUploadError(message);
      toast("error", message);
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type),
      )
    ) {
      const message = "Choose JPEG, PNG, or WebP images only.";
      setAlbumUploadError(message);
      toast("error", message);
      return;
    }
    if (files.some((file) => file.size > 4 * 1024 * 1024)) {
      const message = "Each photo must be no larger than 4 MB.";
      setAlbumUploadError(message);
      toast("error", message);
      return;
    }
    setAlbumUploadIndex(-1);
    setAlbumUploadError("");
    const uploadedPhotos: ContentData["photos"] = [];
    const failures: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setAlbumBatchProgress(`${index + 1} of ${files.length}`);
        try {
          const upload = new FormData();
          upload.set("file", file);
          const response = await fetch("/api/uploads", {
            method: "POST",
            body: upload,
          });
          const result = await response.json();
          if (!response.ok)
            throw new Error(result.error || "Photo upload failed.");
          const label = file.name.replace(/\.[^.]+$/, "");
          uploadedPhotos.push({
            assetId: String(result.id),
            mobileAssetId: "",
            link: "",
            alt: label,
            title: label,
            caption: "",
          });
        } catch (uploadError) {
          failures.push(
            uploadError instanceof Error
              ? `${file.name}: ${uploadError.message}`
              : `${file.name}: photo upload failed.`,
          );
        }
      }
      if (uploadedPhotos.length) {
        setPhotos((current) => [...current, ...uploadedPhotos]);
        toast(
          "success",
          `${uploadedPhotos.length} photo${uploadedPhotos.length === 1 ? "" : "s"} added to this album. Save the draft to keep the changes.`,
        );
      }
      if (failures.length) {
        const message = `${failures.length} photo${failures.length === 1 ? "" : "s"} could not be uploaded. ${failures[0]}`;
        setAlbumUploadError(message);
        toast("error", message);
      }
    } finally {
      setAlbumUploadIndex(null);
      setAlbumBatchProgress("");
    }
  }

  return (
    <form
      action={action}
      className="panel form-stack"
      onSubmit={kind === "PERSON" ? savePersonWithPortrait : undefined}
    >
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="id" value={id || ""} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="sections" value={JSON.stringify(sections)} />
      <input
        type="hidden"
        name="photos"
        value={JSON.stringify(selectedPhotos)}
      />
      <div className="form-grid">
        <TextField
          name="title"
          label={
            kind === "PERSON"
              ? "Full name"
              : kind === "FAQ"
                ? "Question"
                : "Title"
          }
          value={initial.title}
          required
        />
        {kind === "PAGE" ? (
          <label className="field">
            Page
            <select aria-label="Page" name="slug" defaultValue={slug || "home"}>
              {pageKeys.map((key) => (
                <option key={key}>{key}</option>
              ))}
            </select>
          </label>
        ) : (
          <TextField name="slug" label="URL slug" value={slug} required />
        )}
        <TextField
          name="summary"
          label={kind === "PERSON" ? "Role / affiliation" : "Short description"}
          value={initial.summary}
          multiline
        />
        <TextField
          name="body"
          label={
            kind === "PERSON"
              ? "Biography"
              : kind === "FAQ"
                ? "Answer"
                : "Main content"
          }
          value={initial.body}
          multiline
        />
        <TextField
          name="sortOrder"
          label="Display order (lower first)"
          value={initial.sortOrder}
          type="number"
        />
        {kind === "DEPARTMENT" && (
          <TextField
            name="icon"
            label="Short symbol or icon"
            value={initial.icon}
          />
        )}
        {kind === "PERSON" ? (
          <>
            <MemberPortraitUpload
              value={coverId}
              media={media}
              title={initial.title}
              inputRef={portraitInputRef}
              onChange={setCoverId}
            />
            {portraitUploadError && (
              <p className="form-error" role="alert">
                {portraitUploadError}
              </p>
            )}
          </>
        ) : (
          ((kind === "PAGE" && !isHome) ||
            kind === "DEPARTMENT" ||
            kind === "ALBUM") && (
            <>
              <label className="field">
                Cover image
                <select
                  aria-label="Cover image"
                  name="coverId"
                  value={coverId}
                  onChange={(event) => setCoverId(event.target.value)}
                >
                  <option value="">No image</option>
                  {coverId && !media.some((item) => item.id === coverId) && (
                    <option value={coverId}>Current image</option>
                  )}
                  {media.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <span className="muted">
                  Choose an existing image for this page.
                </span>
              </label>
              {coverId && (
                <div className="member-selection-preview-wrap">
                  <span className="muted">Selected image preview</span>
                  <MediaImage
                    id={coverId}
                    alt="Selected cover image preview"
                    className="member-selection-preview"
                  />
                </div>
              )}
            </>
          )
        )}
        {kind === "PERSON" && (
          <>
            <label className="field">
              Membership category
              <select
                aria-label="Membership category"
                name="categoryId"
                defaultValue={initial.categoryId}
              >
                <option value="">Advisory only / no category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="checkbox-field">
              <input
                type="checkbox"
                name="advisory"
                defaultChecked={initial.advisory}
              />
              Show on the advisory panel
            </label>
            <TextField
              name="email"
              label="Public email (optional)"
              value={initial.email}
              type="email"
            />
            <TextField
              name="phone"
              label="Phone (optional)"
              value={initial.phone}
              type="tel"
            />
            <label className="field">
              ORCID iD (optional)
              <input
                name="orcid"
                defaultValue={initial.orcid}
                placeholder="0000-0002-1825-0097"
                inputMode="numeric"
                pattern="[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9Xx]"
                title="Use the format 0000-0002-1825-0097."
              />
            </label>
            <TextField
              name="website"
              label="Personal website (optional)"
              value={initial.website}
              type="url"
            />
            <ResearchProfileFields initial={initial.researchProfiles} />
          </>
        )}
        {isHome && (
          <aside className="notice full-width">
            <strong>Homepage banner slides</strong>
            <p>
              Manage the three banner slots, titles, alt text, and mobile images
              on the{" "}
              <Link href="/admin/media/home-banner">Home banner page</Link>.
            </p>
          </aside>
        )}
        {["PERSON", "POSITION"].includes(kind) && (
          <fieldset className="full-width">
            <legend>Research departments</legend>
            {departments.length ? (
              departments.map((d) => (
                <label className="checkbox-field" key={d.id}>
                  <input
                    type="checkbox"
                    name="departmentIds"
                    value={d.id}
                    defaultChecked={initial.departmentIds.includes(d.id)}
                  />
                  {d.label}
                </label>
              ))
            ) : (
              <p className="muted">Create departments first.</p>
            )}
          </fieldset>
        )}
        {kind === "POSITION" && (
          <>
            <p className="muted full-width">
              Recruitment advert details. Publish this position to advertise it
              and accept applications from the public portal.
            </p>
            <TextField
              name="positionType"
              label="Employment / opportunity type"
              value={initial.positionType}
              placeholder="Trainee, full-time, internship, contract…"
            />
            <TextField
              name="location"
              label="Position location (optional)"
              value={initial.location}
              placeholder="City, campus, or region"
            />
            <TextField
              name="workMode"
              label="Work arrangement / remote option (optional)"
              value={initial.workMode}
              placeholder="On-site, hybrid, or remote"
            />
            <TextField
              name="hoursPerWeek"
              label="Hours per week (optional)"
              value={initial.hoursPerWeek}
              placeholder="e.g. 20 hours"
            />
            <TextField
              name="compensation"
              label="Stipend / compensation (optional)"
              value={initial.compensation}
              placeholder="Optional; include currency and range"
            />
            <TextField
              name="responsibilities"
              label="Role responsibilities"
              value={initial.responsibilities}
              multiline
            />
            <TextField
              name="eligibility"
              label="Eligibility criteria"
              value={initial.eligibility}
              multiline
            />
            <TextField
              name="benefits"
              label="Benefits"
              value={initial.benefits}
              multiline
            />
            <TextField
              name="howToApply"
              label="How to apply"
              value={initial.howToApply}
              multiline
            />
            <TextField
              name="applyUrl"
              label="External application URL (optional)"
              value={initial.applyUrl}
              type="url"
            />
            <TextField
              name="deadline"
              label="Application deadline (UTC)"
              value={
                initial.deadline
                  ? new Date(initial.deadline).toISOString().slice(0, 16)
                  : ""
              }
              type="datetime-local"
            />
            <label className="checkbox-field">
              <input
                name="closed"
                type="checkbox"
                defaultChecked={initial.closed}
              />
              Close this position
            </label>
          </>
        )}
        {kind === "ALBUM" && (
          <TextField
            name="eventDate"
            label="Event date"
            value={initial.eventDate}
            type="date"
          />
        )}
        <TextField
          name="seoTitle"
          label="SEO title (optional)"
          value={initial.seoTitle}
        />
        <TextField
          name="seoDescription"
          label="SEO description (optional)"
          value={initial.seoDescription}
          multiline
        />
      </div>
      {kind === "PAGE" && (
        <fieldset>
          <legend>Content sections</legend>
          {sections.map((section, index) => (
            <div className="repeat-row" key={index}>
              <label className="field">
                Heading
                <input
                  required
                  value={section.heading}
                  onChange={(e) =>
                    setSections(
                      sections.map((s, i) =>
                        i === index ? { ...s, heading: e.target.value } : s,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Content
                <textarea
                  required
                  value={section.body}
                  onChange={(e) =>
                    setSections(
                      sections.map((s, i) =>
                        i === index ? { ...s, body: e.target.value } : s,
                      ),
                    )
                  }
                />
              </label>
              <button
                className="button secondary"
                type="button"
                onClick={() =>
                  setSections(sections.filter((_, i) => i !== index))
                }
              >
                Remove section {index + 1}
              </button>
            </div>
          ))}
          <button
            className="button secondary"
            type="button"
            disabled={sections.length >= 30}
            onClick={() =>
              setSections([...sections, { heading: "", body: "" }])
            }
          >
            Add section +
          </button>
        </fieldset>
      )}
      {kind === "ALBUM" && (
        <fieldset className="album-photo-fieldset">
          <legend>{isHome ? "Home banner images" : "Album photos"}</legend>
          <p className="muted album-photo-intro">
            {isHome
              ? "Choose up to three images and set each slide’s title and alt text."
              : "Upload a photo here or choose an existing image. Add alt text and arrange photos in display order."}
          </p>
          {albumUploadError && (
            <p className="form-error" role="alert">
              {albumUploadError}
            </p>
          )}
          {!isHome && (
            <label className="album-photo-upload-button">
              {albumUploadIndex === -1
                ? `Uploading ${albumBatchProgress}…`
                : "Upload multiple photos"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={albumUploadIndex !== null || photos.length >= 100}
                onChange={(event) => {
                  void uploadAlbumPhotos(event.currentTarget.files || []);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          )}
          {photos.map((photo, index) => (
            <div
              className={`repeat-row album-photo-card${photo.assetId ? " has-image" : ""}`}
              key={index}
            >
              <div className="album-photo-card-heading">
                <strong>Photo {String(index + 1).padStart(2, "0")}</strong>
                <span>
                  {photo.assetId ? "Image selected" : "No image selected"}
                </span>
              </div>
              {photo.assetId ? (
                <MediaImage
                  id={photo.assetId}
                  alt={photo.alt || "Selected album photo preview"}
                  className="album-photo-preview"
                />
              ) : (
                <div className="album-photo-empty">
                  Photo preview appears here
                </div>
              )}
              {!isHome && (
                <label className="album-photo-upload-button">
                  {albumUploadIndex === index
                    ? "Uploading photo…"
                    : "Upload a photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={albumUploadIndex !== null}
                    onChange={(event) => {
                      void uploadAlbumPhoto(
                        index,
                        event.currentTarget.files?.[0],
                      );
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              )}
              <label className="field">
                {isHome
                  ? `Banner image ${index + 1}`
                  : "Choose an existing image"}
                <select
                  aria-label={isHome ? `Image ${index + 1}` : "Image"}
                  required={!isHome}
                  value={photo.assetId}
                  onChange={(e) =>
                    setPhotos(
                      photos.map((p, i) =>
                        i !== index
                          ? p
                          : e.target.value || !isHome
                            ? { ...p, assetId: e.target.value }
                            : {
                                assetId: "",
                                mobileAssetId: "",
                                link: "",
                                alt: "",
                                title: "",
                                caption: "",
                              },
                      ),
                    )
                  }
                >
                  <option value="">
                    {isHome ? "No image selected" : "Choose an image"}
                  </option>
                  {photo.assetId &&
                    !media.some((item) => item.id === photo.assetId) && (
                      <option value={photo.assetId}>
                        Recently uploaded image
                      </option>
                    )}
                  {media.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Mobile image (optional)
                <select
                  aria-label={`Mobile image ${index + 1}`}
                  value={photo.mobileAssetId || ""}
                  onChange={(e) =>
                    setPhotos(
                      photos.map((p, i) =>
                        i === index
                          ? { ...p, mobileAssetId: e.target.value }
                          : p,
                      ),
                    )
                  }
                >
                  <option value="">Use the main image</option>
                  {media.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <span className="muted">
                  Upload the mobile version from the Media Upload page first.
                </span>
                {photo.mobileAssetId && (
                  <MediaImage
                    id={photo.mobileAssetId}
                    alt={`Mobile photo preview ${index + 1}`}
                    className="home-banner-mobile-preview"
                  />
                )}
              </label>
              <label className="field">
                Alt text
                <input
                  disabled={isHome && !photo.assetId}
                  required={!isHome || Boolean(photo.assetId)}
                  value={photo.alt}
                  onChange={(e) =>
                    setPhotos(
                      photos.map((p, i) =>
                        i === index ? { ...p, alt: e.target.value } : p,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                {isHome ? "Banner title" : "Image title"}
                <input
                  disabled={isHome && !photo.assetId}
                  maxLength={300}
                  required={isHome && Boolean(photo.assetId)}
                  value={photo.title || ""}
                  onChange={(e) =>
                    setPhotos(
                      photos.map((p, i) =>
                        i === index ? { ...p, title: e.target.value } : p,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Caption
                <input
                  disabled={isHome && !photo.assetId}
                  value={photo.caption}
                  onChange={(e) =>
                    setPhotos(
                      photos.map((p, i) =>
                        i === index ? { ...p, caption: e.target.value } : p,
                      ),
                    )
                  }
                />
              </label>
              <div className="editor-actions">
                <button
                  className="button secondary"
                  type="button"
                  disabled={index === 0 || (isHome && !photo.assetId)}
                  onClick={() => {
                    const next = [...photos];
                    [next[index - 1], next[index]] = [
                      next[index],
                      next[index - 1],
                    ];
                    setPhotos(next);
                  }}
                >
                  Move up
                </button>
                {isHome ? (
                  photo.assetId && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() =>
                        setPhotos(
                          photos.map((p, i) =>
                            i === index
                              ? {
                                  assetId: "",
                                  mobileAssetId: "",
                                  link: "",
                                  alt: "",
                                  title: "",
                                  caption: "",
                                }
                              : p,
                          ),
                        )
                      }
                    >
                      Remove banner image {index + 1}
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() =>
                      setPhotos(photos.filter((_, i) => i !== index))
                    }
                  >
                    Remove photo {index + 1}
                  </button>
                )}
              </div>
            </div>
          ))}
          {!isHome && (
            <button
              type="button"
              className="button secondary"
              disabled={photos.length >= 100}
              onClick={() =>
                setPhotos([
                  ...photos,
                  {
                    assetId: "",
                    mobileAssetId: "",
                    link: "",
                    alt: "",
                    title: "",
                    caption: "",
                  },
                ])
              }
            >
              Add photo +
            </button>
          )}
        </fieldset>
      )}
      <p className="muted">
        Text is rendered as plain text with paragraphs. HTML and scripts are not
        executed. Slug changes take effect on publication and preserve the
        previous URL as a redirect.
      </p>
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      <button
        disabled={pending || portraitUploading}
        className="button primary"
      >
        {portraitUploading
          ? "Uploading portrait and saving…"
          : pending
            ? "Saving…"
            : "Save private draft"}
      </button>
    </form>
  );
}
export function ContentPublication({
  module,
  id,
  version,
  archived,
}: {
  module: ModuleKey;
  id: string;
  version: number;
  archived: boolean;
}) {
  const [state, action, pending] = useActionState(publishContentAction, {
    error: "",
  });
  useActionToast(state);
  return (
    <form action={action} className="panel form-stack">
      <input name="module" type="hidden" value={module} />
      <input name="id" type="hidden" value={id} />
      <input name="version" type="hidden" value={version} />
      <h2>Publication</h2>
      <p>
        Actions apply to the saved preview. Save changes before publishing.
        Restoring an archived record returns it to a private draft.
      </p>
      <div className="editor-actions">
        {archived ? (
          <button
            className="button primary"
            name="operation"
            value="restore"
            disabled={pending}
          >
            Restore to draft
          </button>
        ) : (
          <>
            <button
              className="button primary"
              name="operation"
              value="publish"
              disabled={pending}
            >
              Publish saved revision
            </button>
            <button
              className="button danger"
              name="operation"
              value="archive"
              disabled={pending}
            >
              Archive
            </button>
          </>
        )}
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
