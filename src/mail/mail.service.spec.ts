import type { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MailService } from './mail.service.js';

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(),
  },
}));

describe('MailService', () => {
  const sendMailMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(nodemailer.createTransport).mockReturnValue({
      sendMail: sendMailMock,
    } as never);
  });

  const makeConfig = (values: Record<string, string | undefined>): ConfigService =>
    ({
      get: vi.fn((key: string) => values[key]),
    }) as unknown as ConfigService;

  it('should configure STARTTLS (secure: false) on port 587 and escape HTML in name', async () => {
    sendMailMock.mockResolvedValue({ messageId: 'msg-1' });
    const service = new MailService(
      makeConfig({
        SMTP_HOST: 'smtp.mailtrap.io',
        SMTP_PORT: '587',
        SMTP_USER: 'user1',
        SMTP_PASS: 'pass1',
      }),
    );

    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.mailtrap.io',
      port: 587,
      secure: false,
      auth: { user: 'user1', pass: 'pass1' },
    });

    const res = await service.sendWelcomeEmail('test@example.com', '<script>alert(1)</script>');
    expect(res).toEqual({ sent: true });
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'test@example.com',
        html: expect.stringContaining('&lt;script&gt;alert(1)&lt;/script&gt;'),
      }),
    );
  });

  it('should configure secure: true on port 465', () => {
    new MailService(
      makeConfig({
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: '465',
        SMTP_USER: 'user1',
        SMTP_PASS: 'pass1',
      }),
    );

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ port: 465, secure: true }),
    );
  });

  it('should catch SMTP errors and return generic { sent: false }', async () => {
    sendMailMock.mockRejectedValue(new Error('535 Authentication failed'));
    const service = new MailService(
      makeConfig({
        SMTP_HOST: 'smtp.mailtrap.io',
        SMTP_PORT: '587',
        SMTP_USER: 'user1',
        SMTP_PASS: 'pass1',
      }),
    );

    const res = await service.sendWelcomeEmail('test@example.com', 'Almaz');
    expect(res).toEqual({ sent: false });
  });

  it('should return { sent: false } cleanly when SMTP is unconfigured', async () => {
    const service = new MailService(makeConfig({}));
    const res = await service.sendWelcomeEmail('test@example.com', 'Almaz');
    expect(res).toEqual({ sent: false });
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
  });

  it('should send HTML-escaped event update email and catch provider errors', async () => {
    sendMailMock.mockResolvedValueOnce({ messageId: 'msg-2' });
    const service = new MailService(
      makeConfig({
        SMTP_HOST: 'smtp.mailtrap.io',
        SMTP_PORT: '587',
        SMTP_USER: 'user1',
        SMTP_PASS: 'pass1',
      }),
    );

    const ok = await service.sendEventUpdated('org@campus.et', 'AI <Symposium>');
    expect(ok).toEqual({ sent: true });
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'org@campus.et',
        html: expect.stringContaining('AI &lt;Symposium&gt;'),
      }),
    );

    sendMailMock.mockRejectedValueOnce(new Error('SMTP timeout'));
    const failed = await service.sendEventUpdated('org@campus.et', 'AI Symposium');
    expect(failed).toEqual({ sent: false });
  });
});
