export default {
  common: {
    confirm: '确定',
    cancel: '取消',
    save: '保存',
    delete: '删除',
    edit: '编辑',
    back: '返回',
    submit: '提交',
    reset: '重置',
    search: '搜索',
    add: '添加',
    close: '关闭',
    viewAll: '查看全部',
    useNow: '立即使用',
    comingSoon: '即将上线',
    logout: '退出登录'
  },
  home: {
    title: '任务规划系统',
    welcome: '欢迎回来',
    welcomeSubtitle: '开始管理您的任务，让工作更高效',
    coreFunctions: '核心功能',
    exploreFunctions: '探索系统提供的各项功能',
    dailyLog: '每日日志',
    recordEveryDay: '记录您的每一天',
    today: '今天',
    saved: '已保存',
    unsaved: '未保存',
    quickSave: '快速保存',
    writeLog: '记录今天发生的事情...',
    recentLogs: '最近日志',
    noLogs: '暂无日志',
    features: {
      taskManagement: {
        title: '任务管理',
        description: '创建、编辑和跟踪您的任务'
      },
      calendar: {
        title: '日历视图',
        description: '可视化查看所有任务安排'
      },
      reminder: {
        title: '任务提醒',
        description: '查看逾期和即将到期的任务'
      },
      dailyLog: {
        title: '日志记录',
        description: '记录每日工作和生活点滴'
      },
      settings: {
        title: '系统设置',
        description: '个性化配置您的系统'
      },
      dataAnalysis: {
        title: '数据分析',
        description: '分析您的任务完成情况'
      }
    }
  },
  tasks: {
    title: '任务管理',
    searchPlaceholder: '搜索任务...',
    newTask: '新建任务',
    pending: '待办',
    inProgress: '进行中',
    completed: '已完成',
    overdue: '已逾期',
    priority: {
      high: '高',
      medium: '中',
      low: '低'
    },
    status: {
      pending: '待办',
      inProgress: '进行中',
      completed: '已完成'
    },
    addTask: '添加任务',
    editTask: '编辑任务',
    taskTitle: '任务标题',
    taskTitlePlaceholder: '请输入任务标题',
    description: '任务描述',
    descriptionPlaceholder: '请输入任务描述（可选）',
    deadline: '截止时间',
    selectDeadline: '选择截止时间',
    noTasks: '暂无任务',
    createFirst: '创建第一个任务',
    deleteConfirm: '确定要删除这个任务吗？',
    deleteSuccess: '任务删除成功',
    addSuccess: '任务添加成功',
    updateSuccess: '任务更新成功',
    completeSuccess: '任务完成',
    moveSuccess: '任务状态已更新'
  },
  calendar: {
    title: '日历视图',
    today: '今天',
    thisMonth: '本月',
    allTasks: '全部任务',
    taskCount: '个任务',
    noTasksToday: '今天没有任务',
    viewDetails: '查看详情'
  },
  reminder: {
    title: '任务提醒',
    overdueTasks: '逾期任务',
    upcomingTasks: '即将到期',
    noOverdue: '暂无逾期任务',
    noUpcoming: '暂无即将到期的任务',
    daysOverdue: '天逾期',
    daysLeft: '天后到期',
    hoursLeft: '小时后到期',
    viewTask: '查看任务',
    markComplete: '标记完成'
  },
  settings: {
    title: '设置',
    profile: {
      title: '个人信息',
      username: '用户名',
      email: '邮箱',
      registrationDate: '注册时间',
      changeAvatar: '更换头像',
      noEmail: '未设置邮箱'
    },
    dailyReport: {
      title: '日报总结',
      totalLogs: '总日志数',
      continuousDays: '连续天数',
      thisMonth: '本月记录',
      reminder: '日报提醒',
      reminderTime: '提醒时间',
      autoSummary: '自动总结',
      selectTime: '选择时间'
    },
    system: {
      title: '系统设置',
      theme: '主题模式',
      themeLight: '浅色',
      themeDark: '深色',
      themeAuto: '跟随系统',
      language: '语言',
      selectLanguage: '选择语言',
      languageZhCN: '简体中文',
      languageEnUS: 'English',
      notification: '消息通知'
    },
    about: {
      title: '关于我们',
      appName: '任务规划系统',
      version: '版本',
      description: '一个简洁高效的任务规划与日志管理系统，帮助您更好地管理时间，提高工作效率。',
      officialWebsite: '官方网站',
      feedback: '用户反馈',
      documentation: '使用文档',
      copyright: '© 2026 任务规划系统. All rights reserved.'
    },
    danger: {
      title: '危险操作',
      changePassword: {
        title: '修改密码',
        description: '定期修改密码以保护账户安全',
        button: '修改密码',
        dialogTitle: '修改密码',
        oldPassword: '旧密码',
        newPassword: '新密码',
        confirmPassword: '确认密码',
        oldPasswordPlaceholder: '请输入旧密码',
        newPasswordPlaceholder: '请输入新密码（至少6位）',
        confirmPasswordPlaceholder: '请再次输入新密码',
        success: '密码修改成功，请重新登录',
        failed: '密码修改失败'
      },
      clearData: {
        title: '清空数据',
        description: '清空所有任务和日志数据（不可恢复）',
        button: '清空数据',
        dialogTitle: '清空数据',
        warning: '此操作将永久删除所有任务和日志数据，且无法恢复！',
        confirmText: '请输入',
        confirmKeyword: '确认清空',
        confirmPlaceholder: '请输入：确认清空',
        success: '数据清空成功',
        failed: '数据清空失败'
      },
      deleteAccount: {
        title: '注销账户',
        description: '永久删除账户及所有数据（不可恢复）',
        button: '注销账户',
        dialogTitle: '注销账号',
        warning: '此操作将永久删除您的账号及所有数据，且无法恢复！',
        password: '密码',
        confirmText: '确认文本',
        passwordPlaceholder: '请输入密码以确认注销',
        confirmKeyword: '永久注销',
        confirmPlaceholder: '请输入：永久注销',
        confirmHint: '请输入"永久注销"以确认',
        success: '账号已注销',
        failed: '注销失败'
      }
    },
    messages: {
      languageChanged: '语言已切换为中文',
      dailyReminderEnabled: '日报提醒已开启',
      dailyReminderDisabled: '日报提醒已关闭',
      dailyReminderTimeSet: '日报提醒时间已设置为',
      autoSummaryEnabled: '自动总结已开启',
      autoSummaryDisabled: '自动总结已关闭',
      avatarUpdateSuccess: '头像更新成功',
      avatarTooLarge: '图片大小不能超过2MB'
    }
  }
}
