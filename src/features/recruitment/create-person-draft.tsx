import { createPeopleDraftFromApplication } from "@/server/actions/applications";

export function CreatePeopleDraft({
  applicationId,
  personDraftId,
}: {
  applicationId: string;
  personDraftId: string | null;
}) {
  return (
    <form action={createPeopleDraftFromApplication}>
      <input type="hidden" name="id" value={applicationId} />
      <button className="button secondary">
        {personDraftId ? "Edit People draft" : "Create People draft"}
      </button>
    </form>
  );
}
