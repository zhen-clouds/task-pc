mod db;
mod models;
mod auth;
mod config;

use db::Database;
use tokio_postgres::Client;
use models::user::{LoginRequest, RegisterRequest, ResetPasswordRequest, ConfirmResetRequest, AuthResponse, ChangePasswordRequest, ClearDataRequest, DeleteAccountRequest};
use models::task::{Task, CreateTaskRequest, UpdateTaskRequest, DeleteTaskRequest, GetTasksRequest, TaskResponse};
use models::log::{Log, CreateLogRequest, DeleteLogRequest, ClearLogsRequest, LogResponse};
use std::sync::Arc;
use std::path::PathBuf;
use tokio::sync::Mutex;
use tauri::{Manager, menu::{Menu, MenuItem}, tray::{TrayIconBuilder, TrayIconEvent}};
use serde_json;

// 全局数据库实例
#[derive(Clone)]
pub struct AppState {
    pub db: Arc<Mutex<Database>>,
    pub connection_string: Arc<Mutex<Option<String>>>,
    pub config: Arc<Mutex<Option<config::Config>>>,
}

// 初始化数据库连接 - 使用预加载的配置
#[tauri::command]
async fn init_database(state: tauri::State<'_, AppState>, app: tauri::AppHandle) -> Result<String, String> {
    println!("========== 开始初始化数据库 ==========");

    // 从AppState获取预加载的配置
    let config_guard = state.config.lock().await;
    let mut config_option = config_guard.clone();
    drop(config_guard);

    // 如果没有预加载，则在运行时直接加载
    if config_option.is_none() {
        println!("配置文件未预加载，尝试实时加载...");
        if let Some(config) = preload_config(&app) {
            println!("✓ 实时加载配置文件成功");
            config_option = Some(config);

            // 更新AppState中的配置
            let mut config_guard = state.config.lock().await;
            *config_guard = config_option.clone();
        }
    }

    let config = config_option.ok_or_else(|| {
        let error_msg = "无法加载配置文件。请确保配置文件存在于正确位置。".to_string();
        println!("错误: {}", error_msg);
        error_msg
    })?;

    println!("✓ 获取到配置文件");
    initialize_database_with_config(state, config.clone(), PathBuf::from("config.toml")).await
}

// 预加载配置文件 - 在应用启动时调用
fn preload_config(app: &tauri::AppHandle) -> Option<config::Config> {
    println!("========== 开始预加载配置文件 ==========");

    // 方法1: 使用Tauri的路径解析获取Resources目录
    println!("使用Tauri路径解析获取Resources目录...");
    if let Ok(resources_dir) = app.path().resource_dir() {
        // 配置文件位置：Resources/config.toml（Tauri标准位置）
        let config_path = resources_dir.join("config.toml");
        println!("✓ 获取到Resources目录: {:?}", resources_dir);
        println!("✓ 检查配置文件路径: {:?}", config_path);

        if config_path.exists() {
            println!("✓ 从Resources目录找到配置文件");
            match config::Config::load(&config_path) {
                Ok(loaded_config) => {
                    println!("✓ 成功加载配置文件");
                    println!("========== 配置文件预加载完成 ==========");
                    return Some(loaded_config);
                },
                Err(e) => {
                    println!("✗ 读取配置文件失败: {}", e);
                }
            }
        } else {
            println!("✗ 配置文件不存在于Resources目录: {:?}", config_path);
        }
    }

    // 方法2: 如果Resources目录方法失败，尝试开发环境路径
    println!("尝试开发环境路径...");
    let dev_paths = [
        PathBuf::from("resources/config.toml"),
        PathBuf::from("config/config.toml"),
        PathBuf::from("config.toml"),
        PathBuf::from("./config.toml"),
    ];

    for path in &dev_paths {
        println!("检查配置文件路径: {:?}", path);
        if path.exists() {
            println!("✓ 找到配置文件: {:?}", path);
            match config::Config::load(path) {
                Ok(loaded_config) => {
                    println!("✓ 成功加载配置文件");
                    println!("========== 配置文件预加载完成 ==========");
                    return Some(loaded_config);
                },
                Err(e) => {
                    println!("✗ 读取配置文件失败: {}", e);
                }
            }
        } else {
            println!("✗ 配置文件不存在: {:?}", path);
        }
    }

    println!("✗ 无法找到或加载任何配置文件");
    None
}

