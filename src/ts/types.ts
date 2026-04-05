export type LoginState = 'offline' | 'logging' | 'online';
export type BindStatus = '已绑定' | '未绑定';
export type SubscriptionType = 'gold' | 'platinum' | 'diamond';

export interface Platform {
  id: string;
  name: string;
  status: BindStatus;
  enabled: boolean;
  loginState: LoginState;
}

export interface ModalState {
  visible: boolean;
  platformId: string;
  platformName: string;
  loginUrl: string;
  isVerifying: boolean;
}

export interface SubscriptionPlanProps {
  id: string; // tierId 对应后端 tierId 字段，作为 React 列表 key 和 tierId 使用
  title: string;
  currentPrice: number | string;
  originalPrice: number | string;
  validDays: string;
  features: string[];
  type: string; // string 兼容 '1', '2', '3'
  tag?: string;
}

export interface SubscriptionListProps {
  plans: SubscriptionPlanProps[];
}

export interface ExtensionMessage {
  source?: string;
  action?: string;
  originalAction?: string;
  platform?: string;
  isLoggedIn?: boolean;
  data?: Record<string, boolean>;
}