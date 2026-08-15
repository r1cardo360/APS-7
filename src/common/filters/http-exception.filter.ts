import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { API_NAME, API_SERVICE, API_VERSION } from '../constants/api.constants';
import { translateMessage } from '../constants/error-messages.constants';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!(exception instanceof HttpException)) {
      this.logger.error(exception);
    }

    const message = translateMessage(this.extractMessage(exception), status);

    response.status(status).json({
      meta: {
        api: API_NAME,
        version: API_VERSION,
        service: API_SERVICE,
        timestamp: new Date().toISOString(),
      },
      error: {
        statusCode: status,
        message,
      },
    });
  }

  private extractMessage(exception: unknown): string | string[] | undefined {
    if (!(exception instanceof HttpException)) {
      return undefined;
    }
    const body = exception.getResponse();
    if (typeof body === 'string') {
      return body;
    }
    if (typeof body === 'object' && body !== null && 'message' in body) {
      return (body as { message: string | string[] }).message;
    }
    return exception.message;
  }
}
