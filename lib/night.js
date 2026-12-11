/** After 9 PM and before 6 AM the app goes dark. */
export function isNight(now) {
  return now.hour >= 21 || now.hour < 6;
}