// 使用配置初始化数据库的辅助函数
async fn initialize_database_with_config(
    state: tauri::State<'_, AppState>,
    config: config::Config,
    config_path: PathBuf
) -> Result<String, String> {
    println!("========== 开始连接数据库 ==========");
    let connection_string = config.get_connection_string();
    let connection_string_alt = config.get_connection_string_alt();

    println!("连接字符串 (格式1): {}", connection_string);
    println!("连接字符串 (格式2): {}", connection_string_alt);
    println!("配置文件路径: {:?}", config_path);

    // 保存连接字符串到AppState和数据库
    {
        let mut conn_str_guard = state.connection_string.lock().await;
        *conn_str_guard = Some(connection_string.clone());
    }
    {
        let db = state.db.lock().await;
        db.set_connection_string(connection_string.clone()).await;
    }

    println!("尝试连接数据库...");
    let db = state.db.lock().await;

    // 先测试连接
    let test_client = match db.get_client().await {
        Ok(client) => client,
        Err(e) => {
            println!("✗ 数据库连接失败: {}", e);
            println!("尝试备用连接字符串...");

            // 尝试备用连接字符串
            let mut conn_str_guard = state.connection_string.lock().await;
            *conn_str_guard = Some(connection_string_alt.clone());
            drop(conn_str_guard);
            {
                let db = state.db.lock().await;
                db.set_connection_string(connection_string_alt.clone()).await;
            }

            match db.get_client().await {
                Ok(client) => {
                    println!("✓ 备用连接字符串连接成功!");
                    client
                },
                Err(e2) => {
                    println!("✗ 备用连接也失败: {}", e2);
                    return Err(format!("数据库连接失败，请检查网络连接和数据库服务器状态。错误详情: {} | {}", e, e2));
                }
            }
        }
    };

    // 测试连接并初始化表
    drop(test_client); // 释放测试连接

    println!("初始化数据库表...");
    match db.init_tables().await {
        Ok(_) => {
            println!("✓ 数据库表初始化成功!");
        },
        Err(e) => {
            println!("✗ 数据库表初始化失败: {}", e);
            return Err(format!("数据库表初始化失败: {}", e));
        }
    }

    println!("========== 数据库初始化完成 ==========");
    Ok("数据库初始化成功".to_string())
}

// 确保数据库已初始化（如果没有则自动初始化）
async fn ensure_database_initialized(state: &tauri::State<'_, AppState>, app: &tauri::AppHandle) -> Result<(), String> {
    // 检查是否已经有连接字符串
    {
        let connection_string = state.connection_string.lock().await;
        if connection_string.is_some() {
            // 已经初始化过了
            return Ok(());
        }
    }

    println!("⚠️ 数据库未初始化，尝试自动初始化...");

    match init_database(state.clone(), app.clone()).await {
        Ok(msg) => {
            println!("✓ {}", msg);
            Ok(())
        },
        Err(e) => {
            let error_msg = format!("❌ 数据库自动初始化失败: {}", e);
            eprintln!("{}", error_msg);
            Err(error_msg)
        }
    }
}

// 用户登录
#[tauri::command]
async fn login(state: tauri::State<'_, AppState>, request: LoginRequest, app: tauri::AppHandle) -> Result<AuthResponse, String> {
    // 确保数据库已初始化
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::login(&client, request).await
}

// 用户注册
#[tauri::command]
async fn register(state: tauri::State<'_, AppState>, request: RegisterRequest, app: tauri::AppHandle) -> Result<AuthResponse, String> {
    // 确保数据库已初始化
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::register(&client, request).await
}

// 请求重置密码
#[tauri::command]
async fn request_reset_password(
    state: tauri::State<'_, AppState>,
    request: ResetPasswordRequest,
    app: tauri::AppHandle,
) -> Result<AuthResponse, String> {
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::request_reset_password(&client, request).await
}

