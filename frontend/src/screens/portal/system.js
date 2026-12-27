/** The visitor's system, to mark its download first: windows, android or other (the browser). */
export function systemOf(agent = '') {
  if (/Android/i.test(agent)) return 'android'
  if (/Windows NT/i.test(agent)) return 'windows'
  return 'other'
}
