import { request } from './request';
import * as Types from './types';

// ==========================================
// 缓存管理（内存缓存，页面刷新重置）
// ==========================================

// 套餐列表缓存（5分钟）
const tierListCache = {
  data: null as Types.TierListRes | null,
  timestamp: 0,
  promise: null as Promise<Types.TierListRes> | null
};
const CACHE_TTL = 5 * 60 * 1000; // 5分钟

// 导出清除缓存函数（供调试或强制刷新使用）
export const clearTierListCache = () => {
  tierListCache.data = null;
  tierListCache.timestamp = 0;
  tierListCache.promise = null;
};


// ==========================================
// 认证模块 (YyLoginController)
// ==========================================

// 1.1 获取验证码
export const apiSendVerifyCode = (data: Types.SendCodeReq): Promise<Types.ApiResponse<string>> =>
  request.post('/yy/captcha', data);

// 1.2 用户注册
export const apiRegister = (data: Types.RegisterReq): Promise<Types.ApiResponse<null>> =>
  request.post('/yy/register', data);

// 1.3 用户登录
export const apiLogin = (data: Types.LoginReq): Promise<Types.LoginRes> => 
  request.post('/yy/login', data);


// ==========================================
// 用户中心模块 (YyUserController)
// ==========================================

// 2.1 获取个人资料
export const apiGetProfile = (): Promise<Types.UserProfileRes> =>
  request.get('/yy/user/profile');

// 2.2 获取我自己的推荐码
export const apiGetMyInviteCode = (): Promise<Types.ApiResponse<string>> =>
  request.get('/yy/user/myInviteCode');

// 2.3 绑定推荐人
export const apiBindReferrer = (data: Types.BindReferrerReq): Promise<Types.ApiResponse<null>> =>
  request.post('/yy/user/bindReferrer', data);

// 2.4 会员预下单
export const apiPreorder = (data: Types.PreorderReq): Promise<Types.ApiResponse<Types.PreorderRes>> =>
  request.post('/yy/subscription/preorder', data);

// 5.1 查询我的订阅订单列表（分页）
export const apiGetSubscriptionList = (params?: {
  pageNum?: number;
  pageSize?: number;
  startTime?: string;
  endTime?: string;
  payStatus?: number;
  orderNo?: string;
}): Promise<Types.SubscriptionListRes> => {
  const query: Record<string, string> = {};
  if (params?.pageNum) query.pageNum = String(params.pageNum);
  if (params?.pageSize) query.pageSize = String(params.pageSize);
  if (params?.startTime) query.startTime = params.startTime;
  if (params?.endTime) query.endTime = params.endTime;
  if (params?.payStatus !== undefined) query.payStatus = String(params.payStatus);
  if (params?.orderNo) query.orderNo = params.orderNo;
  return request.get('/yy/subscription/myList', query);
};

// 5.2 查询订阅订单详情
export const apiGetSubscriptionDetail = (subId: number): Promise<Types.ApiResponse<Types.SubscriptionOrder>> =>
  request.get(`/yy/subscription/${subId}`);


// ==========================================
// 业务资源模块
// ==========================================

// 3.1 平台列表
export const apiGetPlatformAccounts = (): Promise<Types.ApiResponse<Types.PlatformItem[]>> =>
  request.get('/yy/platform/listAll');

// 3.2 会员套餐列表（带缓存）
export const apiGetSubscriptionPlans = (): Promise<Types.TierListRes> => {
  const now = Date.now();
  
  // 缓存有效，直接返回
  if (tierListCache.data && (now - tierListCache.timestamp) < CACHE_TTL) {
    console.log('[API Cache] Tier list hit (age:', Math.floor((now - tierListCache.timestamp) / 1000), 's)');
    return Promise.resolve(tierListCache.data);
  }
  
  // 已有相同请求在进行，返回同一个 promise（避免重复请求）
  if (tierListCache.promise) {
    console.log('[API Cache] Tier list pending, returning existing promise');
    return tierListCache.promise;
  }
  
  // 发起新请求
  const promise = request.get('/yy/tier/listAll')
    .then(res => {
      if (res.code === 200) {
        tierListCache.data = res;
        tierListCache.timestamp = Date.now();
      }
      return res;
    })
    .catch(err => {
      console.error('[API Cache] Tier list fetch failed:', err);
      // 失败时清除 promise 标记，允许下次重试
      tierListCache.promise = null;
      throw err;
    })
    .finally(() => {
      tierListCache.promise = null;
    });
  
  tierListCache.promise = promise;
  return promise;
};


// ==========================================
// 用户平台模块 (YyUserPlatformController)
// ==========================================

// 4.1 绑定平台（保存Token）
export const apiBindPlatform = (data: Types.BindPlatformReq): Promise<Types.ApiResponse<null>> =>
  request.post('/yy/platform/bind', data);

// 4.2 解绑平台
export const apiUnbindPlatform = (platformId: number): Promise<Types.ApiResponse<null>> =>
  request.post('/yy/platform/unbind', { platformId });

// 4.3 获取用户平台列表（含绑定状态）
export const apiGetUserPlatforms = (): Promise<Types.ApiResponse<Types.UserPlatform[]>> =>
  request.get('/yy/platform/myList');

// 4.4 获取平台Token（用于采集）
export const apiGetPlatformToken = (platformId: number): Promise<Types.PlatformTokenRes> =>
  request.get(`/yy/platform/token/${platformId}`);

// 4.5 刷新平台Token
export const apiRefreshPlatformToken = (platformId: number): Promise<Types.ApiResponse<null>> =>
  request.post(`/yy/platform/refreshToken/${platformId}`);

// 4.6 同步平台Token（扩展获取后同步到后端）
export const apiSyncPlatformToken = (platformId: number, token: string|null, tokenExpireTime?: string|null, loginType?: 0 | 1, lastLoginTime?: string): Promise<Types.ApiResponse<null>> =>
  request.post('/yy/platform/syncToken', { platformId, token, tokenExpireTime, loginType, lastLoginTime });


// 4.7 数据解密（部分平台数据加密返回，需调用此接口解密）
export const apiDecryptData = (data: Types.DecryptDataReq): Promise<Types.ApiResponse> =>
  request.post('/yy/platform/data/decrypt', data);


// =========================================
// 商品模块 (YyStandardProductController)
// =========================================

// 5.1 触发采集各平台推荐商品并返回标准化数据（页面刷新时调用）
export const apiGetRecommendProducts = (params?: { pageSize?: number }): Promise<Types.ApiResponse> =>
  request.get('/yy/product/recommend', { params });

// 5.2 搜索商品
export const apiSearchProducts = (keyword: string, params?: { page?: number; pageSize?: number }): Promise<Types.ApiResponse> =>
  request.get('/yy/product/search', { params: { keyword, ...params } });