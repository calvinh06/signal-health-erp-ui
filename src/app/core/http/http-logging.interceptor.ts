import {
  HttpErrorResponse,
  HttpEvent,
  HttpEventType,
  HttpInterceptorFn,
  HttpResponse
} from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';

function createCorrelationId(): string {
  return globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export const httpLoggingInterceptor: HttpInterceptorFn = (request, next) => {
  const correlationId = request.headers.get('X-Correlation-ID') ?? createCorrelationId();
  const startedAt = performance.now();
  const tracedRequest = request.clone({
    setHeaders: { 'X-Correlation-ID': correlationId }
  });

  console.info('[Signal ERP HTTP request]', {
    correlationId,
    method: request.method,
    url: request.urlWithParams
  });

  return next(tracedRequest).pipe(
    tap((event: HttpEvent<unknown>) => {
      if (event.type !== HttpEventType.Response) return;

      const response = event as HttpResponse<unknown>;
      console.info('[Signal ERP HTTP response]', {
        correlationId,
        method: request.method,
        url: request.urlWithParams,
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt)
      });
    }),
    catchError((error: unknown) => {
      const httpError = error instanceof HttpErrorResponse ? error : null;
      console.error('[HTTP error]', {
        correlationId,
        method: request.method,
        url: request.urlWithParams,
        status: httpError?.status ?? 'unknown',
        statusText: httpError?.statusText ?? 'Unknown error',
        message: httpError?.message ?? String(error),
        durationMs: Math.round(performance.now() - startedAt)
      });
      return throwError(() => error);
    })
  );
};
