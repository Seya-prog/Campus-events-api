import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { UploadsController } from './uploads.controller.js';

describe('UploadsController', () => {
  let controller: UploadsController;

  beforeEach(() => {
    controller = new UploadsController();
  });

  it('should throw BadRequestException when file is missing', () => {
    expect(() => controller.uploadFile(undefined)).toThrow(BadRequestException);
  });

  it('should return filename, size, and mimetype for an uploaded file', () => {
    const mockFile = {
      filename: '1700000000000-123456.png',
      size: 1024,
      mimetype: 'image/png',
    } as Express.Multer.File;

    expect(controller.uploadFile(mockFile)).toEqual({
      filename: '1700000000000-123456.png',
      size: 1024,
      mimetype: 'image/png',
    });
  });
});
