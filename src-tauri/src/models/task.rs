use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

// 任务状态
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum TaskStatus {
    Pending,
    InProgress,
    Completed,
}

// 任务优先级
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum TaskPriority {
    Low,
    Medium,
    High,
}

// 任务数据模型
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: i64,
    pub user_id: uuid::Uuid,
    pub title: String,
    pub description: String,
    pub status: TaskStatus,
    pub priority: TaskPriority,
    pub deadline: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
}

// 创建任务请求 - 使用字符串类型
#[derive(Debug, Clone, Deserialize)]
pub struct CreateTaskRequest {
    pub user_id: String,
    pub title: String,
    pub description: String,
    pub status: String,
    pub priority: String,
    pub deadline: DateTime<Utc>,
}

// 更新任务请求 - 使用字符串类型
#[derive(Debug, Clone, Deserialize)]
pub struct UpdateTaskRequest {
    pub id: i64,
    pub user_id: String,
    pub title: Option<String>,
    pub description: Option<String>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub deadline: Option<DateTime<Utc>>,
}

// 删除任务请求 - 使用字符串类型以便前端传输
#[derive(Debug, Clone, Deserialize)]
pub struct DeleteTaskRequest {
    pub id: i64,
    pub user_id: String,
}

// 获取任务请求 - 使用字符串类型以便前端传输
#[derive(Debug, Clone, Deserialize)]
pub struct GetTasksRequest {
    pub user_id: String,
}

// 任务响应
#[derive(Debug, Clone, Serialize)]
pub struct TaskResponse {
    pub success: bool,
    pub message: String,
    pub task: Option<Task>,
    pub tasks: Option<Vec<Task>>,
}
