import { invoke } from '@tauri-apps/api/core';
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  ResetPasswordRequest,
  ConfirmResetRequest,
  ChangePasswordRequest,
  ClearDataRequest,
  DeleteAccountRequest,
} from '../types/user';

/**
 * 初始化数据库连接
 */
export async function initDatabase(): Promise<string> {
  try {
    const result = await invoke<string>('init_database');
    return result;
  } catch (error) {
    throw new Error(`数据库初始化失败: ${error}`);
  }
}

/**
 * 用户登录
 */
export async function login(request: LoginRequest): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('login', { request });
    return result;
  } catch (error) {
    throw new Error(`登录失败: ${error}`);
  }
}

/**
 * 用户注册
 */
export async function register(request: RegisterRequest): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('register', { request });
    return result;
  } catch (error) {
    throw new Error(`注册失败: ${error}`);
  }
}

/**
 * 请求重置密码
 */
export async function requestResetPassword(
  request: ResetPasswordRequest
): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('request_reset_password', { request });
    return result;
  } catch (error) {
    throw new Error(`请求重置密码失败: ${error}`);
  }
}

/**
 * 确认重置密码
 */
export async function confirmResetPassword(
  request: ConfirmResetRequest
): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('confirm_reset_password', { request });
    return result;
  } catch (error) {
    throw new Error(`确认重置密码失败: ${error}`);
  }
}

/**
 * 修改密码
 */
export async function changePassword(
  request: ChangePasswordRequest
): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('change_password', { request });
    return result;
  } catch (error) {
    throw new Error(`修改密码失败: ${error}`);
  }
}

/**
 * 清空用户数据
 */
export async function clearUserData(
  request: ClearDataRequest
): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('clear_user_data', { request });
    return result;
  } catch (error) {
    throw new Error(`清空数据失败: ${error}`);
  }
}

/**
 * 注销账号
 */
export async function deleteAccount(
  request: DeleteAccountRequest
): Promise<AuthResponse> {
  try {
    const result = await invoke<AuthResponse>('delete_account', { request });
    return result;
  } catch (error) {
    throw new Error(`注销账号失败: ${error}`);
  }
}
