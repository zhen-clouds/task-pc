export default {
  common: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    back: 'Back',
    submit: 'Submit',
    reset: 'Reset',
    search: 'Search',
    add: 'Add',
    close: 'Close',
    viewAll: 'View All',
    useNow: 'Use Now',
    comingSoon: 'Coming Soon',
    logout: 'Logout'
  },
  home: {
    title: 'Task Planning System',
    welcome: 'Welcome back',
    welcomeSubtitle: 'Start managing your tasks and work more efficiently',
    coreFunctions: 'Core Functions',
    exploreFunctions: 'Explore the features provided by the system',
    dailyLog: 'Daily Log',
    recordEveryDay: 'Record your every day',
    today: 'Today',
    saved: 'Saved',
    unsaved: 'Unsaved',
    quickSave: 'Quick Save',
    writeLog: 'Write what happened today...',
    recentLogs: 'Recent Logs',
    noLogs: 'No logs yet',
    features: {
      taskManagement: {
        title: 'Task Management',
        description: 'Create, edit and track your tasks'
      },
      calendar: {
        title: 'Calendar View',
        description: 'Visualize all your task schedules'
      },
      reminder: {
        title: 'Task Reminder',
        description: 'View overdue and upcoming tasks'
      },
      dailyLog: {
        title: 'Daily Log',
        description: 'Record daily work and life moments'
      },
      settings: {
        title: 'Settings',
        description: 'Personalize your system configuration'
      },
      dataAnalysis: {
        title: 'Data Analysis',
        description: 'Analyze your task completion'
      }
    }
  },
  tasks: {
    title: 'Task Management',
    searchPlaceholder: 'Search tasks...',
    newTask: 'New Task',
    pending: 'Pending',
    inProgress: 'In Progress',
    completed: 'Completed',
    overdue: 'Overdue',
    priority: {
      high: 'High',
      medium: 'Medium',
      low: 'Low'
    },
    status: {
      pending: 'Pending',
      inProgress: 'In Progress',
      completed: 'Completed'
    },
    addTask: 'Add Task',
    editTask: 'Edit Task',
    taskTitle: 'Task Title',
    taskTitlePlaceholder: 'Please enter task title',
    description: 'Description',
    descriptionPlaceholder: 'Please enter task description (optional)',
    deadline: 'Deadline',
    selectDeadline: 'Select deadline',
    noTasks: 'No tasks',
    createFirst: 'Create your first task',
    deleteConfirm: 'Are you sure you want to delete this task?',
    deleteSuccess: 'Task deleted successfully',
    addSuccess: 'Task added successfully',
    updateSuccess: 'Task updated successfully',
    completeSuccess: 'Task completed',
    moveSuccess: 'Task status updated'
  },
  calendar: {
    title: 'Calendar View',
    today: 'Today',
    thisMonth: 'This Month',
    allTasks: 'All Tasks',
    taskCount: 'tasks',
    noTasksToday: 'No tasks today',
    viewDetails: 'View Details'
  },
  reminder: {
    title: 'Task Reminder',
    overdueTasks: 'Overdue Tasks',
    upcomingTasks: 'Upcoming Tasks',
    noOverdue: 'No overdue tasks',
    noUpcoming: 'No upcoming tasks',
    daysOverdue: 'days overdue',
    daysLeft: 'days left',
    hoursLeft: 'hours left',
    viewTask: 'View Task',
    markComplete: 'Mark Complete'
  },
  settings: {
    title: 'Settings',
    profile: {
      title: 'Profile',
      username: 'Username',
      email: 'Email',
      registrationDate: 'Registration Date',
      changeAvatar: 'Change Avatar',
      noEmail: 'No email set'
    },
    dailyReport: {
      title: 'Daily Report',
      totalLogs: 'Total Logs',
      continuousDays: 'Continuous Days',
      thisMonth: 'This Month',
      reminder: 'Daily Reminder',
      reminderTime: 'Reminder Time',
      autoSummary: 'Auto Summary',
      selectTime: 'Select Time'
    },
    system: {
      title: 'System Settings',
      theme: 'Theme Mode',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeAuto: 'Auto',
      language: 'Language',
      selectLanguage: 'Select Language',
      languageZhCN: '简体中文',
      languageEnUS: 'English',
      notification: 'Notification'
    },
    about: {
      title: 'About',
      appName: 'Task Planning System',
      version: 'Version',
      description: 'A simple and efficient task planning and log management system to help you better manage time and improve work efficiency.',
      officialWebsite: 'Official Website',
      feedback: 'Feedback',
      documentation: 'Documentation',
      copyright: '© 2026 Task Planning System. All rights reserved.'
    },
    danger: {
      title: 'Danger Zone',
      changePassword: {
        title: 'Change Password',
        description: 'Change password regularly to protect account security',
        button: 'Change Password',
        dialogTitle: 'Change Password',
        oldPassword: 'Old Password',
        newPassword: 'New Password',
        confirmPassword: 'Confirm Password',
        oldPasswordPlaceholder: 'Please enter old password',
        newPasswordPlaceholder: 'Please enter new password (at least 6 characters)',
        confirmPasswordPlaceholder: 'Please enter new password again',
        success: 'Password changed successfully, please login again',
        failed: 'Failed to change password'
      },
      clearData: {
        title: 'Clear Data',
        description: 'Clear all tasks and logs (irreversible)',
        button: 'Clear Data',
        dialogTitle: 'Clear Data',
        warning: 'This operation will permanently delete all tasks and logs, and cannot be recovered!',
        confirmText: 'Please enter',
        confirmKeyword: 'CONFIRM CLEAR',
        confirmPlaceholder: 'Please enter: CONFIRM CLEAR',
        success: 'Data cleared successfully',
        failed: 'Failed to clear data'
      },
      deleteAccount: {
        title: 'Delete Account',
        description: 'Permanently delete account and all data (irreversible)',
        button: 'Delete Account',
        dialogTitle: 'Delete Account',
        warning: 'This operation will permanently delete your account and all data, and cannot be recovered!',
        password: 'Password',
        confirmText: 'Confirmation Text',
        passwordPlaceholder: 'Please enter password to confirm deletion',
        confirmKeyword: 'DELETE FOREVER',
        confirmPlaceholder: 'Please enter: DELETE FOREVER',
        confirmHint: 'Please enter "DELETE FOREVER" to confirm',
        success: 'Account deleted',
        failed: 'Failed to delete account'
      }
    },
    messages: {
      languageChanged: 'Language changed to English',
      dailyReminderEnabled: 'Daily reminder enabled',
      dailyReminderDisabled: 'Daily reminder disabled',
      dailyReminderTimeSet: 'Daily reminder time set to',
      autoSummaryEnabled: 'Auto summary enabled',
      autoSummaryDisabled: 'Auto summary disabled',
      avatarUpdateSuccess: 'Avatar updated successfully',
      avatarTooLarge: 'Image size cannot exceed 2MB'
    }
  }
}