// 确认重置密码
#[tauri::command]
async fn confirm_reset_password(
    state: tauri::State<'_, AppState>,
    request: ConfirmResetRequest,
    app: tauri::AppHandle,
) -> Result<AuthResponse, String> {
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::confirm_reset_password(&client, request).await
}

// 修改密码
#[tauri::command]
async fn change_password(
    state: tauri::State<'_, AppState>,
    request: ChangePasswordRequest,
    app: tauri::AppHandle,
) -> Result<AuthResponse, String> {
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::change_password(&client, request).await
}

// 清空用户数据
#[tauri::command]
async fn clear_user_data(
    state: tauri::State<'_, AppState>,
    request: ClearDataRequest,
    app: tauri::AppHandle,
) -> Result<AuthResponse, String> {
    println!("[CLEAR_DATA] 开始处理清空数据请求...");

    ensure_database_initialized(&state, &app).await.map_err(|e| {
        let msg = format!("数据库初始化失败: {}", e);
        println!("[CLEAR_DATA] ❌ {}", msg);
        msg
    })?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| {
        let msg = format!("数据库连接错误: {}", e);
        println!("[CLEAR_DATA] ❌ {}", msg);
        msg
    })?;

    println!("[CLEAR_DATA] ✓ 数据库连接正常");

    match auth::clear_user_data(&client, request).await {
        Ok(response) => {
            if response.success {
                println!("[CLEAR_DATA] ✅ 数据清空成功");
            } else {
                println!("[CLEAR_DATA] ⚠️ 数据清空业务失败: {}", response.message);
            }
            Ok(response)
        },
        Err(e) => {
            println!("[CLEAR_DATA] ❌ 数据清空异常: {}", e);
            Err(e)
        }
    }
}

// 注销账号
#[tauri::command]
async fn delete_account(
    state: tauri::State<'_, AppState>,
    request: DeleteAccountRequest,
    app: tauri::AppHandle,
) -> Result<AuthResponse, String> {
    ensure_database_initialized(&state, &app).await.map_err(|e| format!("数据库初始化失败: {}", e))?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    auth::delete_account(&client, request).await
}

// ==================== 任务相关命令 ====================

