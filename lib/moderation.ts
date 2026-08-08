const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

export const isModerationConfigured = Boolean(GEMINI_API_KEY);

export type ModerationResult = {
  approved: boolean;
  reason: string;
};

export async function moderateListingImage(base64Jpeg: string, productName: string): Promise<ModerationResult> {
  if (!GEMINI_API_KEY) {
    return { approved: true, reason: 'Moderasyon yapılandırılmadı, otomatik onaylandı.' };
  }

  const prompt =
    `Bu fotoğraf bir çiftçi pazar yeri uygulamasına "${productName}" adlı bir tarım ürünü ilanı için yüklendi. ` +
    `Fotoğrafın gerçekten bir tarım/gıda ürünü, hayvan, bitki, sebze, meyve veya çiftlik malzemesi gösterip göstermediğini değerlendir. ` +
    `Uygunsuz, alakasız, spam, ekran görüntüsü, insan yüzü odaklı, şiddet içeren veya tarımla ilgisi olmayan bir görselse reddet. ` +
    `Sadece şu JSON formatında yanıt ver, başka hiçbir şey yazma: {"approved": true veya false, "reason": "kısa Türkçe açıklama"}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: base64Jpeg } },
            ],
          },
        ],
      }),
    }
  );

  if (!res.ok) {
    return { approved: true, reason: 'Moderasyon servisine ulaşılamadı, otomatik onaylandı.' };
  }

  const json = await res.json();
  const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    return { approved: true, reason: 'Moderasyon yanıtı alınamadı, otomatik onaylandı.' };
  }

  try {
    const cleaned = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return { approved: Boolean(parsed.approved), reason: String(parsed.reason ?? '') };
  } catch {
    return { approved: true, reason: 'Moderasyon yanıtı okunamadı, otomatik onaylandı.' };
  }
}

const LOCAL_BANNED_SUBSTRINGS = [
  'amk', 'aq', 'orospu', 'piç', 'yavsak', 'siktir', 'ibne', 'got', 'sik', 'amcik',
  'oc', 'gavat', 'pezevenk', 'kahpe', 'serefsiz', 'salak', 'gerizekalı', 'mal',
];

const RESERVED_EXACT_NAMES = ['admin', 'yonetici', 'moderator', 'ciftcitakip', 'destek', 'support'];

export async function moderateUsername(username: string): Promise<ModerationResult> {
  const lower = username.toLowerCase();
  if (RESERVED_EXACT_NAMES.includes(lower)) {
    return { approved: false, reason: 'Bu kullanıcı adı sistem tarafından rezerve edilmiş.' };
  }
  const hitLocal = LOCAL_BANNED_SUBSTRINGS.find((w) => lower.includes(w));
  if (hitLocal) {
    return { approved: false, reason: 'Kullanıcı adı uygunsuz bir kelime içeriyor.' };
  }

  if (!GEMINI_API_KEY) {
    return { approved: true, reason: 'Moderasyon yapılandırılmadı, otomatik onaylandı.' };
  }

  const prompt =
    `Bir çiftçi pazar yeri uygulamasına kullanıcı "${username}" adıyla kayıt olmak istiyor. ` +
    `Bu kullanıcı adının küfür, hakaret, cinsel içerik, ırkçılık veya başka bir uygunsuzluk içerip içermediğini değerlendir. ` +
    `Normal bir isim, takma ad veya tarımla ilgili bir kelimeyse onayla. ` +
    `Sadece şu JSON formatında yanıt ver, başka hiçbir şey yazma: {"approved": true veya false, "reason": "kısa Türkçe açıklama"}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (!res.ok) return { approved: true, reason: 'Moderasyon servisine ulaşılamadı, otomatik onaylandı.' };
    const json = await res.json();
    const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return { approved: true, reason: 'Moderasyon yanıtı alınamadı, otomatik onaylandı.' };
    const cleaned = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return { approved: Boolean(parsed.approved), reason: String(parsed.reason ?? '') };
  } catch {
    return { approved: true, reason: 'Moderasyon servisine ulaşılamadı, otomatik onaylandı.' };
  }
}

export function passwordStrengthError(password: string): string | null {
  if (password.length < 8) return 'Şifre en az 8 karakter olmalı.';
  if (!/[a-z]/.test(password)) return 'Şifre en az bir küçük harf içermeli.';
  if (!/[A-Z]/.test(password)) return 'Şifre en az bir büyük harf içermeli.';
  if (!/[0-9]/.test(password)) return 'Şifre en az bir rakam içermeli.';
  return null;
}

export function phoneError(phone: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length !== 10 && digits.length !== 11) {
    return 'Telefon numarası 10 haneli olmalı (Örn. 5xx xxx xx xx).';
  }
  return null;
}
