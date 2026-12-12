import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { logger } from "@/lib/logger";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/**
 * Development/test systems: logs the email (with its plain-text body, so links can be read
 * from server logs) and, where the filesystem is writable, saves it to .mail/.
 * On read-only hosts such as Vercel only the log is written.
 */
export class ConsoleEmailSender implements EmailSender {
  async send(message: EmailMessage): Promise<void> {
    let file: string | undefined;
    try {
      const dir = path.resolve(process.cwd(), ".mail");
      await mkdir(dir, { recursive: true });
      const safeTo = message.to.replace(/[^a-z0-9@._-]/gi, "_");
      file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}_${safeTo}.html`);
      await writeFile(file, `<!-- To: ${message.to} | Subject: ${message.subject} -->\n${message.html}`);
    } catch {
      file = undefined;
    }
    logger.info({ to: message.to, subject: message.subject, file, text: message.text }, "email (console transport)");
  }
}

export class SmtpEmailSender implements EmailSender {
  private readonly transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });

  async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail({ from: process.env.EMAIL_FROM, ...message });
  }
}

let instance: EmailSender | undefined;

export function getEmailSender(): EmailSender {
  if (!instance) instance = process.env.EMAIL_TRANSPORT === "smtp" ? new SmtpEmailSender() : new ConsoleEmailSender();
  return instance;
}