// 创建任务
#[tauri::command]
async fn create_task(state: tauri::State<'_, AppState>, request: CreateTaskRequest, app: tauri::AppHandle) -> Result<TaskResponse, String> {
    // 将String user_id解析为UUID
    let user_uuid = match uuid::Uuid::parse_str(&request.user_id) {
        Ok(uuid) => uuid,
        Err(e) => {
            return Err(format!("无效的用户ID格式: {}", e));
        }
    };

    // 确保数据库已初始化
    ensure_database_initialized(&state, &app).await?;

    let db = state.db.lock().await;
    let client_arc = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;
    let client: &Client = &client_arc;

    let now_utc = chrono::Utc::now();
    let now_naive = now_utc.naive_utc();
    let deadline_naive = request.deadline.naive_utc();

    // 转换字符串到枚举
    let status_enum = match request.status.as_str() {
        "Pending" => models::task::TaskStatus::Pending,
        "InProgress" => models::task::TaskStatus::InProgress,
        "Completed" => models::task::TaskStatus::Completed,
        _ => {
            return Err(format!("无效的任务状态: {}", request.status));
        }
    };

    let priority_enum = match request.priority.as_str() {
        "Low" => models::task::TaskPriority::Low,
        "Medium" => models::task::TaskPriority::Medium,
        "High" => models::task::TaskPriority::High,
        _ => {
            return Err(format!("无效的任务优先级: {}", request.priority));
        }
    };

    // 准备插入数据
    let status_str = match status_enum {
        models::task::TaskStatus::Pending => "pending".to_string(),
        models::task::TaskStatus::InProgress => "inprogress".to_string(),
        models::task::TaskStatus::Completed => "completed".to_string(),
    };
    let priority_str = match priority_enum {
        models::task::TaskPriority::Low => "low".to_string(),
        models::task::TaskPriority::Medium => "medium".to_string(),
        models::task::TaskPriority::High => "high".to_string(),
    };

    let row = if status_enum == models::task::TaskStatus::Completed {
        // 如果状态是Completed，设置completed_at为当前时间
        match client.query_one(
            "INSERT INTO pc_tasks (user_id, title, description, status, priority, deadline, created_at, updated_at, completed_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING id, user_id, title, description, status, priority, deadline, created_at, updated_at, completed_at",
            &[
                &user_uuid,
                &request.title,
                &request.description,
                &status_str,
                &priority_str,
                &deadline_naive,
                &now_naive,
                &now_naive,
                &now_naive,
            ],
        ).await {
            Ok(row) => row,
            Err(e) => {
                let error_msg = format!("{}", e);
                let msg = format!("创建任务失败: {}", e);

                if error_msg.contains("does not exist") {
                    eprintln!("错误: tasks表不存在，请检查数据库初始化");
                }

                return Err(msg);
            }
        }
    } else {
        // 如果不是Completed，completed_at为NULL
        match client.query_one(
            "INSERT INTO pc_tasks (user_id, title, description, status, priority, deadline, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id, user_id, title, description, status, priority, deadline, created_at, updated_at, completed_at",
            &[
                &user_uuid,
                &request.title,
                &request.description,
                &status_str,
                &priority_str,
                &deadline_naive,
                &now_naive,
                &now_naive,
            ],
        ).await {
            Ok(row) => row,
            Err(e) => {
                let error_msg = format!("{}", e);
                let msg = format!("创建任务失败: {}", e);

                if error_msg.contains("does not exist") {
                    eprintln!("错误: tasks表不存在，请检查数据库初始化");
                }

                return Err(msg);
            }
        }
    };

    // 解析返回的数据
    let deadline_naive: chrono::NaiveDateTime = row.get(6);
    let created_at_naive: chrono::NaiveDateTime = row.get(7);
    let updated_at_naive: chrono::NaiveDateTime = row.get(8);
    let completed_at_naive: Option<chrono::NaiveDateTime> = row.get(9);

    // 转换为带时区的时间戳
    let deadline = chrono::DateTime::from_utc(deadline_naive, chrono::Utc);
    let created_at = chrono::DateTime::from_utc(created_at_naive, chrono::Utc);
    let updated_at = chrono::DateTime::from_utc(updated_at_naive, chrono::Utc);
    let completed_at = completed_at_naive.map(|naive| chrono::DateTime::from_utc(naive, chrono::Utc));

    let task = Task {
        id: row.get(0),
        user_id: row.get(1),
        title: row.get(2),
        description: row.get(3),
        status: match row.get::<_, String>(4).as_str() {
            "pending" | "Pending" => models::task::TaskStatus::Pending,
            "inprogress" | "InProgress" => models::task::TaskStatus::InProgress,
            "completed" | "Completed" => models::task::TaskStatus::Completed,
            _ => models::task::TaskStatus::Pending,
        },
        priority: match row.get::<_, String>(5).as_str() {
            "low" | "Low" => models::task::TaskPriority::Low,
            "medium" | "Medium" => models::task::TaskPriority::Medium,
            "high" | "High" => models::task::TaskPriority::High,
            _ => models::task::TaskPriority::Medium,
        },
        deadline,
        created_at,
        updated_at,
        completed_at,
    };

    Ok(TaskResponse {
        success: true,
        message: "任务创建成功".to_string(),
        task: Some(task),
        tasks: None,
    })
}

