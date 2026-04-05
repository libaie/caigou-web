/**
 * 手机号脱敏：保留前3后4，中间用 *
 * 例：17666206602 → 176****6602
 */
export function maskPhone(phone: string | undefined | null): string {
  if (!phone || phone.length < 7) return phone || '';
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}
