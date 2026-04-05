import { FiUser, FiInfo, FiFileText, FiShield, FiHelpCircle, FiShare2, FiShoppingBag } from 'react-icons/fi';
import { type Platform } from './types';

export const EXT_ACTIONS = {
  CHECK_STATUS: 'CHECK_ALL_STATUS',
  PLATFORM_READY: 'PLATFORM_READY',
  PLATFORM_DISCONNECTED: 'PLATFORM_DISCONNECTED',
  SYNC_RESPONSE: 'SYNC_RESPONSE',
  VERIFY_LOGIN: 'VERIFY_LOGIN_STATUS',
  OPEN_LOGIN_TAB: 'OPEN_LOGIN_TAB',
  CLEAR_TOKEN: 'CLEAR_TOKEN',
  FETCH_DATA: 'FETCH_DATA',
  BATCH_FETCH: 'BATCH_FETCH',
  APPEND_FETCH: 'APPEND_FETCH',
} as const;

export const INITIAL_PLATFORMS: Platform[] = [
  { id: 'ysbang', name: '药师帮', status: '已绑定', enabled: false, loginState: 'offline' },
  { id: 'yaoex', name: '药易购', status: '已绑定', enabled: false, loginState: 'offline' },
  { id: 'xmyc', name: '熊猫药药', status: '未绑定', enabled: false, loginState: 'offline' },
  { id: 'ybm100', name: '药帮忙', status: '未绑定', enabled: false, loginState: 'offline' },
  { id: 'yyc', name: '一药城', status: '未绑定', enabled: false, loginState: 'offline' },
  { id: 'mhyy', name: '明和药业', status: '未绑定', enabled: false, loginState: 'offline' },
];

export const MENU_ITEMS = [
  { id: 'account', label: '账号管理', icon: <FiUser /> },
  { id: 'subscription', label: '订阅管理', icon: <FiInfo /> },
  { id: 'orders', label: '我的订单', icon: <FiShoppingBag /> },
  { id: 'referral', label: '分享推荐', icon: <FiShare2 /> },
  { id: 'help', label: '帮助中心', icon: <FiHelpCircle /> },
  { id: 'agreement', label: '用户协议', icon: <FiFileText /> },
  { id: 'privacy', label: '隐私政策', icon: <FiShield /> },
];

// 平台配置由后端 API 返回，前端不硬编码
// 详见 PlatformItem 接口 (api/types.ts)