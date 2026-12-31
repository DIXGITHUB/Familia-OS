import { Capacitor } from '@capacitor/core'

export const isAndroid = Capacitor.getPlatform() === 'android'
export const isNative = Capacitor.isNativePlatform()

const NOTIFY_KEY = 'familia-os-notify'

export function getNotifyEnabled(): boolean {
  try {
    return localStorage.getItem(NOTIFY_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setNotifyEnabled(on: boolean): void {
  try {
    localStorage.setItem(NOTIFY_KEY, on ? 'on' : 'off')
  } catch { /* ignore */ }
}

export async function hapticTap(): Promise<void> {
  try {
    if (isNative) {
      const { Haptics, ImpactStyle } = await import('@capacitor/haptics')
      await Haptics.impact({ style: ImpactStyle.Light })
    } else if ('vibrate' in navigator) {
      navigator.vibrate(12)
    }
  } catch { /* ignore */ }
}

export async function askNotificationPermission(): Promise<boolean> {
  try {
    if (isNative) {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      const cur = await LocalNotifications.checkPermissions()
      if (cur.display === 'granted') return true
      const req = await LocalNotifications.requestPermissions()
      return req.display === 'granted'
    }
    if (!('Notification' in window)) return false
    if (Notification.permission === 'granted') return true
    const res = await Notification.requestPermission()
    return res === 'granted'
  } catch {
    return false
  }
}

export async function showInstantNotification(title: string, body: string, section = 'inicio'): Promise<void> {
  if (!getNotifyEnabled()) return
  try {
    if (isNative) {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      await LocalNotifications.schedule({
        notifications: [{
          id: Math.floor(Date.now() % 2000000000),
          title,
          body,
          extra: { section },
        }],
      })
      return
    }
    if ('serviceWorker' in navigator && Notification.permission === 'granted') {
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification(title, {
        body,
        icon: './icon-192.png',
        badge: './icon-192.png',
        data: { section },
      })
      return
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      const n = new Notification(title, { body, icon: './icon-192.png' })
      n.onclick = () => {
        window.focus()
        window.location.hash = `#/${section}`
      }
    }
  } catch { /* sin permiso */ }
}
