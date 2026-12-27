/**
 * Detects embedded in-app WebViews (Telegram iOS/Android, VK, Instagram, etc.)
 * without falsely flagging Safari, Chrome, Firefox, or Edge.
 */
export function isInAppBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const win = window as unknown as {
    TelegramWebviewProxy?: unknown;
    TelegramWebview?: unknown;
  };
  if (win.TelegramWebviewProxy || win.TelegramWebview) return true;
  const ua = navigator.userAgent;
  if (/Telegram|FBAN|FBAV|Instagram|Line\/|VKClient|VkApp/i.test(ua)) return true;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isKnownIosBrowser = /Safari\/|CriOS\/|FxiOS\/|EdgiOS\/|YaBrowser|OPiOS\//i.test(ua);
  if (isIos && /AppleWebKit/i.test(ua) && !isKnownIosBrowser) return true;
  return false;
}

/**
 * True on iOS devices or embedded in-app WebViews where `<a download>` either
 * triggers a redundant sheet alongside the preview modal or fails silently.
 */
export function prefersImagePreviewModal(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isInAppBrowser()) return true;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}
