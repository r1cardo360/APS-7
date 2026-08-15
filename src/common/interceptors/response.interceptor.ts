import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { API_NAME, API_SERVICE, API_VERSION } from '../constants/api.constants';

export interface ApiResponse<T> {
  meta: {
    api: string;
    version: string;
    service: string;
    timestamp: string;
  };
  data: T;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data: T) => ({
        meta: {
          api: API_NAME,
          version: API_VERSION,
          service: API_SERVICE,
          timestamp: new Date().toISOString(),
        },
        data,
      })),
    );
  }
}
