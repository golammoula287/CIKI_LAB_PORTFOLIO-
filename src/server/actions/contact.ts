"use server";

import { z } from "zod";
import { getDb } from "@/server/db";
import { getSettings } from "@/server/services/content";
import { sendEmail } from "@/server/services/email";

const contactSchema = z.object({
  name: z.string().max(120).trim().min(1),
  email: z.string().max(254).trim().pipe(z.email()),
  subject: z
    .string()
    .max(150)
    .trim()
    .min(1)
    .regex(/^[^\r\n]+$/),
  message: z.string().max(5000).trim().min(1),
});

type Fields = z.infer<typeof contactSchema>;

type ContactState = {
  error?: string;
  sent?: boolean;
  fields?: Fields;
};

function readField(formData: FormData, name: keyof Fields, maxLength: number) {
  const value = formData.get(name);
  return typeof value === "string" ? value.slice(0, maxLength + 1) : "";
}

export async function submitContact(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  if (formData.get("website")) return { sent: true };

  const fields = {
    name: readField(formData, "name", 120),
    email: readField(formData, "email", 254),
    subject: readField(formData, "subject", 150),
    message: readField(formData, "message", 5000),
  };
  const result = contactSchema.safeParse(fields);
  if (!result.success) {
    return {
      error:
        "Check that every field is filled in and your email address is valid.",
      fields,
    };
  }

  try {
    await getDb().contactMessage.create({
      data: result.data,
      select: { id: true },
    });
  } catch {
    return {
      error: "We couldn’t send your message. Please try again later.",
      fields,
    };
  }

  const { name, email, subject, message } = result.data;
  try {
    const to =
      process.env.SMTP_CONTACT_TO?.trim() || (await getSettings()).data.email;
    if (to) {
      await sendEmail({
        to,
        replyTo: email,
        subject: `Website inquiry: ${subject}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      });
    }
  } catch {
    // The dashboard inbox already has the message.
    console.warn("Contact message saved, but email notification failed.");
  }
  return { sent: true };
}
