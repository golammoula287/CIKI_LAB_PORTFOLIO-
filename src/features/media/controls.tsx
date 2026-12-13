"use client";
import { useActionState, useState, type ReactNode } from "react";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MediaImage } from "@/components/media-image";
import { useActionToast, useAdminToast } from "@/components/admin-toaster";
import { deleteMedia, setHomeHeroImages } from "@/server/actions/media";
export function UploadImage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrls = useRef<string[]>([]);
  const toast = useAdminToast();
  useEffect(() => {
    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function clearSelection() {
    setFiles([]);
    setPreviews([]);
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current = [];
    if (inputRef.current) inputRef.current.value = "";
  }

  function chooseFiles(selection: FileList | File[], append = false) {
    const incomingFiles = Array.from(selection);
    if (!incomingFiles.length) return;
    const nextFiles = append
      ? [
          ...files,
          ...incomingFiles.filter(
            (incoming) =>
              !files.some(
                (file) =>
                  file.name === incoming.name &&
                  file.size === incoming.size &&
                  file.lastModified === incoming.lastModified,
              ),
          ),
        ]
      : incomingFiles;
    let message = "";
    if (nextFiles.length > 10) {
      message = "Choose up to 10 images at a time.";
    } else if (
      nextFiles.some(
        (file) =>
          !new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type),
      )
    ) {
      message = "Choose JPEG, PNG, or WebP images only.";
    } else if (nextFiles.some((file) => file.size > 4 * 1024 * 1024)) {
      message = "Each image must be no larger than 4 MB.";
    }
    if (message) {
      clearSelection();
      setError(message);
      toast("error", message);
      return;
    }
    setError("");
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current = nextFiles.map((file) => URL.createObjectURL(file));
    setPreviews(previewUrls.current);
    setFiles(nextFiles);
    if (inputRef.current) {
      const transfer = new DataTransfer();
      nextFiles.forEach((file) => transfer.items.add(file));
      inputRef.current.files = transfer.files;
    }
  }
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);
  const formattedTotalSize =
    totalSize < 1024 * 1024
      ? `${(totalSize / 1024).toFixed(0)} KB`
      : `${(totalSize / 1024 / 1024).toFixed(1)} MB`;
  return (
    <form
      className="panel form-stack media-upload-panel"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");
        setUploadProgress("");
        try {
          if (!files.length) {
            setError("Choose an image before uploading.");
            toast("error", "Choose an image before uploading.");
            return;
          }
          const failedFiles: File[] = [];
          const failures: string[] = [];
          for (const [index, uploadFile] of files.entries()) {
            setUploadProgress(`${index + 1} of ${files.length}`);
            const body = new FormData();
            body.append("file", uploadFile);
            try {
              const response = await fetch("/api/uploads", {
                method: "POST",
                body,
              });
              const data = await response.json();
              if (!response.ok) {
                failedFiles.push(uploadFile);
                failures.push(
                  `${uploadFile.name}: ${data.error || "Upload failed."}`,
                );
              }
            } catch {
              failedFiles.push(uploadFile);
              failures.push(`${uploadFile.name}: upload failed.`);
            }
          }
          if (failedFiles.length) {
            setError(
              `${files.length - failedFiles.length} of ${files.length} uploaded. ${failures[0]}`,
            );
            toast(
              "error",
              `${failedFiles.length} image${failedFiles.length === 1 ? "" : "s"} could not be uploaded.`,
            );
            const remainingPreviews = failedFiles.map((file) => {
              const originalIndex = files.indexOf(file);
              return previews[originalIndex];
            });
            previewUrls.current.forEach((url) => {
              if (!remainingPreviews.includes(url)) URL.revokeObjectURL(url);
            });
            previewUrls.current = remainingPreviews;
            setPreviews(remainingPreviews);
            setFiles(failedFiles);
            if (inputRef.current) {
              const transfer = new DataTransfer();
              failedFiles.forEach((file) => transfer.items.add(file));
              inputRef.current.files = transfer.files;
            }
            if (failedFiles.length < files.length) router.refresh();
          } else {
            const count = files.length;
            clearSelection();
            toast(
              "success",
              `${count} image${count === 1 ? "" : "s"} uploaded successfully.`,
            );
            router.refresh();
          }
        } catch {
          setError("Upload failed. Please try again.");
          toast("error", "Upload failed. Please try again.");
        } finally {
          setPending(false);
          setUploadProgress("");
        }
      }}
    >
      <div
        className={`media-upload-dropzone${dragging ? " is-dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          chooseFiles(event.dataTransfer.files, true);
        }}
      >
        {previews.length ? (
          <div
            className="media-upload-previews"
            aria-label="Selected image previews"
          >
            {previews.map((preview, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="media-upload-preview"
                src={preview}
                alt={`Selected image ${index + 1}: ${files[index]?.name || "preview"}`}
                key={`${preview}-${index}`}
              />
            ))}
          </div>
        ) : (
          <span className="media-upload-icon" aria-hidden="true">
            ↑
          </span>
        )}
        <div className="media-upload-copy">
          <strong>
            {files.length
              ? `${files.length} image${files.length === 1 ? "" : "s"} selected`
              : "Drop images here"}
          </strong>
          <span>
            {files.length
              ? `${formattedTotalSize} total · max 10 images`
              : "or browse your device · up to 10 JPEG, PNG, or WebP images · 4 MB each"}
          </span>
        </div>
        <label className="button secondary media-browse-button">
          {files.length ? "Add more" : "Browse images"}
          <input
            ref={inputRef}
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) =>
              chooseFiles(event.currentTarget.files || [], true)
            }
          />
        </label>
        {files.length > 0 && (
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              clearSelection();
              setError("");
            }}
          >
            Clear selection
          </button>
        )}
      </div>
      <aside className="notice media-size-guide" aria-label="Image size guide">
        <strong>Image size guide</strong>
        <p>
          Home banner: landscape, around 1920 × 900 px. Mobile banner: portrait,
          around 900 × 1200 px. Album photos: use the original orientation;
          square images work well for profile portraits. Keep files under 4 MB.
        </p>
      </aside>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary" disabled={pending}>
        {pending
          ? `Uploading ${uploadProgress}…`
          : files.length
            ? `Upload ${files.length} image${files.length === 1 ? "" : "s"}`
            : "Upload images"}
      </button>
    </form>
  );
}
export function DeleteImage({
  id,
  name,
  referenced,
  isHomeBanner,
}: {
  id: string;
  name: string;
  referenced: boolean;
  isHomeBanner: boolean;
}) {
  const [state, action, pending] = useActionState(deleteMedia, { error: "" });
  useActionToast(state);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Delete “${name}” and remove it from saved content? This cannot be undone.`,
          )
        )
          event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="button danger" disabled={pending || isHomeBanner}>
        {pending ? "Deleting…" : "Delete image"}
      </button>
      {isHomeBanner ? (
        <p className="muted">
          Remove this image from the Home banner and publish that change before
          deleting it.
        </p>
      ) : referenced ? (
        <p className="muted">
          Deleting removes this image from saved content and revision history.
        </p>
      ) : null}
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}

