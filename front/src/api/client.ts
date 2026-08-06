import axios from 'axios';
import { message } from 'antd';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import type { ApiResponse } from '../types';

type TypedClient = Omit<AxiosInstance, 'get' | 'delete' | 'post' | 'put' | 'patch'> & {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
  patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
};

const client = axios.create({
  baseURL: '/api',
  timeout: 12000,
}) as TypedClient;

client.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('fw_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => {
    const data = response.data as ApiResponse;
    if (data.code !== 200) {
      message.error(data.msg || '请求失败');
      return Promise.reject(new Error(data.msg || 'Request failed'));
    }
    return data.data;
  },
  (err) => {
    if (err.response?.status === 401) {
      sessionStorage.removeItem('fw_token');
      message.error('登录状态已过期，请重新登录');
    } else {
      message.error(err.message || '网络错误');
    }
    return Promise.reject(err);
  },
);

export default client;
