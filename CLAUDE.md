# Party Hub Kuralları
- Statik GitHub Pages mimarisi + Firebase/Supabase senkronizasyonu.
- TV: 2/3 ana sahne + 1/3 durum sütunu (Bilgisayar/Tablet seçici). Telefon: üst düello menüsü, ara zorluk bandı, orta alan, popup, alt Jukebox çekmecesi. Temalar: neon, christmas, halloween, obsidian.
- GM: yalnızca GM telefonunda sağ/sol sürüklenebilir kenar menüsü; gizli rolleri/seçimleri ifşa etmez.
- Oturum: localStorage sessionToken ile rejoin; yalnızca left/kicked durumunda sıfırlanır.
- Skor: eksi puan yok (min 0), taban * zorluk çarpanı, Ice Breaker puansız. Oyun sonu skor telefonda (grup oyunlarında TV özeti). Ayrılma skoru sadece partiden ayrılmada.
- Oyunlar: Ice Breaker (telefondan başlatma), Never Have I Ever, Doğruluk mu Cesaret mi (görsel seçim), En Çok Kim...? (ifşa sahnesi), Vampir Köylü (karartmasız gece, sabit süre, sahte seçimler, Kâhin/Yargıç/Muhtar/Köylü), Düello (1v1), Mahalle Kimin? (tahta oyunu: karakterler taş, TV'de tam ekran, altta yalnızca Jukebox; ceza kareleri D/C havuzundan). Güven Testi yok.
- AI & Stok: API anahtarı oturumluk localStorage'da. Öncelik: Stok (5'er soru) -> AI -> JSON RNG.
- Final: Özet -> Düello -> Gemini işaretli + tam olaylı Timeline -> Podyum.
- Her dosyayı bitirdiğinde git add/commit/push yap; API anahtarı veya secret commit'leme.
