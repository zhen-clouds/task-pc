use crate::models::user::{
    User, LoginRequest, RegisterRequest, AuthResponse,
    ResetPasswordRequest, ConfirmResetRequest, ChangePasswordRequest, ClearDataRequest, DeleteAccountRequest
};
use bcrypt::{hash, verify, DEFAULT_COST};
use chrono::Utc;
use tokio_postgres::Client;
use uuid::Uuid;

// 用户登录
pub async fn login(client: &Client, request: LoginRequest) -> Result<AuthResponse, String> {
    
    // 查询用户 - 大小写不敏感
    let row = client
        .query_opt(
            "SELECT id, username, password_hash, email, created_at, updated_at FROM pc_users WHERE LOWER(username) = LOWER($1)",
            &[&request.username],
        )
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    match row {
        Some(row) => {
            let password_hash: String = row.get(2);

            // 验证密码
            let valid = verify(&request.password, &password_hash)
                .map_err(|e| format!("密码验证错误: {}", e))?;

            if valid {
                let user = User {
                    id: row.get(0),
                    username: row.get(1),
                    password_hash: String::new(), // 不返回密码哈希
                    email: row.get(3),
                    created_at: row.get(4),
                    updated_at: row.get(5),
                };

                Ok(AuthResponse {
                    success: true,
                    message: "登录成功".to_string(),
                    user: Some(user),
                })
            } else {
                Ok(AuthResponse {
                    success: false,
                    message: "用户名或密码错误".to_string(),
                    user: None,
                })
            }
        }
        None => Ok(AuthResponse {
            success: false,
            message: "用户名或密码错误".to_string(),
            user: None,
        }),
    }
}

// 用户注册
pub async fn register(client: &Client, request: RegisterRequest) -> Result<AuthResponse, String> {
    // 检查用户名是否已存在（大小写不敏感）
    let exists = client
        .query_opt("SELECT id FROM pc_users WHERE LOWER(username) = LOWER($1)", &[&request.username])
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    if exists.is_some() {
        return Ok(AuthResponse {
            success: false,
            message: "用户名已存在".to_string(),
            user: None,
        });
    }

    // 哈希密码
    let password_hash = hash(&request.password, DEFAULT_COST)
        .map_err(|e| format!("密码加密错误: {}", e))?;

    let user_id = Uuid::new_v4();
    let now = Utc::now().naive_utc();

    // 注册信息
    println!("注册用户: {}", request.username);
    println!("邮箱: {:?}", request.email);

    // 插入用户
    let result = match &request.email {
        Some(email) => {
            client.execute(
                "INSERT INTO pc_users (id, username, password_hash, email, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6)",
                &[&user_id, &request.username.as_str(), &password_hash.as_str(), &email.as_str(), &now, &now]
            ).await
        },
        None => {
            client.execute(
                "INSERT INTO pc_users (id, username, password_hash, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5)",
                &[&user_id, &request.username.as_str(), &password_hash.as_str(), &now, &now]
            ).await
        }
    };

    result.map_err(|e| format!("数据库插入错误: {}", e))?;

    let user = User {
        id: user_id,
        username: request.username,
        password_hash: String::new(),
        email: request.email,
        created_at: now,
        updated_at: now,
    };

    Ok(AuthResponse {
        success: true,
        message: "注册成功".to_string(),
        user: Some(user),
    })
}

