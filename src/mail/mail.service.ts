import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly fromAddress: string;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    const rawPort = this.config.get<string | number>('SMTP_PORT');
    const port = rawPort !== undefined ? Number(rawPort) : 587;
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    this.fromAddress = user || 'no-reply@taskmanager.local';

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    } else {
      this.transporter = null;
      this.logger.warn('SMTP credentials not configured; welcome emails are disabled');
    }
  }

  async sendWelcomeEmail(to: string, name: string): Promise<{ sent: boolean }> {
    if (!this.transporter) {
      return { sent: false };
    }

    const safeName = escapeHtml(name);

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to,
        subject: 'Welcome to Task Manager API',
        text: `Hello ${name},\n\nWelcome! Your account has been created.`,
        html: `<p>Hello ${safeName},</p><p>Welcome! Your account has been created.</p>`,
      });
      return { sent: true };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send welcome email to ${to}: ${detail}`);
      return { sent: false };
    }
  }

  async sendEventUpdated(
    to: string,
    eventTitle: string,
  ): Promise<{ sent: boolean }> {
    if (!this.transporter) {
      return { sent: false };
    }

    const safeTitle = escapeHtml(eventTitle);

    try {
      await this.transporter.sendMail({
        from: this.fromAddress,
        to,
        subject: `Campus Fair event updated: ${eventTitle}`,
        text: `Your event "${eventTitle}" was updated by an administrator.`,
        html: `<p>Your Campus Fair event <strong>${safeTitle}</strong> was updated by an administrator.</p>`,
      });
      return { sent: true };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send event update email to ${to}: ${detail}`);
      return { sent: false };
    }
  }
}
