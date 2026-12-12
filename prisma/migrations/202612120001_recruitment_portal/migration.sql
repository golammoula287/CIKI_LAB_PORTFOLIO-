CREATE TYPE "RecruitmentApplicationStatus" AS ENUM ('NEW', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'REJECTED', 'HIRED');

CREATE TABLE "RecruitmentApplication" (
  "id" TEXT NOT NULL,
  "positionId" TEXT NOT NULL,
  "positionTitle" TEXT NOT NULL,
  "applicantName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "education" TEXT NOT NULL,
  "experience" TEXT NOT NULL,
  "linkedinUrl" TEXT NOT NULL,
  "portfolioUrl" TEXT NOT NULL,
  "coverLetter" TEXT NOT NULL,
  "resumeName" TEXT,
  "resumeType" TEXT,
  "resumeData" BYTEA,
  "status" "RecruitmentApplicationStatus" NOT NULL DEFAULT 'NEW',
  "consentAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RecruitmentApplication_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RecruitmentApplication_positionId_createdAt_idx" ON "RecruitmentApplication"("positionId", "createdAt");
CREATE INDEX "RecruitmentApplication_status_createdAt_idx" ON "RecruitmentApplication"("status", "createdAt");
CREATE INDEX "RecruitmentApplication_email_createdAt_idx" ON "RecruitmentApplication"("email", "createdAt");

ALTER TABLE "RecruitmentApplication" ADD CONSTRAINT "RecruitmentApplication_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "ContentRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
