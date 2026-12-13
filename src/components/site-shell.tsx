import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { PublicNavigation } from "./public-navigation";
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
  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <Brand settings={settings} inverse />
          <p>{settings.description}</p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/research/departments">Research departments</Link>
          <Link href="/achievements">Achievements</Link>
          <Link href="/gallery">Photo gallery</Link>
        </div>
        <div>
          <h3>Our community</h3>
          <Link href="/members">Members</Link>
          <Link href="/advisory-panel">Advisory panel</Link>
          <Link href="/recruitment">Join the lab</Link>
        </div>
        <div>
          <h3>Information</h3>
          <Link href="/policies">Research ethics & policy</Link>
          <Link href="/contact">Contact us</Link>
          <Link href="/admin">
            Staff dashboard <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} {settings.labName}
        </span>
        <span>{settings.tagline}</span>
      </div>
    </footer>
  );
}
