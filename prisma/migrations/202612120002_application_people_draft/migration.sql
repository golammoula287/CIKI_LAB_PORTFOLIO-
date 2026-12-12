ALTER TABLE "RecruitmentApplication" ADD COLUMN "personDraftId" TEXT;

CREATE UNIQUE INDEX "RecruitmentApplication_personDraftId_key" ON "RecruitmentApplication"("personDraftId");

ALTER TABLE "RecruitmentApplication" ADD CONSTRAINT "RecruitmentApplication_personDraftId_fkey" FOREIGN KEY ("personDraftId") REFERENCES "ContentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
