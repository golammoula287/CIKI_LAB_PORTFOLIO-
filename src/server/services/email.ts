import "server-only";
import nodemailer from "nodemailer";

type EmailEnvironment = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
};

function getEmailEnvironment(): EmailEnvironment | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } =
    process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM)
    return null;
  const port = Number(SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return {
    host: SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    user: SMTP_USER,
    password: SMTP_PASSWORD,
    from: SMTP_FROM,
  };
}

export async function sendEmail(message: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}) {
  const config = getEmailEnvironment();
  if (!config) throw new Error("SMTP_NOT_CONFIGURED");
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: { user: config.user, pass: config.password },
  });
  await transporter.sendMail({
    from: config.from,
    to: message.to,
    replyTo: message.replyTo,
    subject: message.subject,
    text: message.text,
  });
}

export async function sendApplicationEmails(input: {
  applicantName: string;
  applicantEmail: string;
  positionTitle: string;
  applicationId: string;
}) {
  const config = getEmailEnvironment();
  if (!config) return { configured: false, sent: false };
  const staffAddress = process.env.SMTP_RECRUITMENT_TO?.trim();
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const messages = [
    sendEmail({
      to: input.applicantEmail,
      subject: `Application received: ${input.positionTitle}`,
      text: `Dear ${input.applicantName},\n\nThank you for applying for ${input.positionTitle} at CIKI. We have received your application and our team will review it.\n\nRegards,\nCIKI Recruitment Team`,
    }),
    ...(staffAddress
      ? [
          sendEmail({
            to: staffAddress,
            subject: `New application: ${input.positionTitle}`,
            text: `A new application was received.\n\nCandidate: ${input.applicantName}\nEmail: ${input.applicantEmail}\nPosition: ${input.positionTitle}\n\nReview application: ${appUrl}/admin/applications/${encodeURIComponent(input.applicationId)}`,
          }),
        ]
      : []),
  ];
  const outcomes = await Promise.allSettled(messages);
  return {
    configured: true,
    sent:
      outcomes.every((outcome) => outcome.status === "fulfilled") &&
      Boolean(staffAddress),
    applicantSent: outcomes[0]?.status === "fulfilled",
    staffConfigured: Boolean(staffAddress),
    staffSent: staffAddress ? outcomes[1]?.status === "fulfilled" : false,
  };
}
