export interface IResponse<T = any> {
  code: number;
  data: T;
  msg: string;
  timestamp: number;
}

export const success = <T>(data: T, msg = 'success'): IResponse<T> => {
  return {
    code: 200,
    data,
    msg,
    timestamp: Date.now(),
  };
};

export const error = (msg = 'failed', code = 500, data: any = null): IResponse => {
  return {
    code,
    data,
    msg,
    timestamp: Date.now(),
  };
};
