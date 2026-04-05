// 模拟后端 API 请求
export const mockApi = {
  login: async (data: unknown) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const loginData = data as { phone?: string; password?: string; code?: string };
        if (loginData.phone && (loginData.password || loginData.code)) {
          resolve({ code: 200, data: { token: 'mock-jwt-token-123456', userId: 673 }, msg: '登录成功' });
        } else {
          reject(new Error('请输入完整的登录信息'));
        }
      }, 1200); // 模拟网络延迟
    });
  },

  register: async (data: unknown) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const registerData = data as { phone?: string; password?: string; code?: string };
        if (registerData.phone && registerData.password && registerData.code) {
          resolve({ code: 200, msg: '注册成功' });
        } else {
          reject(new Error('请完善注册信息'));
        }
      }, 1500);
    });
  },

  sendVerifyCode: async (phone: string, type: 'login' | 'register') => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (!/^1[3-9]\d{9}$/.test(phone)) {
          reject(new Error('手机号格式不正确'));
        } else {
          console.log(`[Mock API] 向 ${phone} 发送了${type === 'login' ? '登录' : '注册'}验证码`);
          resolve({ code: 200, msg: '验证码发送成功' });
        }
      }, 800);
    });
  },

  getSubscription: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          code: 200,
          data: {
            planId: 'pro',
            planName: '专业版（多平台比价）',
            status: 'active',
            expireDate: '2027-03-27',
            autoRenew: true,
            features: ['无限次多平台比价', '专属客服', '优先响应', '历史价格走势']
          }
        });
      }, 800);
    });
  },

  getSubscriptionPlans: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          code: 200,
          data: {
            gold: [
              { id: 'g_month', title: '月度订阅', currentPrice: '28.00', originalPrice: '39', validDays: '30 天', features: ['无限制添加微信机器人', '机器人专属个性化配置', '每日赠送搜索额度'] },
              { id: 'g_year', title: '年度订阅', currentPrice: '288.00', originalPrice: '368', validDays: '365 天', tag: '特惠', features: ['无限制添加微信机器人', '机器人专属个性化配置', '每日赠送搜索额度'] }
            ],
            platinum: [
              { id: 'p_day', title: '体验包', currentPrice: '3.00', originalPrice: '19', validDays: '1 天', tag: '限购1次', features: ['全网商品一键比价', '最高10W条监控/天', '包含黄金版所有权益'] },
              { id: 'p_month', title: '月度计划', currentPrice: '68.00', originalPrice: '89', validDays: '30 天', features: ['全网商品一键比价', '最高10W条监控/天', '包含黄金版所有权益'] },
              { id: 'p_year', title: '年度计划', currentPrice: '698.00', originalPrice: '888', validDays: '365 天', tag: '热门', features: ['全网商品一键比价', '最高10W条监控/天', '包含黄金版所有权益'] }
            ],
            diamond: [
              { id: 'd_month', title: '至尊月卡', currentPrice: '198.00', originalPrice: '269', validDays: '30 天', features: ['包含铂金全部权益', '稀缺药品优先监控', 'AI智能跨平台组单'] },
              { id: 'd_year', title: '至尊年卡', currentPrice: '988.00', originalPrice: '1298', validDays: '365 天', tag: '旗舰版', features: ['包含铂金全部权益', '稀缺药品优先监控', 'AI智能跨平台组单'] }
            ]
          }
        });
      }, 600);
    });
  },

  toggleAutoRenew: async (currentStatus: boolean) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ code: 200, msg: currentStatus ? '已取消自动续费' : '已开启自动续费' });
      }, 1000);
    });
  },

  renewSubscription: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ code: 200, msg: '续费成功，有效期已延长' });
      }, 1500);
    });
  },

  // 获取个人资料
  getProfile: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          code: 200,
          data: {
            nickname: '勇敢的饭桶',
            phone: '176****6602',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
            memberLevel: '钻石会员',
            memberLevelId: 'diamond',
            balance: '¥88.00',
            regTime: '2025-03-15',
            chatbotUrl: 'https://jb-ai.sutk.dpdns.org/ai/app/chat/2037669224130875394',
            inviteCode: null
          }
        });
      }, 500);
    });
  },

  // 生成推荐码
  generateInviteCode: async (phone: string) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const timestampStr = Date.now().toString();
        const code = btoa(phone.slice(-4) + timestampStr.slice(-4)).slice(0, 8).toUpperCase();
        resolve({ code: 200, data: { inviteCode: code }, msg: '生成成功' });
      }, 800);
    });
  },

  // 获取绑定的平台账号列表
  getPlatformAccounts: async () => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          code: 200,
          data: [
            { pId: 1, platformName: '京东健康', platformLogoUrl: 'jd', platformLoginUrl: 'https://jdhealth.com/login' },
            { pId: 2, platformName: '阿里健康', platformLogoUrl: 'ali', platformLoginUrl: 'https://alihealth.com/login' },
            { pId: 3, platformName: '美团买药', platformLogoUrl: 'meituan', platformLoginUrl: 'https://meituan.com/medicine/login' },
            { pId: 4, platformName: '饿了么医药', platformLogoUrl: 'ele', platformLoginUrl: 'https://ele.me/medicine/login' },
            { pId: 5, platformName: '药房网商城', platformLogoUrl: 'yaofang', platformLoginUrl: 'https://yaofang.com/login' }
          ]
        });
      }, 800);
    });
  }
};
