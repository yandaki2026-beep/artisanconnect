import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailAdapter {
  readonly kind: string;
  send(message: EmailMessage): Promise<void>;
}

class LocalEmailAdapter implements EmailAdapter {
  readonly kind = 'local';

  async send(message: EmailMessage): Promise<void> {
    logger.info(
      {
        to: message.to,
        subject: message.subject,
        adapter: 'local',
      },
      `[LOCAL EMAIL] ${message.subject}\n${message.text}`
    );
  }
}

class SmtpEmailAdapter implements EmailAdapter {
  readonly kind = 'smtp';
  private transporter: Transporter;

  constructor() {
    if (!env.SMTP_HOST) {
      throw new Error('SMTP_HOST is required when EMAIL_ADAPTER=smtp');
    }
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: false,
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' }
        : undefined,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    await this.transporter.sendMail({
      from: env.EMAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}

let adapter: EmailAdapter | null = null;

export function getEmailAdapter(): EmailAdapter {
  if (adapter) return adapter;
  adapter = env.EMAIL_ADAPTER === 'smtp' ? new SmtpEmailAdapter() : new LocalEmailAdapter();
  return adapter;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  await getEmailAdapter().send(message);
}
