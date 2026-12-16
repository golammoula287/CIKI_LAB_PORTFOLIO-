import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { PublicNavigation } from "./public-navigation";
import { FooterSocialLinks } from "./footer-social-links";
import {
  centreNameLines,
  defaultSettings,
  type SettingsData,
} from "@/features/settings/schema";
import { MediaImage } from "./media-image";
export function Brand({
  settings = defaultSettings,
  inverse = false,
  horizontal = false,
}: {
  settings?: SettingsData;
  inverse?: boolean;
  horizontal?: boolean;
}) {
  if (horizontal) {
    return (
      <Link href="/" className="brand brand-lockup">
        <Image
          src="/brand/ciki-wordmark.png"
          alt="CIKI"
          width={555}
          height={200}
          sizes="(max-width: 580px) 72px, 112px"
          className="brand-lockup-mark"
          preload
        />
        <span className="brand-lockup-title">
          {centreNameLines[0]}
          <br />
          {centreNameLines[1]}
        </span>
      </Link>
    );
  }

  return (
    <Link href="/" className="brand" aria-label={`${settings.labName} home`}>
      {settings.logoId ? (
        <span className="brand-icon">
          <MediaImage id={settings.logoId} alt="" className="brand-logo" />
        </span>
      ) : (
        <Image
          src={
            inverse
              ? "/brand/ciki-wordmark-reversed.png"
              : "/brand/ciki-wordmark.png"
          }
          alt=""
          width={555}
          height={200}
          sizes="160px"
          className="brand-wordmark"
        />
      )}
      <span className="brand-description">
        {(settings.logoId ||
          !["CIKI", "CIKI Lab"].includes(settings.labName)) && (
          <span className="brand-name">{settings.labName}</span>
        )}
        <small>{settings.tagline}</small>
      </span>
    </Link>
  );
}
export function Header({
  settings = defaultSettings,
}: {
  settings?: SettingsData;
}) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand horizontal />
        <PublicNavigation
          labels={{
            research: settings.researchLabel,
            achievements: settings.achievementsLabel,
            members: settings.membersLabel,
            recruitment: settings.recruitmentLabel,
            about: settings.aboutLabel,
          }}
        />
      </div>
    </header>
  );
}

export function Footer({
  settings = defaultSettings,
}: {
  settings?: SettingsData;
}) {
  const phone = settings.phone;
  const phoneHref = phone.replace(/[^+\d]/g, "");
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Brand settings={settings} inverse />
        </div>
        <div className="footer-contact">
          <h2>Contact</h2>
          {(settings.office || phone || settings.email) && (
            <address>
              {settings.office && (
                <p className="preserve-lines">{settings.office}</p>
              )}
              {phone &&
                (/\d/.test(phoneHref) ? (
                  <a href={`tel:${phoneHref}`}>{phone}</a>
                ) : (
                  <span>{phone}</span>
                ))}
              {settings.email && (
                <a href={`mailto:${settings.email}`}>{settings.email}</a>
              )}
            </address>
          )}
          <Link className="footer-contact-link" href="/contact">
            Contact form
          </Link>
          <FooterSocialLinks links={settings.socialLinks} />
        </div>
        <nav aria-labelledby="footer-explore-heading">
          <h2 id="footer-explore-heading">Explore</h2>
          <div className="footer-links">
            <Link href="/research/departments">Research departments</Link>
            <Link href="/achievements">Achievements</Link>
            <Link href="/gallery">Photo gallery</Link>
          </div>
        </nav>
        <nav aria-labelledby="footer-community-heading">
          <h2 id="footer-community-heading">Community</h2>
          <div className="footer-links">
            <Link href="/members">Members</Link>
            <Link href="/advisory-panel">Advisory panel</Link>
            <Link href="/recruitment">Join the lab</Link>
            <Link href="/policies">Research ethics & policy</Link>
          </div>
        </nav>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} {settings.labName}
        </span>
        <Link href="/admin">
          Staff dashboard <ArrowUpRight size={12} aria-hidden="true" />
        </Link>
      </div>
    </footer>
  );
}
