import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import { initDatabase } from './api/auth'

const pinia = createPinia()
const app = createApp(App)

// 注册所有 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(pinia)
app.use(router)
app.use(ElementPlus)

// 初始化数据库
async function initializeApp() {
  if ((window as any).__TAURI__ !== undefined) {
    try {
      console.log('[FRONTEND] 🚀 开始调用 initDatabase()...');
      const result = await initDatabase();
      console.log('[FRONTEND] ✅ 数据库初始化成功:', result);

      // 显示成功消息（如果可能）
      if ((window as any).ElMessage) {
        (window as any).ElMessage.success('数据库连接成功！');
      }
    } catch (error) {
      console.error('[FRONTEND] ❌ 数据库初始化失败:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);

      // 详细的错误提示
      const detailedError = `数据库连接失败！
请检查以下项目：
1. 网络连接是否正常
2. 数据库服务器是否可访问
3. 安装包是否完整

错误详情: ${errorMessage}`;

      alert(detailedError); // 使用alert因为此时Element Plus可能还未加载

      // 也记录到控制台
      console.error('[FRONTEND] 详细错误信息:', {
        message: errorMessage,
        hint: '请检查数据库服务器地址115.190.166.185:5444是否可访问'
      });
    }
  } else {
    console.log('[FRONTEND] 非 Tauri 环境，跳过数据库初始化');
  }

  console.log('[FRONTEND] 准备挂载 Vue 应用...');
  app.mount('#app');
  console.log('[FRONTEND] ✅ Vue 应用已挂载');

  // 延迟初始化认证状态
  setTimeout(async () => {
    console.log('[FRONTEND] 准备恢复认证状态...');
    const { useAuthStore } = await import('./stores/auth')
    const authStore = useAuthStore()
    authStore.restoreAuth()
    console.log('[FRONTEND] ✅ 认证状态已恢复');
  }, 100)
}

console.log('[FRONTEND] 🚀 启动初始化流程...');
initializeApp();


