import Link from "next/link";
import { BannerGallery } from "@/components/banner-gallery";
import { MediaImage } from "@/components/media-image";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { getPublicContent, publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { ContentView } from "@/components/content-view";
import { pageDefaults } from "@/lib/page-defaults";
import { centreName } from "@/features/settings/schema";
import { getPublishedAchievements } from "@/server/services/achievements";
import "./home.css";

export async function generateMetadata() {
  const home = await getPublicContent("PAGE", "home");
  return contentMetadata("/", "Research & Discovery", home?.data);
}
export default async function Home() {
  const [home, research, members, achievements, opportunities, photoAlbums] =
    await Promise.all([
      getPublicContent("PAGE", "home"),
      publicContent("DEPARTMENT", { limit: 6 }),
      publicContent("PERSON", { advisory: false, limit: 1 }),
      getPublishedAchievements({}, 1),
      publicContent("POSITION", { open: true, limit: 1 }),
      publicContent("ALBUM", { limit: 6 }),
    ]);
  const candidates = [
    ...(home?.data.photos.map((photo) => ({
      id: photo.assetId,
      mobileId: photo.mobileAssetId,
      alt: photo.alt,
      title: photo.title,
      link: photo.link || "",
    })) || []),
    ...(home?.data.coverId
      ? [
          {
            id: home.data.coverId,
            mobileId: "",
            alt: home.data.title,
            title: "",
            link: "",
          },
        ]
      : []),
  ];
  const bannerPhotos = candidates
    .filter(
      (photo, index) =>
        candidates.findIndex((candidate) => candidate.id === photo.id) ===
        index,
    )
    .slice(0, 3);
  const galleryAlbums = photoAlbums.entries.filter(
    (album) => album.data.coverId || album.data.photos.length > 0,
  );
  return (
    <div className="ciki-home">
      <section className="home-opening" aria-label="CIKI at a glance">
        <div className="ciki-intro">
          {bannerPhotos.length > 0 && (
            <div className="intro-background">
              <BannerGallery
                photos={bannerPhotos}
                fallbackTitle={home?.data.title || pageDefaults.home.title}
                description={
                  home?.data.summary || pageDefaults.home.description
                }
                institution={centreName}
              />
            </div>
          )}
        </div>
        <div className="container home-impact">
          <Link href="/members" className="home-impact-item">
            <strong>{members.total}</strong>
            <span>Community members</span>
          </Link>
          <Link href="/research/departments" className="home-impact-item">
            <strong>{research.total}</strong>
            <span>Research areas</span>
          </Link>
          <Link href="/achievements" className="home-impact-item">
            <strong>{achievements.total}</strong>
            <span>Research outputs</span>
          </Link>
          <Link href="/recruitment" className="home-impact-item">
            <strong>{opportunities.total}</strong>
            <span>Open opportunities</span>
          </Link>
        </div>
      </section>
      <nav className="home-sections" aria-label="Homepage sections">
        <div className="container">
          <span>Explore CIKI</span>
          <a href="#research-areas">Research</a>
          <a href="#community">Community</a>
          <a href="#publications">Publications</a>
          <a href="#opportunities">
            Opportunities <ArrowDown size={13} aria-hidden="true" />
          </a>
        </div>
      </nav>
      {home &&
        (home.data.coverId ||
          home.data.body.trim() ||
          home.data.sections.length > 0) && (
          <section className="container ciki-content">
            <ContentView
              kind="PAGE"
              data={{ ...home.data, summary: "" }}
              optimizedImages
            />
          </section>
        )}
      <section
        id="research-areas"
        className="container ciki-research"
        tabIndex={-1}
      >
        <div className="editorial-heading">
          <div>
            <span className="section-label">01 / RESEARCH</span>
            <h2>Ideas across disciplines.</h2>
          </div>
          <p>
            Explore {research.total} research directions, connected by a shared
            curiosity about intelligent computing.
          </p>
        </div>
        <div className="research-directory">
          {research.entries.map((department, index) => (
            <Link
              key={department.id}
              href={`/research/${department.slug}`}
              className="directory-entry"
            >
              <span className="directory-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>{department.data.title}</h3>
                <p>{department.data.summary}</p>
              </div>
              <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ))}
        </div>
        <Link href="/research/departments" className="editorial-link">
          All research departments <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
      <section id="community" className="ciki-community" tabIndex={-1}>
        <div className="container community-layout">
          <div>
            <span className="section-label">02 / OUR COMMUNITY</span>
            <h2>
              Good questions.
              <br />
              <em>Shared possibilities.</em>
            </h2>
            <p>
              Discover the people, principles, and research directions that
              shape CIKI.
            </p>
          </div>
          <div className="community-directory">
            {[
              {
                href: "/members",
                title: "Our members",
                description: "Meet the research community.",
              },
              {
                href: "/advisory-panel",
                title: "Advisory panel",
                description: "The people guiding our work.",
              },
              {
                href: "/about",
                title: "About CIKI",
                description: "Our introduction, mission, and vision.",
              },
              {
                href: "/policies",
                title: "Research ethics & policy",
                description: "The principles behind our research.",
              },
            ].map((item) => (
              <Link key={item.href} href={item.href}>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <ArrowUpRight size={18} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section
        id="publications"
        className="container ciki-output"
        tabIndex={-1}
      >
        <div className="editorial-heading">
          <div>
            <span className="section-label">03 / RESEARCH OUTPUT</span>
            <h2>Knowledge worth sharing.</h2>
          </div>
          <Link href="/achievements" className="editorial-link">
            Explore achievements <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="publication-directory">
          {[
            { label: "Conference papers", type: "CONFERENCE" },
            { label: "Journal articles", type: "JOURNAL" },
            { label: "Book chapters", type: "BOOK_CHAPTER" },
            { label: "Patents", type: "PATENT" },
          ].map((item) => (
            <Link key={item.type} href={`/achievements?type=${item.type}`}>
              <h3>{item.label}</h3>
              <ArrowUpRight size={18} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <section
        className="ciki-photo-gallery"
        aria-labelledby="photo-gallery-title"
      >
        <div className="container">
          <div className="editorial-heading">
            <div>
              <span className="section-label">04 / PHOTO GALLERY</span>
              <h2 id="photo-gallery-title">A closer look at our community.</h2>
            </div>
            <Link href="/gallery" className="editorial-link">
              View all albums <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          {galleryAlbums.length ? (
            <div className="home-gallery-grid">
              {galleryAlbums.slice(0, 5).map((album) => {
                const coverId =
                  album.data.coverId || album.data.photos[0]?.assetId;
                if (!coverId) return null;
                return (
                  <Link
                    href={`/gallery/${album.slug}`}
                    className="home-gallery-card"
                    key={album.id}
                  >
                    <MediaImage
                      id={coverId}
                      alt={album.data.title}
                      className="home-gallery-image"
                      optimized
                      sizes="(max-width: 580px) 100vw, (max-width: 1000px) 50vw, 33vw"
                    />
                    <span className="home-gallery-card-copy">
                      <strong>{album.data.title}</strong>
                      <small>{album.data.photos.length} photos</small>
                    </span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="home-gallery-empty">
              Photo albums will appear here as they are published.
            </p>
          )}
        </div>
      </section>
      <section
        id="opportunities"
        className="container ciki-invitation"
        tabIndex={-1}
      >
        <span className="section-label">YOUR NEXT CHAPTER</span>
        <h2>
          Bring a question.
          <br />
          <em>Find your community.</em>
        </h2>
        <p>
          Explore membership, research opportunities, and how to get involved.
        </p>
        <Link href="/recruitment" className="button primary">
          Explore opportunities <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
