import axios from 'axios';
import { message } from 'antd';
import type { ApiResponse } from '../types';

const client = axios.create({
  baseURL: '/api',
  timeout: 12000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('fw_token');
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
      localStorage.removeItem('fw_token');
      message.error('登录状态已过期，请重新登录');
    } else {
      message.error(err.message || '网络错误');
    }
    return Promise.reject(err);
  },
);

export default client;
