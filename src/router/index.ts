import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: () => import('../views/Home.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/Login.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('../views/Register.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/settings',
      name: 'Settings',
      component: () => import('../views/Settings.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/calendar',
      name: 'Calendar',
      component: () => import('../views/Calendar.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/reminder',
      name: 'Reminder',
      component: () => import('../views/Reminder.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/tasks',
      name: 'TaskManagement',
      component: () => import('../views/TaskManagement.vue'),
      meta: { requiresAuth: true }
    },
    // 默认重定向
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

// 路由守卫
router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore()

  // 如果进入首页且用户已登录，确保日志数据已加载
  if (to.name === 'Home' && authStore.isAuthenticated) {
    import('../stores/log').then(({ useLogStore }) => {
      const logStore = useLogStore()
      logStore.loadLogs(true)
      console.log('✅ [ROUTER] 进入首页，加载日志数据')
    })
  }

  const requiresAuth = to.meta.requiresAuth !== false

  if (requiresAuth && !authStore.isAuthenticated) {
    // 需要登录但未登录，跳转到登录页
    next({ name: 'Login' })
  } else if (!requiresAuth && authStore.isAuthenticated && (to.name === 'Login' || to.name === 'Register')) {
    // 已登录用户访问登录/注册页，跳转到首页
    next({ name: 'Home' })
  } else {
    next()
  }
})

export default router
