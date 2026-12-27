import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map } from 'rxjs';

const rawJsonFields = new Set(['translations', 'metadata', 'features']);

function legacyFields(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(legacyFields);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key.replace(/[A-Z]/g, (letter) => '_' + letter.toLowerCase()),
    rawJsonFields.has(key) ? item : legacyFields(item),
  ]));
}

@Injectable()
export class LegacyFieldsInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map(legacyFields));
  }
}
