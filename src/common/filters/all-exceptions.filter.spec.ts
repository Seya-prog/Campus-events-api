import { ArgumentsHost, HttpStatus, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
  });

  const createHost = (requestId?: string) => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const req = {
      requestId,
      headers: requestId ? { 'x-request-id': requestId } : {},
    };
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => req,
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  };

  it('should format HttpException with requestId and timestamp', () => {
    const { host, status, json } = createHost('req-123');
    filter.catch(new NotFoundException('Task not found'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        message: 'Task not found',
        requestId: 'req-123',
        timestamp: expect.any(String),
      }),
    );
  });

  it('should hide internal details for non-HttpException errors', () => {
    const { host, status, json } = createHost('req-500');
    filter.catch(new Error('Database connection string leaked!'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        message: 'Internal server error',
        requestId: 'req-500',
        timestamp: expect.any(String),
      }),
    );
  });
});
