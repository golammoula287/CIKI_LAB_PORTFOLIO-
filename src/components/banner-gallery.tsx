"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";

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
  const activePhoto = photos[activeIndex] ?? photos[0];

  useEffect(() => {
    if (photos.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % photos.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [photos.length, paused]);

  if (!activePhoto) return null;
  const title = (activePhoto.title || fallbackTitle).split("\n");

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
      <div
        className="banner-photo-stage"
        role="img"
        aria-label={activePhoto.alt || "Featured research image"}
      >
        <picture>
          {activePhoto.mobileId && (
            <source
              media="(max-width: 760px)"
              srcSet={`/api/media/${activePhoto.mobileId}`}
            />
          )}
          <Image
            key={activePhoto.id}
            src={`/api/media/${activePhoto.id}`}
            alt={activePhoto.alt}
            fill
            sizes="100vw"
            unoptimized
            loading="eager"
          />
        </picture>
      </div>
      <div className="intro-copy-layer">
        <div className="container intro-layout">
          <div className="intro-copy">
            <h1>
              {title.map((line, index) => (
                <span key={`${activePhoto.id}-${index}`}>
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
                href={activePhoto.link || "/members"}
                className="intro-link"
              >
                {activePhoto.link ? "View opportunity" : "Meet the community"}{" "}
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
              aria-pressed={index === activeIndex}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
