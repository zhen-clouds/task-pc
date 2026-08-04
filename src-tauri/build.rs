use std::fs;
use std::path::Path;

fn main() {
    // 复制配置文件到项目根目录（Tauri标准做法）
    // 源文件：src-tauri/config/config.toml
    // 目标：src-tauri/config.toml
    // 打包后：YourApp.app/Contents/Resources/config.toml
    let config_src = Path::new("config/config.toml");
    let config_dest = Path::new("config.toml");

    if config_src.exists() {
        // 如果目标文件不存在，则复制
        if !config_dest.exists() {
            fs::copy(config_src, config_dest)
                .expect("Failed to copy config.toml");
        }
        println!("配置文件已准备: {:?}", config_dest);
    } else {
        println!("警告: 配置文件不存在: {:?}", config_src);
    }

    tauri_build::build()
}
