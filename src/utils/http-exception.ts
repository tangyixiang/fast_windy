import { error, type IResponse } from './response';

export class HttpException extends Error {
  statusCode: number;
  data: any;

  constructor(message: string, statusCode = 500, data: any = null) {
    super(message);
    this.name = 'HttpException';
    this.statusCode = statusCode;
    this.data = data;
  }
}

export const isHttpException = (err: unknown): err is HttpException => err instanceof HttpException;

export const toErrorResponse = (err: any): IResponse => {
  const statusCode = Number(err?.statusCode) || 500;
  const message = err?.message || 'failed';
  const data = isHttpException(err) ? err.data : null;
  return error(message, statusCode, data);
};
