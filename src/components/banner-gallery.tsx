"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type BannerPhoto = {
  id: string;
  mobileId: string;
  alt: string;
  title: string;
  link?: string;
};
export function BannerGallery({
  photos,
  fallbackTitle,
  description,
  institution,
}: {
  photos: BannerPhoto[];
  fallbackTitle: string;
  description: string;
  institution: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const loadedIds = useRef(new Set<string>());
  const pendingIndex = useRef<number | null>(null);
  const visibleIndex = photos[activeIndex] ? activeIndex : 0;
  const activePhoto = photos[visibleIndex];

  function selectSlide(index: number) {
    const photo = photos[index];
    if (!photo || index === visibleIndex) return;
    if (loadedIds.current.has(photo.id)) {
      pendingIndex.current = null;
      setActiveIndex(index);
    } else {
      pendingIndex.current = index;
    }
  }

  function markLoaded(index: number, id: string) {
    loadedIds.current.add(id);
    if (pendingIndex.current === index) {
      pendingIndex.current = null;
      setActiveIndex(index);
    }
  }

  useEffect(() => {
    if (photos.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (pendingIndex.current !== null) return;
      const next = (visibleIndex + 1) % photos.length;
      const photo = photos[next];
      if (loadedIds.current.has(photo.id)) setActiveIndex(next);
      else pendingIndex.current = next;
    }, 6000);
    return () => window.clearInterval(timer);
  }, [photos, visibleIndex, paused]);

  const title = (activePhoto?.title || fallbackTitle).split("\n");

  return (
    <div
      className="banner-gallery"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPaused(false);
      }}
    >
      {activePhoto && (
        <div
          className="banner-photo-stage"
          role="img"
          aria-label={activePhoto.alt || "Featured research image"}
        >
          {photos.map((photo, index) => (
            <picture
              className={`banner-photo${index === visibleIndex ? " is-active" : ""}`}
              key={photo.id}
            >
              {photo.mobileId && (
                <source
                  media="(max-width: 760px)"
                  srcSet={`/api/media/${photo.mobileId}`}
                />
              )}
              <Image
                src={`/api/media/${photo.id}`}
                alt=""
                fill
                sizes="100vw"
                unoptimized
                loading="eager"
                fetchPriority={index === 0 ? "high" : "low"}
                onLoad={() => markLoaded(index, photo.id)}
              />
            </picture>
          ))}
        </div>
      )}
      <div className="intro-copy-layer">
        <div className="container intro-layout">
          <div className="intro-copy">
            <h1>
              {title.map((line, index) => (
                <span key={`${activePhoto?.id ?? "default"}-${index}`}>
                  {index === title.length - 1 && title.length > 1 ? (
                    <em>{line}</em>
                  ) : (
                    line
                  )}
                </span>
              ))}
            </h1>
            <p className="intro-description">{description}</p>
            <div className="intro-actions">
              <a href="#research-areas" className="button primary">
                Explore our research <ArrowDown size={16} aria-hidden="true" />
              </a>
              <Link
                href={activePhoto?.link || "/members"}
                className="intro-link"
              >
                {activePhoto?.link ? "View opportunity" : "Meet the community"}{" "}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <p className="intro-institution">{institution}</p>
          </div>
        </div>
      </div>
      {photos.length > 1 && (
        <div
          className="banner-slide-controls"
          role="group"
          aria-label="Choose a banner image"
        >
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              className="banner-slide-control"
              aria-label={`Show image ${index + 1}: ${photo.alt}`}
              aria-pressed={index === visibleIndex}
              onClick={() => selectSlide(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