// 获取用户的所有任务
#[tauri::command]
async fn get_tasks(state: tauri::State<'_, AppState>, request: GetTasksRequest, app: tauri::AppHandle) -> Result<TaskResponse, String> {
    // 将String user_id解析为UUID
    let user_uuid = match uuid::Uuid::parse_str(&request.user_id) {
        Ok(uuid) => uuid,
        Err(e) => {
            return Err(format!("无效的用户ID格式: {}", e));
        }
    };

    ensure_database_initialized(&state, &app).await?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    let rows = match client.query(
        "SELECT id, user_id, title, description, status, priority, deadline, created_at, updated_at, completed_at
         FROM pc_tasks WHERE user_id = $1 ORDER BY created_at DESC",
        &[&user_uuid],
    ).await {
        Ok(rows) => rows,
        Err(e) => {
            return Err(format!("获取任务列表失败: {}", e));
        }
    };

    let mut tasks = Vec::new();
    for row in rows.iter() {
        let deadline_naive: chrono::NaiveDateTime = row.get(6);
        let created_at_naive: chrono::NaiveDateTime = row.get(7);
        let updated_at_naive: chrono::NaiveDateTime = row.get(8);
        let completed_at_naive: Option<chrono::NaiveDateTime> = row.get(9);

        // 转换为带时区的时间戳
        let deadline = chrono::DateTime::from_utc(deadline_naive, chrono::Utc);
        let created_at = chrono::DateTime::from_utc(created_at_naive, chrono::Utc);
        let updated_at = chrono::DateTime::from_utc(updated_at_naive, chrono::Utc);
        let completed_at = completed_at_naive.map(|naive| chrono::DateTime::from_utc(naive, chrono::Utc));

        let task = Task {
            id: row.get(0),
            user_id: row.get(1),
            title: row.get(2),
            description: row.get(3),
            status: match row.get::<_, String>(4).as_str() {
                "pending" | "Pending" => models::task::TaskStatus::Pending,
                "inprogress" | "InProgress" => models::task::TaskStatus::InProgress,
                "completed" | "Completed" => models::task::TaskStatus::Completed,
                _ => models::task::TaskStatus::Pending,
            },
            priority: match row.get::<_, String>(5).as_str() {
                "low" => models::task::TaskPriority::Low,
                "medium" => models::task::TaskPriority::Medium,
                "high" => models::task::TaskPriority::High,
                _ => models::task::TaskPriority::Medium,
            },
            deadline,
            created_at,
            updated_at,
            completed_at,
        };
        tasks.push(task);
    }

    Ok(TaskResponse {
        success: true,
        message: "获取任务列表成功".to_string(),
        task: None,
        tasks: Some(tasks),
    })
}

// 更新任务 - 简化版本
#[tauri::command]
async fn edit_task_item(state: tauri::State<'_, AppState>, request: UpdateTaskRequest, app: tauri::AppHandle) -> Result<TaskResponse, String> {
    // 将String user_id解析为UUID
    let user_uuid = match uuid::Uuid::parse_str(&request.user_id) {
        Ok(uuid) => uuid,
        Err(e) => {
            return Err(format!("无效的用户ID格式: {}", e));
        }
    };

    ensure_database_initialized(&state, &app).await?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    let now_naive = chrono::Utc::now().naive_utc();

    // 构建参数数组，使用 COALESCE 只更新非空字段
    let title_param = request.title.as_deref();
    let description_param = request.description.as_deref();
    let status_param = request.status.as_ref().map(|s| match s.as_str() {
        "Pending" => "pending",
        "InProgress" => "inprogress",
        "Completed" => "completed",
        _ => "pending"
    });
    let priority_param = request.priority.as_ref().map(|p| match p.as_str() {
        "Low" => "low",
        "Medium" => "medium",
        "High" => "high",
        _ => "medium"
    });
    let deadline_param = request.deadline.map(|d| d.naive_utc());

    let row = client.query_opt(
        "UPDATE pc_tasks SET
            title = COALESCE($3, title),
            description = COALESCE($4, description),
            status = COALESCE($5, status),
            priority = COALESCE($6, priority),
            deadline = COALESCE($7, deadline),
            updated_at = $8,
            completed_at = CASE WHEN $5 = 'completed' THEN $8 ELSE completed_at END
         WHERE id = $1 AND user_id = $2
         RETURNING id, user_id, title, description, status, priority, deadline, created_at, updated_at, completed_at",
        &[
            &request.id,
            &user_uuid,
            &title_param,
            &description_param,
            &status_param,
            &priority_param,
            &deadline_param,
            &now_naive,
        ],
    ).await.map_err(|e| format!("更新任务失败: {}", e))?;

    if let Some(row) = row {
        let deadline_naive: chrono::NaiveDateTime = row.get(6);
        let created_at_naive: chrono::NaiveDateTime = row.get(7);
        let updated_at_naive: chrono::NaiveDateTime = row.get(8);
        let completed_at_naive: Option<chrono::NaiveDateTime> = row.get(9);

        // 转换为带时区的时间戳
        let deadline = chrono::DateTime::from_utc(deadline_naive, chrono::Utc);
        let created_at = chrono::DateTime::from_utc(created_at_naive, chrono::Utc);
        let updated_at = chrono::DateTime::from_utc(updated_at_naive, chrono::Utc);
        let completed_at = completed_at_naive.map(|naive| chrono::DateTime::from_utc(naive, chrono::Utc));

        let task = Task {
            id: row.get(0),
            user_id: row.get(1),
            title: row.get(2),
            description: row.get(3),
            status: match row.get::<_, String>(4).as_str() {
                "pending" | "Pending" => models::task::TaskStatus::Pending,
                "inprogress" | "InProgress" => models::task::TaskStatus::InProgress,
                "completed" | "Completed" => models::task::TaskStatus::Completed,
                _ => models::task::TaskStatus::Pending,
            },
            priority: match row.get::<_, String>(5).as_str() {
                "low" => models::task::TaskPriority::Low,
                "medium" => models::task::TaskPriority::Medium,
                "high" => models::task::TaskPriority::High,
                _ => models::task::TaskPriority::Medium,
            },
            deadline,
            created_at,
            updated_at,
            completed_at,
        };

        Ok(TaskResponse {
            success: true,
            message: "任务更新成功".to_string(),
            task: Some(task),
            tasks: None,
        })
    } else {
        Ok(TaskResponse {
            success: false,
            message: "任务不存在或无权限修改".to_string(),
            task: None,
            tasks: None,
        })
    }
}