// 请求重置密码（生成重置令牌）
pub async fn request_reset_password(
    client: &Client,
    request: ResetPasswordRequest,
) -> Result<AuthResponse, String> {
    // 查询用户
    let row = client
        .query_opt(
            "SELECT id, email FROM pc_users WHERE username = $1",
            &[&request.username],
        )
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    match row {
        Some(row) => {
            let email: Option<String> = row.get(1);

            // 验证邮箱是否匹配
            if email.as_ref() != Some(&request.email) {
                return Ok(AuthResponse {
                    success: false,
                    message: "用户名或邮箱不匹配".to_string(),
                    user: None,
                });
            }

            // 生成重置令牌（简单的UUID）
            let reset_token = Uuid::new_v4().to_string();
            let expires = Utc::now().naive_utc() + chrono::Duration::hours(24);

            // 更新重置令牌
            client
                .execute(
                    "UPDATE pc_users SET reset_token = $1, reset_token_expires = $2 WHERE username = $3",
                    &[&reset_token, &expires, &request.username.as_str()],
                )
                .await
                .map_err(|e| format!("数据库更新错误: {}", e))?;

            // 实际应用中应该发送邮件，这里只返回令牌（仅用于演示）
            Ok(AuthResponse {
                success: true,
                message: format!("重置令牌已生成: {}", reset_token),
                user: None,
            })
        }
        None => Ok(AuthResponse {
            success: false,
            message: "用户不存在".to_string(),
            user: None,
        }),
    }
}

// 确认重置密码
pub async fn confirm_reset_password(
    client: &Client,
    request: ConfirmResetRequest,
) -> Result<AuthResponse, String> {
    // 查询用户和令牌
    let row = client
        .query_opt(
            "SELECT id, reset_token, reset_token_expires FROM pc_users WHERE username = $1",
            &[&request.username],
        )
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    match row {
        Some(row) => {
            let reset_token: Option<String> = row.get(1);
            let expires: Option<chrono::NaiveDateTime> = row.get(2);

            // 验证令牌
            if reset_token.as_ref() != Some(&request.reset_token) {
                return Ok(AuthResponse {
                    success: false,
                    message: "无效的重置令牌".to_string(),
                    user: None,
                });
            }

            // 验证令牌是否过期
            if let Some(exp) = expires {
                if exp < Utc::now().naive_utc() {
                    return Ok(AuthResponse {
                        success: false,
                        message: "重置令牌已过期".to_string(),
                        user: None,
                    });
                }
            }

            // 哈希新密码
            let new_password_hash = hash(&request.new_password, DEFAULT_COST)
                .map_err(|e| format!("密码加密错误: {}", e))?;

            // 更新密码并清除令牌
            client
                .execute(
                    "UPDATE pc_users SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = $2 WHERE username = $3",
                    &[&new_password_hash.as_str(), &Utc::now().naive_utc(), &request.username.as_str()],
                )
                .await
                .map_err(|e| format!("数据库更新错误: {}", e))?;

            Ok(AuthResponse {
                success: true,
                message: "密码重置成功".to_string(),
                user: None,
            })
        }
        None => Ok(AuthResponse {
            success: false,
            message: "用户不存在".to_string(),
            user: None,
        }),
    }
}

// 修改密码
pub async fn change_password(
    client: &Client,
    request: ChangePasswordRequest,
) -> Result<AuthResponse, String> {
    // 解析用户ID
    let user_id = Uuid::parse_str(&request.user_id)
        .map_err(|e| format!("无效的用户ID: {}", e))?;

    // 查询用户
    let row = client
        .query_opt(
            "SELECT id, username, password_hash FROM pc_users WHERE id = $1",
            &[&user_id],
        )
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    match row {
        Some(row) => {
            let password_hash: String = row.get(2);

            // 验证旧密码
            let valid = verify(&request.old_password, &password_hash)
                .map_err(|e| format!("密码验证错误: {}", e))?;

            if !valid {
                return Ok(AuthResponse {
                    success: false,
                    message: "旧密码不正确".to_string(),
                    user: None,
                });
            }

            // 哈希新密码
            let new_password_hash = hash(&request.new_password, DEFAULT_COST)
                .map_err(|e| format!("密码加密错误: {}", e))?;

            // 更新密码
            client
                .execute(
                    "UPDATE pc_users SET password_hash = $1, updated_at = $2 WHERE id = $3",
                    &[&new_password_hash.as_str(), &Utc::now().naive_utc(), &user_id],
                )
                .await
                .map_err(|e| format!("数据库更新错误: {}", e))?;

            Ok(AuthResponse {
                success: true,
                message: "密码修改成功".to_string(),
                user: None,
            })
        }
        None => Ok(AuthResponse {
            success: false,
            message: "用户不存在".to_string(),
            user: None,
        }),
    }
}

