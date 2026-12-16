import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
export default function NotFound() {
  return (
    <main id="main" className="container page-section">
      <PageHeading
        title="Page not found"
        description="This page does not exist or is no longer available."
      />
      <Link className="button primary" href="/">
        Return to the lab
      </Link>
    </main>
  );
}
