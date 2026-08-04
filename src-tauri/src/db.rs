use tokio_postgres::{Client, Error, NoTls};
use std::sync::Arc;
use tokio::sync::Mutex;

// 数据库连接管理器
pub struct Database {
    connection_string: Arc<Mutex<Option<String>>>,
    cached_client: Arc<Mutex<Option<Arc<Client>>>>,
}

impl Database {
    pub fn new() -> Self {
        Database {
            connection_string: Arc::new(Mutex::new(None)),
            cached_client: Arc::new(Mutex::new(None)),
        }
    }

    // 设置连接字符串
    pub async fn set_connection_string(&self, connection_string: String) {
        let mut conn_str_lock = self.connection_string.lock().await;
        *conn_str_lock = Some(connection_string);
    }

    // 获取数据库客户端（缓存连接）
    pub async fn get_client(&self) -> Result<Arc<Client>, Error> {
        // 先检查缓存
        {
            let cached = self.cached_client.lock().await;
            if let Some(ref client_arc) = *cached {
                return Ok(Arc::clone(client_arc));
            }
        }

        // 缓存无效，重新连接
        let conn_str_lock = self.connection_string.lock().await;
        let connection_string = match conn_str_lock.as_ref() {
            Some(s) => s,
            None => {
                eprintln!("连接字符串未设置");
                panic!("数据库连接字符串未设置");
            }
        };

        let (client, connection) = tokio_postgres::connect(connection_string, NoTls)
            .await
            .map_err(|e| {
                let error_msg = format!("数据库连接失败: {}", e);
                eprintln!("get_client: {}", error_msg);
                e
            })?;

        // 在后台运行连接
        tokio::spawn(async move {
            if let Err(e) = connection.await {
                eprintln!("数据库连接丢失: {}", e);
            }
        });

        let client_arc = Arc::new(client);

        // 更新缓存
        {
            let mut cached = self.cached_client.lock().await;
            *cached = Some(Arc::clone(&client_arc));
        }

        Ok(client_arc)
    }

    // 清除缓存连接
    pub async fn clear_cache(&self) {
        let mut cached = self.cached_client.lock().await;
        *cached = None;
    }

    // 初始化数据库表
    pub async fn init_tables(&self) -> Result<(), Error> {
        let client = self.get_client().await?;

        // 创建 pc_users 表
        client.execute(
            "CREATE TABLE IF NOT EXISTS pc_users (
                id UUID PRIMARY KEY,
                username VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                email VARCHAR(255),
                reset_token VARCHAR(255),
                reset_token_expires TIMESTAMPTZ,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )",
            &[],
        ).await?;

        // 创建 pc_tasks 表
        client.execute(
            "CREATE TABLE IF NOT EXISTS pc_tasks (
                id BIGSERIAL PRIMARY KEY,
                user_id UUID NOT NULL REFERENCES pc_users(id) ON DELETE CASCADE,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                status VARCHAR(50) NOT NULL DEFAULT 'pending',
                priority VARCHAR(50) NOT NULL DEFAULT 'medium',
                deadline TIMESTAMPTZ NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                completed_at TIMESTAMPTZ
            )",
            &[],
        ).await?;

        // 创建 pc_logs 表
        client.execute(
            "CREATE TABLE IF NOT EXISTS pc_logs (
                id BIGSERIAL PRIMARY KEY,
                user_id UUID NOT NULL REFERENCES pc_users(id) ON DELETE CASCADE,
                action VARCHAR(255) NOT NULL,
                description TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )",
            &[],
        ).await?;

        // 创建 pc_daily_reports 表（如果不存在）
        client.execute(
            "CREATE TABLE IF NOT EXISTS pc_daily_reports (
                id BIGSERIAL PRIMARY KEY,
                user_id UUID NOT NULL REFERENCES pc_users(id) ON DELETE CASCADE,
                title VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                report_date DATE NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )",
            &[],
        ).await?;

        // 创建性能索引
        client.execute(
            "CREATE INDEX IF NOT EXISTS idx_pc_tasks_user_id ON pc_tasks(user_id)",
            &[]
        ).await?;

        client.execute(
            "CREATE INDEX IF NOT EXISTS idx_pc_tasks_user_created ON pc_tasks(user_id, created_at DESC)",
            &[]
        ).await?;

        client.execute(
            "CREATE INDEX IF NOT EXISTS idx_pc_tasks_deadline ON pc_tasks(deadline)",
            &[]
        ).await?;

        client.execute(
            "CREATE INDEX IF NOT EXISTS idx_pc_daily_reports_user_id ON pc_daily_reports(user_id)",
            &[]
        ).await?;

        client.execute(
            "CREATE INDEX IF NOT EXISTS idx_pc_daily_reports_date ON pc_daily_reports(report_date)",
            &[]
        ).await?;

        Ok(())
    }
}
