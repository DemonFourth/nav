import { useToast } from '@/composables/useToast'

const DEDUPE_MS = 2000
let lastMessage = ''
let lastAt = 0

function showOnce(type, message) {
  const now = Date.now()
  if (message === lastMessage && now - lastAt < DEDUPE_MS) return
  lastMessage = message
  lastAt = now
  const toast = useToast()
  toast[type](message)
}

export function notifySettingsSaveFailure(error) {
  if (error?.message === 'Token expired') {
    showOnce('warning', '登录已过期，设置未保存到云端')
    return
  }
  showOnce('error', '设置保存失败，请重试')
}

export function notifySettingsLocalOnly() {
  showOnce('info', '未登录，设置只保存在本机')
}