// 删除任务
#[tauri::command]
async fn delete_task_item(state: tauri::State<'_, AppState>, request: DeleteTaskRequest, app: tauri::AppHandle) -> Result<TaskResponse, String> {
    // 将String user_id解析为UUID
    let user_uuid = match uuid::Uuid::parse_str(&request.user_id) {
        Ok(uuid) => uuid,
        Err(e) => {
            return Err(format!("无效的用户ID格式: {}", e));
        }
    };

    ensure_database_initialized(&state, &app).await?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| format!("数据库连接错误: {}", e))?;

    let rows_affected = client.execute(
        "DELETE FROM pc_tasks WHERE id = $1 AND user_id = $2",
        &[&request.id, &user_uuid],
    ).await.map_err(|e| format!("删除任务失败: {}", e))?;

    if rows_affected > 0 {
        Ok(TaskResponse {
            success: true,
            message: "任务删除成功".to_string(),
            task: None,
            tasks: None,
        })
    } else {
        Ok(TaskResponse {
            success: false,
            message: "任务不存在或无权限删除".to_string(),
            task: None,
            tasks: None,
        })
    }
}

// 调试命令：测试任务创建
#[tauri::command]
async fn debug_task_create(_state: tauri::State<'_, AppState>, raw_request: serde_json::Value, _app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    println!("\n========== [DEBUG] 收到原始请求 ==========");
    println!("[DEBUG] 原始JSON: {}", serde_json::to_string_pretty(&raw_request).unwrap_or_default());
    println!("[DEBUG] 请求键: {:?}", raw_request.as_object().map(|keys| keys.keys().collect::<Vec<_>>()));

    // 尝试解析为 CreateTaskRequest
    match serde_json::from_value::<CreateTaskRequest>(raw_request.clone()) {
        Ok(parsed) => {
            println!("[DEBUG] ✅ 解析成功!");
            println!("[DEBUG] user_id (String): {}", parsed.user_id);

            // 尝试将字符串转换为UUID
            match uuid::Uuid::parse_str(&parsed.user_id) {
                Ok(uuid) => {
                    println!("[DEBUG] ✅ UUID解析成功: {}", uuid);
                    Ok(serde_json::json!({
                        "success": true,
                        "message": "解析成功，UUID也有效",
                        "parsed": {
                            "user_id_string": parsed.user_id,
                            "user_id_uuid": uuid.to_string(),
                            "title": parsed.title
                        }
                    }))
                }
                Err(uuid_err) => {
                    println!("[DEBUG] ❌ UUID解析失败: {}", uuid_err);
                    Ok(serde_json::json!({
                        "success": false,
                        "message": "JSON解析成功，但UUID无效",
                        "json_parsed": {
                            "user_id": parsed.user_id,
                            "title": parsed.title
                        },
                        "uuid_error": uuid_err.to_string()
                    }))
                }
            }
        }
        Err(e) => {
            println!("[DEBUG] ❌ JSON解析失败: {}", e);
            Ok(serde_json::json!({
                "success": false,
                "message": format!("JSON解析失败: {}", e),
                "error": e.to_string()
            }))
        }
    }
}

