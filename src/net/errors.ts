/** Senkron hatasını kullanıcının çözebileceği bir cümleye çevirir. */
export function describeSyncError(e: unknown): string {
  const s = String(e);
  if (s.includes('PGRST202') || /supabase \w+: 404/.test(s)) return 'Supabase fonksiyonları yok: supabase/schema.sql çalıştırıldı mı?';
  if (s.includes('permission denied')) return 'Supabase yetkisi eksik: supabase/schema.sql dosyasını yeniden çalıştırın.';
  if (/supabase \w+: 40[13]/.test(s)) return 'Supabase anahtarı reddedildi: URL ve anahtarı kontrol edin.';
  return 'Sunucuya ulaşılamıyor, yeniden deneniyor…';
}
