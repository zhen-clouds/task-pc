// 用户类型定义
export interface User {
  id: string;
  username: string;
  email?: string;
  avatar?: string; // base64编码的头像
  created_at: string;
  updated_at: string;
}

// 登录请求
export interface LoginRequest {
  username: string;
  password: string;
}

// 注册请求
export interface RegisterRequest {
  username: string;
  password: string;
  email?: string;
}

// 认证响应
export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
}

// 重置密码请求
export interface ResetPasswordRequest {
  username: string;
  email: string;
}

// 确认重置请求
export interface ConfirmResetRequest {
  username: string;
  reset_token: string;
  new_password: string;
}

// 修改密码请求
export interface ChangePasswordRequest {
  user_id: string;
  old_password: string;
  new_password: string;
}

// 清空数据请求
export interface ClearDataRequest {
  user_id: string;
}

// 注销账号请求
export interface DeleteAccountRequest {
  user_id: string;
  password: string;
}
