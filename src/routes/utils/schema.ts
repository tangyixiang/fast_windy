export const nonEmptyStringSchema = {
  type: 'string',
  minLength: 1,
} as const;

export const numberLikeSchema = {
  anyOf: [
    { type: 'number' },
    { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' },
  ],
} as const;

export const integerLikeSchema = {
  anyOf: [
    { type: 'integer' },
    { type: 'string', pattern: '^-?\\d+$' },
  ],
} as const;

export const booleanLikeSchema = {
  anyOf: [
    { type: 'boolean' },
    { type: 'string', enum: ['true', 'false', '0', '1'] },
    { type: 'number', enum: [0, 1] },
  ],
} as const;
