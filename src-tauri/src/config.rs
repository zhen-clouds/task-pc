use serde::Deserialize;
use std::fs;
use std::path::Path;

#[derive(Debug, Deserialize, Clone)]
pub struct DatabaseConfig {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub password: String,
    pub dbname: String,
    pub sslmode: String,
}

#[derive(Debug, Deserialize, Clone)]
pub struct Config {
    pub database: DatabaseConfig,
}

impl Config {
    pub fn load<P: AsRef<Path>>(path: P) -> Result<Self, String> {
        println!("尝试加载配置文件: {:?}", path.as_ref());
        let content = fs::read_to_string(path)
            .map_err(|e| format!("无法读取配置文件: {}", e))?;

        toml::from_str(&content)
            .map_err(|e| format!("配置文件解析错误: {}", e))
    }
    
    pub fn get_connection_string(&self) -> String {
        format!(
            "host={} port={} user={} password={} dbname={} sslmode={}",
            self.database.host,
            self.database.port,
            self.database.user,
            self.database.password,
            self.database.dbname,
            self.database.sslmode
        )
    }

    // 另一种格式的连接字符串
    pub fn get_connection_string_alt(&self) -> String {
        format!(
            "postgresql://{}:{}@{}:{}/{}?sslmode={}",
            self.database.user,
            self.database.password,
            self.database.host,
            self.database.port,
            self.database.dbname,
            self.database.sslmode
        )
    }
}
