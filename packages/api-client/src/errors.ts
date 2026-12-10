import type { ApiErrorDetail } from '@ridewise/shared-types';

export class RideWiseApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: ApiErrorDetail[];

  constructor(params: {
    message: string;
    statusCode: number;
    code: string;
    requestId?: string;
    details?: ApiErrorDetail[];
  }) {
    super(params.message);
    this.name = 'RideWiseApiError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.requestId = params.requestId;
    this.details = params.details;
  }
}
