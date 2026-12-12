ALTER TABLE "RecruitmentApplication"
  ADD COLUMN "profileSummary" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "orcid" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "researchInterests" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "departmentIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "availability" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "compensationExpectation" TEXT NOT NULL DEFAULT '';
