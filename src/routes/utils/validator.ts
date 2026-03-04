import type { FastifyRequest } from 'fastify';
import { HttpException } from '../../utils/http-exception';
import { getMissingRequiredFields, type RequiredField } from './common';

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

export const validateRequiredFields = (
  request: FastifyRequest<{ Body: Record<string, unknown> | unknown }>,
  requiredFields: RequiredField[],
  actionName: string,
  context: Record<string, unknown> = {},
  allowedFields?: string[],
) => {
  if (!isPlainObject(request.body)) {
    request.log.warn({ ...context }, `${actionName}失败，请求体格式错误`);
    throw new HttpException('请求体必须为对象', 400);
  }

  const body = request.body;
  if (allowedFields && allowedFields.length > 0) {
    const allowedSet = new Set(allowedFields);
    const unknownFields = Object.keys(body).filter((key) => !allowedSet.has(key));
    if (unknownFields.length > 0) {
      const message = `包含非法参数：${unknownFields.join('、')}`;
      request.log.warn({ ...context, unknownFields }, `${actionName}失败，${message}`);
      throw new HttpException(message, 400, { unknownFields });
    }
  }

  const missingFields = getMissingRequiredFields(body, requiredFields);
  if (missingFields.length === 0) {
    return;
  }

  const message = `缺少必填参数：${missingFields.join('、')}`;
  request.log.warn({ ...context, missingFields }, `${actionName}失败，${message}`);
  throw new HttpException(message, 400, { missingFields });
};
