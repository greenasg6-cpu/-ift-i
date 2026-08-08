# Google Play'e Yükleme Öncesi Yapılacaklar

## Acil (uygulamanın tam çalışması için)
- [ ] Firestore Rules'u güncel haliyle yayınla (admin yetkisi için gerekli — chat'te verilen `isAdmin()` içeren kurallar). Şu an sadece ilk basit kurallar yayında, admin başkasının ilanını silemiyor/kullanıcı engelleyemiyor.
- [ ] `testverify123` test hesabını ve `admin` rolünü gerçek bir hesaba taşı ya da sil (Firebase Console → Authentication → Users).

## Play Store için gerekli
- [ ] Uygulama ikonu ve splash screen — şu an Expo varsayılan ikonu kullanılıyor, marka logosu ile değiştirilmeli (`assets/icon.png`, `assets/android-icon-*.png`).
- [ ] Gizlilik politikası sayfası (URL) — Play Console zorunlu kılıyor. Uygulama konum, kamera/galeri ve kullanıcı verisi topladığı için gerekli.
- [ ] Uygulama açıklaması, ekran görüntüleri (en az 2, farklı ekran boyutları için).
- [ ] `app.json` içinde `android.versionCode` ve `version` alanlarını her yayında artır.
- [ ] Google Play Console hesabı (25$ tek seferlik kayıt ücreti).
- [ ] İmzalı (signed) production build: `eas build --platform android` (EAS hesabı gerekir) veya yerel keystore ile `assemblyRelease` + `zipalign`/`apksigner`. Şu an gönderilen APK-ler debug-keystore ile imzalı, Play Store production keystore ister.

## Öneriler
- [ ] Firebase Storage kurup ilan fotoğraflarını Firestore içine base64 olarak değil, Storage'a yükle (şu an küçük sıkıştırılmış fotoğraflar doğrudan Firestore dokümanında tutuluyor — MVP için çalışır ama ölçeklenebilir değil).
- [ ] Firestore composite index gerekebilir eğer ileride filtreleme/sıralama birleştirilirse (şu an gerek yok).
- [ ] KVKK/gizlilik metni — Türkiye'de kullanıcı verisi toplayan uygulamalar için önerilir.