// 调试命令：测试用户登录和任务查询
#[tauri::command]
async fn debug_user_and_tasks(state: tauri::State<'_, AppState>, request: LoginRequest, app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    println!("\n========== [DEBUG] 开始用户和任务调试 ==========");

    ensure_database_initialized(&state, &app).await.map_err(|e| {
        let msg = format!("数据库初始化失败: {}", e);
        println!("[DEBUG] ❌ {}", msg);
        msg
    })?;

    let db = state.db.lock().await;
    let client = db.get_client().await.map_err(|e| {
        let msg = format!("数据库连接错误: {}", e);
        println!("[DEBUG] ❌ {}", msg);
        msg
    })?;

    println!("[DEBUG] ✓ 数据库连接正常");

    // 1. 登录用户
    println!("[DEBUG] 1. 尝试登录用户: {}", request.username);
    let row = match client.query_opt(
        "SELECT id, username, password_hash, email, created_at, updated_at FROM pc_users WHERE LOWER(username) = LOWER($1)",
        &[&request.username],
    ).await {
        Ok(row) => {
            println!("[DEBUG] ✓ 查询用户成功");
            row
        },
        Err(e) => {
            let msg = format!("数据库查询错误: {}", e);
            println!("[DEBUG] ❌ {}", msg);
            return Err(msg);
        }
    };

    let user = match row {
        Some(row) => {
            println!("[DEBUG] 找到用户");
            let user_id: uuid::Uuid = row.get(0);
            let username: String = row.get(1);
            println!("[DEBUG] 用户ID: {}", user_id);
            println!("[DEBUG] 用户名: {}", username);

            // 2. 查询用户的任务
            println!("[DEBUG] 2. 查询用户的任务...");
            let task_rows = match client.query(
                "SELECT id, user_id, title, description, status, priority, deadline, created_at, updated_at FROM pc_tasks WHERE user_id = $1 ORDER BY created_at DESC",
                &[&user_id],
            ).await {
                Ok(rows) => {
                    println!("[DEBUG] ✓ 查询任务成功，共 {} 条", rows.len());
                    rows
                },
                Err(e) => {
                    let msg = format!("查询任务失败: {}", e);
                    println!("[DEBUG] ❌ {}", msg);
                    return Err(msg);
                }
            };

            println!("[DEBUG] 3. 任务列表:");
            for (i, task_row) in task_rows.iter().enumerate() {
                let task_id: i64 = task_row.get(0);
                let task_user_id: uuid::Uuid = task_row.get(1);
                let task_title: String = task_row.get(2);
                println!("[DEBUG]   任务 {}: [{}] {} (用户ID: {})", i + 1, task_id, task_title, task_user_id);
            }

            // 3. 创建测试任务
            println!("[DEBUG] 4. 创建测试任务...");
            let now = chrono::Utc::now();
            let test_task_title = format!("调试任务 - {}", chrono::Utc::now().timestamp());
            let status_str = "pending".to_string();
            let priority_str = "high".to_string();
            let deadline = chrono::Utc::now();

            match client.query_one(
                "INSERT INTO pc_tasks (user_id, title, description, status, priority, deadline, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
                 RETURNING id, user_id, title, description, status, priority, deadline, created_at, updated_at",
                &[
                    &user_id,
                    &test_task_title,
                    &"调试创建的任务".to_string(),
                    &status_str,
                    &priority_str,
                    &deadline,
                    &now,
                ],
            ).await {
                Ok(task_row) => {
                    let new_task_id: i64 = task_row.get(0);
                    println!("[DEBUG] ✓ 任务创建成功，ID: {}", new_task_id);

                    // 再次查询任务
                    println!("[DEBUG] 5. 重新查询任务列表...");
                    let updated_task_rows = match client.query(
                        "SELECT id, user_id, title, description, status, priority, deadline, created_at, updated_at FROM pc_tasks WHERE user_id = $1 ORDER BY created_at DESC",
                        &[&user_id],
                    ).await {
                        Ok(rows) => rows,
                        Err(e) => {
                            let msg = format!("重新查询任务失败: {}", e);
                            println!("[DEBUG] ❌ {}", msg);
                            return Err(msg);
                        }
                    };

                    println!("[DEBUG] ✓ 更新后任务列表，共 {} 条", updated_task_rows.len());
                    for (i, task_row) in updated_task_rows.iter().enumerate() {
                        let task_id: i64 = task_row.get(0);
                        let task_title: String = task_row.get(2);
                        let task_status: String = task_row.get(4);
                        println!("[DEBUG]   任务 {}: [{}] {} ({})", i + 1, task_id, task_title, task_status);
                    }

                    Ok(serde_json::json!({
                        "success": true,
                        "message": "调试完成",
                        "user": {
                            "id": user_id.to_string(),
                            "username": username
                        },
                        "before_task_count": task_rows.len(),
                        "after_task_count": updated_task_rows.len(),
                        "new_task": {
                            "id": new_task_id,
                            "title": test_task_title
                        }
                    }))
                }
                Err(e) => {
                    let msg = format!("创建任务失败: {}", e);
                    println!("[DEBUG] ❌ {}", msg);
                    Err(msg)
                }
            }
        }
        None => {
            let msg = "用户不存在".to_string();
            println!("[DEBUG] ❌ {}", msg);
            Ok(serde_json::json!({
                "success": false,
                "message": msg
            }))
        }
    }?;

    println!("\n========== [DEBUG] 调试完成 ==========");

    Ok(user)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_state = AppState {
        db: Arc::new(Mutex::new(Database::new())),
        connection_string: Arc::new(Mutex::new(None)),
        config: Arc::new(Mutex::new(None)),
    };

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_shell::init())
        .manage(app_state.clone())
        .invoke_handler(tauri::generate_handler![
            init_database,
            login,
            register,
            request_reset_password,
            confirm_reset_password,
            change_password,
            clear_user_data,
            delete_account,
            create_task,
            get_tasks,
            edit_task_item,
            delete_task_item,
            debug_task_create,
            debug_user_and_tasks
        ])
        .setup(move |app| {
            // 预加载配置文件 - 使用tokio spawn运行异步任务
            let app_handle = app.handle().clone();
            let state = app_state.clone();
            tauri::async_runtime::spawn(async move {
                if let Some(config) = preload_config(&app_handle) {
                    println!("✓ 配置文件预加载成功");
                    let mut config_guard = state.config.lock().await;
                    *config_guard = Some(config);
                } else {
                    println!("⚠️ 配置文件预加载失败，但应用将继续运行");
                }
            });

            // 创建托盘菜单
            let show_item = MenuItem::with_id(app, "show", "显示窗口", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "退出应用", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &quit_item])?;

            // 创建系统托盘
            let _tray = TrayIconBuilder::with_id("main-tray")
                .tooltip("任务管理助手")
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button, button_state, .. } = event {
                        if button == tauri::tray::MouseButton::Left
                            && button_state == tauri::tray::MouseButtonState::Up {
                            let app = tray.app_handle();
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            // 当用户点击关闭按钮时，隐藏窗口而不是退出应用
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                window.hide().unwrap();
                api.prevent_close();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
