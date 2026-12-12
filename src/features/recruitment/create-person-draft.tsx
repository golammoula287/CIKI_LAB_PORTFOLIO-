import Link from "next/link";
import { createPeopleDraftFromApplication } from "@/server/actions/applications";

export function CreatePeopleDraft({
  applicationId,
  personDraftId,
}: {
  applicationId: string;
  personDraftId: string | null;
}) {
  if (personDraftId) {
    return (
      <Link
        className="button secondary"
        href={`/admin/people/${personDraftId}`}
      >
        Edit People draft
      </Link>
    );
  }
  return (
    <form action={createPeopleDraftFromApplication}>
      <input type="hidden" name="id" value={applicationId} />
      <button className="button secondary">Create People draft</button>
    </form>
  );
}