// 清空用户数据
pub async fn clear_user_data(
    client: &Client,
    request: ClearDataRequest,
) -> Result<AuthResponse, String> {
    println!("[CLEAR_DATA] 开始清空用户数据...");

    // 解析用户ID
    let user_id = Uuid::parse_str(&request.user_id)
        .map_err(|e| {
            let msg = format!("无效的用户ID: {}", e);
            println!("[CLEAR_DATA] ❌ {}", msg);
            msg
        })?;

    println!("[CLEAR_DATA] 用户ID: {}", user_id);

    // 检查用户是否存在
    let exists = client
        .query_opt("SELECT id FROM pc_users WHERE id = $1", &[&user_id])
        .await
        .map_err(|e| {
            let msg = format!("数据库查询错误: {}", e);
            println!("[CLEAR_DATA] ❌ {}", msg);
            msg
        })?;

    if exists.is_none() {
        let msg = "用户不存在".to_string();
        println!("[CLEAR_DATA] ❌ {}", msg);
        return Ok(AuthResponse {
            success: false,
            message: msg,
            user: None,
        });
    }

    println!("[CLEAR_DATA] 用户存在，开始删除任务数据...");

    // 删除所有任务相关数据 (如果存在tasks表)
    match client
        .execute("DELETE FROM pc_tasks WHERE user_id = $1", &[&user_id])
        .await
    {
        Ok(rows_affected) => {
            println!("[CLEAR_DATA] ✓ 已删除 {} 个任务记录", rows_affected);
        },
        Err(e) => {
            let msg = format!("删除任务数据失败: {}", e);
            println!("[CLEAR_DATA] ❌ {}", msg);
            return Err(msg);
        }
    }

    println!("[CLEAR_DATA] 开始删除日志数据...");

    // 删除所有日志数据 (如果存在logs表)
    match client
        .execute("DELETE FROM pc_logs WHERE user_id = $1", &[&user_id])
        .await
    {
        Ok(rows_affected) => {
            println!("[CLEAR_DATA] ✓ 已删除 {} 个日志记录", rows_affected);
        },
        Err(e) => {
            let msg = format!("删除日志数据失败: {}", e);
            println!("[CLEAR_DATA] ❌ {}", msg);
            return Err(msg);
        }
    }

    println!("[CLEAR_DATA] ✅ 数据清空成功");
    Ok(AuthResponse {
        success: true,
        message: "所有数据已清空".to_string(),
        user: None,
    })
}

// 注销账号
pub async fn delete_account(
    client: &Client,
    request: DeleteAccountRequest,
) -> Result<AuthResponse, String> {
    // 解析用户ID
    let user_id = Uuid::parse_str(&request.user_id)
        .map_err(|e| format!("无效的用户ID: {}", e))?;

    // 查询用户
    let row = client
        .query_opt(
            "SELECT id, username, password_hash FROM pc_users WHERE id = $1",
            &[&user_id],
        )
        .await
        .map_err(|e| format!("数据库查询错误: {}", e))?;

    match row {
        Some(row) => {
            let password_hash: String = row.get(2);

            // 验证密码
            let valid = verify(&request.password, &password_hash)
                .map_err(|e| format!("密码验证错误: {}", e))?;

            if !valid {
                return Ok(AuthResponse {
                    success: false,
                    message: "密码不正确".to_string(),
                    user: None,
                });
            }

            // 删除所有任务相关数据
            let _ = client
                .execute("DELETE FROM pc_tasks WHERE user_id = $1", &[&user_id])
                .await;

            // 删除所有日志数据
            let _ = client
                .execute("DELETE FROM pc_logs WHERE user_id = $1", &[&user_id])
                .await;

            // 删除用户
            client
                .execute("DELETE FROM pc_users WHERE id = $1", &[&user_id])
                .await
                .map_err(|e| format!("删除用户失败: {}", e))?;

            Ok(AuthResponse {
                success: true,
                message: "账号已注销".to_string(),
                user: None,
            })
        }
        None => Ok(AuthResponse {
            success: false,
            message: "用户不存在".to_string(),
            user: None,
        }),
    }
}
