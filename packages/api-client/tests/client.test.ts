import { describe, expect, it, vi } from 'vitest';
import { RideWiseApiClient, RideWiseApiError } from '../src/index.js';

describe('RideWiseApiClient', () => {
  it('calls /health and returns parsed JSON', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'ridewise-backend',
          version: '0.1.0',
          environment: 'test',
          timestamp: '2026-12-10T06:00:00Z',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const client = new RideWiseApiClient({
      baseUrl: 'http://localhost:8000/api/v1/',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const res = await client.getHealth();
    expect(res.status).toBe('ok');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/api/v1/health',
      expect.any(Object),
    );
  });

  it('throws RideWiseApiError on error responses', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid pickup coordinates',
            requestId: 'req-123',
          },
        }),
        { status: 422, headers: { 'content-type': 'application/json' } },
      ),
    );

    const client = new RideWiseApiClient({
      baseUrl: 'http://localhost:8000/api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(client.getHealth()).rejects.toBeInstanceOf(RideWiseApiError);
  });
});
