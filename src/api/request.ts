// 封装 Fetch 请求
import { getToken, clearTokenSync } from '../hooks/useAuth';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const fetchWrapper = async (endpoint: string, options: RequestInit = {}) => {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const config: RequestInit = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    
    // 检查响应是否为空
    const text = await response.text();
    if (!text) {
      throw new Error(`服务器返回空响应 (${response.status})`);
    }
    
    // 尝试解析 JSON
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error(`服务器返回非JSON格式: ${text.substring(0, 100)}`);
    }
    
    // 统一处理 401 未授权
    if (response.status === 401 || data.code === 401) {
      clearTokenSync();
      throw new Error('UNAUTHORIZED');
    }
    
    // 如果返回数据包含 code 但非 200，抛出异常
    if (!response.ok) {
      throw new Error(data?.msg || `请求失败 (${response.status})`);
    }
    if (data?.code !== undefined && data.code !== 200) {
      throw new Error(data.msg || '请求失败');
    }
    
    return data;
  } catch (error: any) {
    console.error(`[API Error] ${endpoint}:`, error);
    throw error;
  }
};

export const request = {
  get: <T = any>(url: string, params?: Record<string, any>): Promise<T> => {
    let query = '';
    if (params) {
      query = '?' + new URLSearchParams(params).toString();
    }
    return fetchWrapper(url + query, { method: 'GET' });
  },
  post: <T = any>(url: string, data?: any): Promise<T> => fetchWrapper(url, { method: 'POST', body: JSON.stringify(data) }),
  put: <T = any>(url: string, data?: any): Promise<T> => fetchWrapper(url, { method: 'PUT', body: JSON.stringify(data) }),
  delete: <T = any>(url: string, data?: any): Promise<T> => fetchWrapper(url, { method: 'DELETE', body: JSON.stringify(data) }),
  postForm: <T = any>(url: string, data?: Record<string, any>): Promise<T> => {
    // 将对象转为 a=1&b=2 的格式
    const params = new URLSearchParams(data as any).toString();
    return fetchWrapper(url, { 
      method: 'POST', 
      headers: {
        // 强行覆盖 Content-Type 为表单格式
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params 
    });
  }
};
