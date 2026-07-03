/** Best-effort mobile/tablet detection: prefers the modern Client Hints API
 * (Chromium) and falls back to a user-agent regex for browsers that don't
 * support it (Firefox, Safari). Used to only offer biometric login setup on
 * devices that actually have Face ID / Touch ID / fingerprint hardware. */
export function isMobileDevice(): boolean {
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData
  if (uaData?.mobile !== undefined) return uaData.mobile

  return /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent)
}