export function HomeBannerPicker({
  initialSlides,
  mediaOptions,
  recruitmentOptions,
  id = "home-banner",
  children,
}: {
  initialSlides: BannerSlide[];
  mediaOptions: { id: string; label: string }[];
  recruitmentOptions: { href: string; label: string }[];
  id?: string;
  children: ReactNode;
}) {
  const [slides, setSlides] = useState<BannerSlide[]>(() =>
    Array.from(
      { length: 3 },
      (_, index) => initialSlides[index] || emptyBannerSlide(),
    ),
  );
  const selectedSlides = slides.filter((slide) => slide.assetId);
  const selectedIds = selectedSlides.map((slide) => slide.assetId);
  const [previewAssetId, setPreviewAssetId] = useState(
    selectedSlides[0]?.assetId || "",
  );
  const [choosingFor, setChoosingFor] = useState<number | null>(null);
  const [pendingLocalFile, setPendingLocalFile] = useState<File | null>(null);
  const [localFilePreview, setLocalFilePreview] = useState("");
  const localFilePreviewRef = useRef("");
  const [uploadingLocalFile, setUploadingLocalFile] = useState(false);
  const localFileInputRef = useRef<HTMLInputElement>(null);
  const previewSlide =
    selectedSlides.find((slide) => slide.assetId === previewAssetId) ||
    selectedSlides[0];
  const [state, action, pending] = useActionState(setHomeHeroImages, {
    error: "",
  });
  useActionToast(state);
  const toast = useAdminToast();
  useEffect(
    () => () => {
      if (localFilePreviewRef.current)
        URL.revokeObjectURL(localFilePreviewRef.current);
    },
    [],
  );
  function clearPendingLocalFile() {
    if (localFilePreviewRef.current)
      URL.revokeObjectURL(localFilePreviewRef.current);
    localFilePreviewRef.current = "";
    setLocalFilePreview("");
    setPendingLocalFile(null);
  }
  const updateSlide = (index: number, updates: Partial<BannerSlide>) => {
    setSlides((current) =>
      current.map((slide, slot) =>
        slot === index ? { ...slide, ...updates } : slide,
      ),
    );
  };

  async function uploadLocalBannerImage() {
    if (!pendingLocalFile || choosingFor === null) return;
    setUploadingLocalFile(true);
    try {
      const upload = new FormData();
      upload.set("file", pendingLocalFile);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: upload,
      });
      const result = await response.json();
      if (!response.ok || !result.id)
        throw new Error(result.error || "Image upload failed.");
      const title = pendingLocalFile.name.replace(/\.[^.]+$/, "").slice(0, 300);
      updateSlide(choosingFor, {
        assetId: String(result.id),
        mobileAssetId: "",
        link: "",
        title: "",
        alt: title,
      });
      setPreviewAssetId(String(result.id));
      clearPendingLocalFile();
      setChoosingFor(null);
      if (localFileInputRef.current) localFileInputRef.current.value = "";
      toast("success", "Banner image uploaded and selected.");
    } catch (error) {
      toast(
        "error",
        error instanceof Error ? error.message : "Image upload failed.",
      );
    } finally {
      setUploadingLocalFile(false);
    }
  }

  function cancelLocalBannerImage() {
    clearPendingLocalFile();
    setChoosingFor(null);
    if (localFileInputRef.current) localFileInputRef.current.value = "";
  }

  return (
    <>
      <form
        id={id}
        action={action}
        className="panel form-stack home-banner-editor"
      >
        <div className="home-banner-heading">
          <div>
            <h2>Home banner</h2>
            <p className="muted">
              Choose up to three slides. Each slide has its own image, title,
              alt text, and optional mobile image.
            </p>
          </div>
          <p className="muted">{selectedIds.length} of 3 slides selected</p>
        </div>
        <section
          className="home-banner-live-preview"
          aria-label="Banner preview"
        >
          {previewSlide ? (
            <>
              <MediaImage
                id={previewSlide.assetId}
                alt={previewSlide.alt || "Selected Home banner preview"}
                className="home-banner-live-image"
              />
              <div className="home-banner-live-shade" />
              <div className="home-banner-live-copy">
                <span>Home page preview</span>
                <strong>{previewSlide.title || "Your banner title"}</strong>
                {previewSlide.link && <small>View opportunity ↗</small>}
              </div>
            </>
          ) : (
            <div className="home-banner-live-empty">
              Select an image below to preview the Home banner.
            </div>
          )}
        </section>
        {selectedSlides.length > 1 && (
          <div
            className="home-banner-preview-select"
            aria-label="Preview slide"
          >
            {selectedSlides.map((slide, index) => (
              <button
                key={slide.assetId}
                type="button"
                aria-pressed={slide.assetId === previewSlide?.assetId}
                onClick={() => setPreviewAssetId(slide.assetId)}
              >
                Slide {index + 1}
              </button>
            ))}
          </div>
        )}
        <input
          ref={localFileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            if (
              !new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type)
            ) {
              toast("error", "Choose a JPEG, PNG, or WebP image.");
              event.currentTarget.value = "";
              return;
            }
            if (file.size > 4 * 1024 * 1024) {
              toast("error", "Choose an image no larger than 4 MB.");
              event.currentTarget.value = "";
              return;
            }
            if (localFilePreviewRef.current)
              URL.revokeObjectURL(localFilePreviewRef.current);
            const previewUrl = URL.createObjectURL(file);
            localFilePreviewRef.current = previewUrl;
            setLocalFilePreview(previewUrl);
            setPendingLocalFile(file);
          }}
        />
        {pendingLocalFile && localFilePreview && choosingFor !== null && (
          <div className="home-banner-file-modal-backdrop">
            <section
              className="home-banner-file-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="home-banner-file-modal-title"
            >
              <div className="home-banner-file-modal-heading">
                <div>
                  <h3 id="home-banner-file-modal-title">
                    Preview banner image
                  </h3>
                  <p className="muted">For banner slide {choosingFor + 1}</p>
                </div>
                <button
                  className="button secondary"
                  type="button"
                  disabled={uploadingLocalFile}
                  onClick={cancelLocalBannerImage}
                >
                  Close
                </button>
              </div>
              <div className="home-banner-local-preview-wrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={localFilePreview}
                  alt={`Preview of ${pendingLocalFile.name}`}
                  className="home-banner-local-preview"
                />
              </div>
              <p className="home-banner-file-name">{pendingLocalFile.name}</p>
              <div className="home-banner-file-modal-actions">
                <button
                  className="button secondary"
                  type="button"
                  disabled={uploadingLocalFile}
                  onClick={() => {
                    if (localFileInputRef.current)
                      localFileInputRef.current.value = "";
                    localFileInputRef.current?.click();
                  }}
                >
                  Choose another
                </button>
                <button
                  className="button primary"
                  type="button"
                  disabled={uploadingLocalFile}
                  onClick={() => void uploadLocalBannerImage()}
                >
                  {uploadingLocalFile ? "Uploading…" : "Use this image"}
                </button>
              </div>
            </section>
          </div>
        )}
        <div className="home-banner-slots">
          {slides.map((slide, index) => {
            return (
              <section className="home-banner-slot" key={index}>
                <header>
                  <span>0{index + 1}</span>
                  <h3>Banner slide {index + 1}</h3>
                </header>
                {slide.assetId ? (
                  <MediaImage
                    id={slide.assetId}
                    alt={slide.alt || "Selected banner image"}
                    className="home-banner-preview"
                  />
                ) : (
                  <div className="home-banner-empty">
                    Choose an image for this slide
                  </div>
                )}
                <button
                  className="button secondary home-banner-choose-image"
                  type="button"
                  onClick={() => {
                    setChoosingFor(index);
                    localFileInputRef.current?.click();
                  }}
                >
                  {slide.assetId ? "Change image" : "Choose image"}
                </button>
                <label className="field">
                  Banner title
                  <input
                    value={slide.title}
                    maxLength={300}
                    required={Boolean(slide.assetId)}
                    disabled={!slide.assetId}
                    aria-label={`Banner title for slide ${index + 1}`}
                    onChange={(event) =>
                      updateSlide(index, { title: event.target.value })
                    }
                    placeholder="Add this slide’s headline"
                  />
                </label>
                <label className="field">
                  Link to an open recruitment advert
                  <select
                    value={slide.link}
                    disabled={!slide.assetId || recruitmentOptions.length === 0}
                    aria-label={`Recruitment advert link for slide ${index + 1}`}
                    onChange={(event) =>
                      updateSlide(index, { link: event.target.value })
                    }
                  >
                    <option value="">No recruitment link</option>
                    {recruitmentOptions.map((option) => (
                      <option key={option.href} value={option.href}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <span className="muted">
                    {recruitmentOptions.length
                      ? "Selecting an advert adds a View opportunity link to this banner."
                      : "No published recruitment adverts are currently open."}
                  </span>
                </label>
                <label className="field">
                  Alt text
                  <input
                    value={slide.alt}
                    maxLength={300}
                    required={Boolean(slide.assetId)}
                    disabled={!slide.assetId}
                    aria-label={`Alt text for slide ${index + 1}`}
                    onChange={(event) =>
                      updateSlide(index, { alt: event.target.value })
                    }
                    placeholder="Describe the image"
                  />
                </label>
                <label className="field">
                  Mobile image <span className="muted">(optional)</span>
                  <select
                    value={slide.mobileAssetId}
                    disabled={!slide.assetId}
                    aria-label={`Mobile image for banner slide ${index + 1}`}
                    onChange={(event) =>
                      updateSlide(index, { mobileAssetId: event.target.value })
                    }
                  >
                    <option value="">Use the main image</option>
                    {mediaOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {slide.mobileAssetId && (
                  <div className="home-banner-mobile-preview-wrap">
                    <span className="muted">Mobile crop preview</span>
                    <MediaImage
                      id={slide.mobileAssetId}
                      alt={`Mobile image for banner slide ${index + 1}`}
                      className="home-banner-mobile-preview"
                    />
                  </div>
                )}
                {slide.assetId && (
                  <div className="home-banner-slot-actions">
                    <button
                      className="button secondary"
                      type="button"
                      disabled={index === 0}
                      onClick={() =>
                        setSlides((current) => {
                          const next = [...current];
                          [next[index - 1], next[index]] = [
                            next[index],
                            next[index - 1],
                          ];
                          return next;
                        })
                      }
                    >
                      Move up
                    </button>
                    <button
                      className="button secondary"
                      type="button"
                      onClick={() => {
                        if (previewSlide?.assetId === slide.assetId)
                          setPreviewAssetId(
                            selectedSlides.find(
                              (item) => item.assetId !== slide.assetId,
                            )?.assetId || "",
                          );
                        updateSlide(index, emptyBannerSlide());
                      }}
                    >
                      Clear slide
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
        <p>
          Choose each main banner image from your computer. The selected image
          is uploaded to the Media Library; choose a separate mobile image from
          your existing media when needed.
        </p>
        {selectedSlides.map((slide) => (
          <div hidden key={slide.assetId}>
            <input type="hidden" name="assetIds" value={slide.assetId} />
            <input
              type="hidden"
              name={`bannerTitle:${slide.assetId}`}
              value={slide.title}
            />
            <input
              type="hidden"
              name={`bannerAlt:${slide.assetId}`}
              value={slide.alt}
            />
            <input
              type="hidden"
              name={`bannerMobile:${slide.assetId}`}
              value={slide.mobileAssetId}
            />
            <input
              type="hidden"
              name={`bannerLink:${slide.assetId}`}
              value={slide.link}
            />
          </div>
        ))}
        {state.error && (
          <p role="alert" className="form-error">
            {state.error}
          </p>
        )}
        <button className="button primary" disabled={pending}>
          {pending ? "Updating banner…" : "Publish selected images"}
        </button>
      </form>
      {children}
    </>
  );
}

type BannerSlide = {
  assetId: string;
  mobileAssetId: string;
  link: string;
  title: string;
  alt: string;
};
function emptyBannerSlide(): BannerSlide {
  return { assetId: "", mobileAssetId: "", link: "", title: "", alt: "" };
}
