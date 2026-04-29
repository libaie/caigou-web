export interface ApiResponse<T = any> {
  code: number;
  data: T;
  msg: string;
}

// ----------------- Auth -----------------
export interface LoginReq {
  phone: string;
  loginType: 'password' | 'sms';
  password?: string | null;
  code?: string | null;
}

export interface LoginRes {
  code: number;
  msg: string;
  token: string;
}

export interface RegisterReq {
  phone: string;
  password?: string | null;
  code?: string | null;
  nickName: string;
  referrerCode?: string | null;
}

export interface SendCodeReq {
  phone: string;
}

// ----------------- User -----------------
export interface YyUser {
  userId: number;
  phone: string;
  nickName: string;
  avatar: string;
  memberLevel: number; // 0:普通, 1:黄金, 2:铂金, 3:钻石
  memberLevelId: number; // 当前生效的套餐ID
  memberExpireTime: string; // yyyy-MM-dd
  firstMemberTime: string; // yyyy-MM-dd 首次开通会员时间
  balance: number;
  chatbotUrl: string;
  inviteCode: string; // 自己的邀请码（8位）
  referrerCode: string | null; // 绑定的推荐人邀请码
  regTime: string; // yyyy-MM-dd 注册时间
  createTime: string; // 创建时间
}

// 注意：获取个人资料接口数据在 data 层内
export interface UserProfileRes {
  code: number;
  msg: string;
  /** 实际 API: user 和 memberLevelName 直接在顶层，无 data 包裹 */
  user: YyUser;
  memberLevelName: string;
}

export interface BindReferrerReq {
  referrerCode: string;
}

export interface PreorderReq {
  tierId: number;
}

export interface PreorderRes {
  orderNo: string;
  payExpireTime: string; // yyyy-MM-dd HH:mm:ss
}

// ----------------- Order -----------------
// ----------------- Resource -----------------
export interface PlatformItem {
  pId: number;
  platformName: string;
  platformCode: string;
  token:string;
  platformLogoUrl: string;
  platformLoginUrl: string;
  platformHomeUrl?: string;
  tokenDomain?: string;
  tokenKey?: string;
  tokenStorageType?: string;
  apis?: PlatformApi[];
}

export interface PlatformApi {
  apiId: number;
  platformId: number;
  apiName: string;
  apiCode: string;
  apiUrl: string;
  apiMethod: string;
  contentType?: string;
  dataEncrypt?: number;
  headers?: string;
  buildBody?: string;
  queryParams?: string;
  normalize?: string;
  responseType?: string;
  pageField?: string;
  pageSizeField?: string;
  defaultPageSize?: number;
  apiType?: string;
  entryPath?: string;
  isActive?: number;
  sortOrder?: number;
  usePageSign?: number;  // 是否使用页面签名: 0-否 1-是
  signScript?: string;   // 签名脚本代码
  encryptDataPath?: string;  // 加密数据路径，如 data.o
}

// 用户平台关联
export interface UserPlatform {
  id: number;
  userId: number;
  platformId: number;
  bindStatus: number;            // 0未绑定 1已绑定
  loginStatus: number;           // 0离线 1在线
  token: string | null;
  tokenExpireTime: string | null;
  platformUsername?: string;
  platformNickname?: string;
  bindTime?: string;
  lastLoginTime?: string;
  lastSyncTime?: string;
}

// 绑定平台请求
export interface BindPlatformReq {
  platformId: number;
  token: string;
  tokenExpireTime?: string;
  platformUsername?: string;
  platformNickname?: string;
}

// 获取Token响应
export interface PlatformTokenRes {
  code: number;
  msg: string;
  data: {
    token: string;
    tokenExpireTime: string;
    isValid: boolean;            // Token是否有效
  } | null;
}

export interface TierItem {
  tierId: number;
  tierName: string;
  memberLevel: number; // 0:普通, 1:黄金, 2:铂金, 3:钻石
  cardTitle: string;
  cardType: string | null;
  durationDays: number;
  price: number;
  privileges: string; // 逗号分隔
  cardTag: string | null;
  limitCount: number; // 0或null表示不限
  isActive: number; // 1上架, 0下架
  createTime: string;
}

/** /yy/tier/listAll 的完整响应结构 */
export interface TierListRes {
  code: number;
  msg: string;
  data: TierItem[];
  tierDict: TierDictItem[];
}

export interface TierDictItem {
  dictValue: string;
  dictLabel: string;
}

/** 订阅订单列表项 */
export interface SubscriptionOrder {
  subId: number;
  userId: number;
  tierId: number;
  startTime: string; // yyyy-MM-dd
  endTime: string; // yyyy-MM-dd
  payStatus: number; // 0未支付, 1已支付, 2已取消, 3支付中
  orderNo: string;
  transactionId: string | null;
  payExpireTime: string;
  payTime: string | null;
  createTime: string;
  user: { phone: string };
  tier: {
    tierId: number;
    cardTitle: string;
    tierName: string;
    memberLevel: number;
    durationDays: number;
    price: number;
    cardTag: string | null;
  };
}

/** 订阅订单列表响应 */
export interface SubscriptionListRes {
  code: number;
  msg: string;
  rows: SubscriptionOrder[];
  total: number;
}

// 数据解密请求
export interface DecryptDataReq {
  platformCode: String;
  apiCode: String;
  dataEncryptType: number; // 0:不加密 1:AES加密
  responseData: string;
  dataSource?: number; // 0:用户前端（不返回原始数据） 1:服务后台（返回原始数据）
}