use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

// 日志数据模型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Log {
    pub id: i64,
    pub user_id: uuid::Uuid,
    pub action: String,
    pub description: String,
    pub created_at: DateTime<Utc>,
}

// 创建日志请求
#[derive(Debug, Clone, Deserialize)]
pub struct CreateLogRequest {
    pub user_id: uuid::Uuid,
    pub action: String,
    pub description: String,
}

// 删除日志请求
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteLogRequest {
    pub id: i64,
    pub user_id: uuid::Uuid,
}

// 清空用户日志请求
#[derive(Debug, Clone, Deserialize)]
pub struct ClearLogsRequest {
    pub user_id: uuid::Uuid,
}

// 日志响应
#[derive(Debug, Clone, Serialize)]
pub struct LogResponse {
    pub success: bool,
    pub message: String,
    pub log: Option<Log>,
    pub logs: Option<Vec<Log>>,
}
