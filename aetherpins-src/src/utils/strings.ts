/** Every player-visible string in AETHERPINS, in one place.
 *
 *  Rules for this file:
 *  - The English column is the source text. ar / hi / tr / vi are written by the writing team
 *    (Sofia, Elena) and are pasted here unchanged. Nobody edits a translation to "improve" it.
 *  - `E(en, ar, hi, tr, vi)` builds one entry. A value left as `TODO-XX` means that language has
 *    not been translated yet: `t()` falls back to English at runtime and `npm run i18n:check`
 *    fails, so an unfinished language can never be published by accident.
 *  - Keep the `{placeholders}` exactly as they are: the code fills them with numbers.
 *  - `howl` is the only entry that carries markup (it is a <li> list). Do not move markup into
 *    other entries.
 *  - `docs/i18n-keys.csv` is generated from this file (`npm run i18n:report`) and is what the
 *    writing team translates from. Do not hand-edit the CSV.
 */
export type Lang = 'en' | 'ar' | 'hi' | 'tr' | 'vi';
export type Dir = 'ltr' | 'rtl';
export interface LangInfo {
  code: Lang;
  /** Name in English, for `aria-label`-style metadata and reports. */
  name: string;
  /** Name in its own script - this is what the language menu shows. */
  native: string;
  dir: Dir;
}
/** Order here is the order of the language menu. English first, Arabic second. */
export const LANGS: readonly LangInfo[] = [
  { code: 'en', name: 'English', native: 'English', dir: 'ltr' },
  { code: 'ar', name: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', dir: 'ltr' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', dir: 'ltr' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', dir: 'ltr' },
];
export const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.code === v);
export const dirOf = (l: Lang): Dir => (LANGS.find((x) => x.code === l) ?? LANGS[0]).dir;
/** A language that still holds one of these has not been translated yet. */
export const TODO = /^TODO-[A-Z]{2}$/;
export type Entry = Record<Lang, string>;
const E = (en: string, ar: string, hi = 'TODO-HI', tr = 'TODO-TR', vi = 'TODO-VI'): Entry => ({ en, ar, hi, tr, vi });

export const STRINGS = {
  // Main menu
  play: E("▶ Play", "▶ ابدأ اللعب", "▶ खेलें", "▶ Oyna", "▶ Chơi"),
  cont: E("▶ Continue", "▶ متابعة", "▶ जारी रखें", "▶ Devam", "▶ Tiếp tục"),
  worlds: E("Worlds", "العوالم", "दुनियाएँ", "Dünyalar", "Thế giới"),
  shop: E("Shop", "المتجر", "दुकान", "Mağaza", "Cửa hàng"),
  how: E("How to play", "طريقة اللعب", "कैसे खेलें", "Nasıl oynanır", "Cách chơi"),
  settings: E("Settings", "الإعدادات", "सेटिंग्स", "Ayarlar", "Cài đặt"),
  tag: E("THINK. PULL. SOLVE.", "THINK. PULL. SOLVE.", "THINK. PULL. SOLVE.", "THINK. PULL. SOLVE.", "THINK. PULL. SOLVE."),

  // Shared buttons
  back: E("← Back", "رجوع →", "← वापस", "← Geri", "← Quay lại"),
  ok: E("Got it", "فهمت", "समझ गया", "Anladım", "Đã hiểu"),
  next: E("Next level ▶", "المستوى التالي ◀", "अगला स्तर ▶", "Sonraki bölüm ▶", "Màn tiếp ▶"),
  replay: E("↻ Replay", "↻ أعد المحاولة", "↻ दोबारा", "↻ Tekrar", "↻ Chơi lại"),
  resume: E("▶ Resume", "▶ استئناف", "▶ जारी रखें", "▶ Devam et", "▶ Tiếp tục"),
  restart: E("↻ Restart", "↻ إعادة", "↻ फिर से", "↻ Yeniden", "↻ Chơi lại"),
  menu: E("Main menu", "القائمة الرئيسية", "मुख्य मेन्यू", "Ana menü", "Menu chính"),

  // HUD
  level: E("Level {n}", "المستوى {n}", "स्तर {n}", "Bölüm {n}", "Màn {n}"),
  pulls: E("Pins out", "دبابيس مخلوعة", "निकली पिन", "Çıkan pim", "Chốt đã rút"),
  blue: E("Blue", "الزرقاء", "नीली", "Mavi", "Xanh dương"),
  gold: E("Gold", "الذهبية", "सोना", "Altın", "Vàng"),
  time: E("Time", "الوقت", "समय", "Süre", "Thời gian"),
  coins: E("Coins", "العملات", "सिक्के", "Para", "Xu"),

  // Worlds screen
  w0: E("World 1 · Crystal Meadow", "العالم 1 · مرج الكريستال", "दुनिया 1 · क्रिस्टल मैदान", "Dünya 1 · Kristal Çayır", "Thế giới 1 · Đồng cỏ Pha lê"),
  w1: E("World 2 · Neon Foundry", "العالم 2 · مصنع النيون", "दुनिया 2 · नियॉन फ़ाउंड्री", "Dünya 2 · Neon Dökümhane", "Thế giới 2 · Xưởng Neon"),
  w2: E("World 3 · Void Temple", "العالم 3 · معبد الفراغ", "दुनिया 3 · शून्य मंदिर", "Dünya 3 · Boşluk Tapınağı", "Thế giới 3 · Đền Hư Không"),

  // Shop
  buy: E("Buy", "شراء", "खरीदें", "Satın al", "Mua"),
  h_hint: E("💡 Hint", "💡 تلميح", "💡 संकेत", "💡 İpucu", "💡 Gợi ý"),
  h_time: E("⏱ +{n} s", "⏱ +{n} ث", "⏱ +{n} से", "⏱ +{n} sn", "⏱ +{n} giây"),
  h_skip: E("⏭ Skip", "⏭ تخطٍّ", "⏭ छोड़ें", "⏭ Atla", "⏭ Bỏ qua"),
  d_hint: E("Highlights the next pin to pull (caps that level at ★★).", "يضيء الدبوس التالي (أقصى نتيجة نجمتان).", "अगली पिन दिखाता है (उस स्तर पर ज़्यादा से ज़्यादा ★★)।", "Sıradaki pimi gösterir (o bölüm en fazla ★★).", "Làm nổi chốt cần kéo tiếp theo (màn đó tối đa ★★)."),
  d_time: E("Adds {n} s to the ★★★ time limit.", "يضيف {n} ثانية لوقت النجوم الثلاث.", "★★★ समय-सीमा में {n} सेकंड जोड़ता है।", "★★★ süre sınırına {n} sn ekler.", "Cộng {n} giây vào giới hạn ★★★."),
  d_skip: E("Skips one level (★ only, no coins).", "يتخطى مستوى (نجمة فقط بلا عملات).", "एक स्तर छोड़ता है (सिर्फ़ ★, कोई सिक्का नहीं)।", "Bir bölümü atlar (sadece ★, para yok).", "Bỏ qua một màn (chỉ ★, không xu)."),

  // Settings
  sound: E("Sound: {v}", "الصوت: {v}", "आवाज़: {v}", "Ses: {v}", "Âm thanh: {v}"),
  on: E("On", "تشغيل", "चालू", "Açık", "Bật"),
  off: E("Off", "إيقاف", "बंद", "Kapalı", "Tắt"),
  gfx: E("Graphics: {v}", "الرسوم: {v}", "ग्राफ़िक्स: {v}", "Grafik: {v}", "Đồ họa: {v}"),
  hi: E("High", "عالية", "ऊँचा", "Yüksek", "Cao"),
  lo: E("Low (faster)", "منخفضة (أسرع)", "कम (तेज़)", "Düşük (hızlı)", "Thấp (nhanh hơn)"),
  reset: E("Reset progress", "مسح التقدم", "प्रगति मिटाएँ", "İlerlemeyi sıfırla", "Xóa tiến trình"),
  sure: E("Tap again to confirm", "اضغط مرة أخرى للتأكيد", "पक्का करने के लिए फिर दबाएँ", "Onaylamak için tekrar dokun", "Chạm lần nữa để xác nhận"),

  // How to play
  howl: E("<li>Drag a <b style=\"color:#ffd36b\">golden pin</b> along its length to pull it out.</li><li>Open the way so the <b class=\"blue\">blue balls</b> reach the <b style=\"color:#37e6a0\">green container</b>.</li><li>Never pull the pin holding the <b class=\"red\">red balls</b>.</li><li>★ complete · ★★ no aborted pulls · ★★★ beat the clock. Esc pauses.</li>", "<li>اسحب <b style=\"color:#ffd36b\">الدبوس الذهبي</b> على طوله لإخراجه.</li><li>افتح الطريق لتصل <b class=\"blue\">الكرات الزرقاء</b> إلى <b style=\"color:#37e6a0\">الحاوية الخضراء</b>.</li><li>لا تسحب أبداً الدبوس الذي يحجز <b class=\"red\">الكرات الحمراء</b>.</li><li>★ إكمال · ★★ بلا سحبات ملغاة · ★★★ أنهِ قبل انتهاء الوقت. زر Esc للإيقاف.</li>", "<li><b style=\"color:#ffd36b\">सोने की पिन</b> को उसकी लंबाई के साथ खींचकर बाहर निकालो।</li><li>रास्ता खोलो ताकि <b class=\"blue\">नीली गेंदें</b> <b style=\"color:#37e6a0\">हरे कंटेनर</b> तक पहुँचें।</li><li><b class=\"red\">लाल गेंदें</b> रोकने वाली पिन कभी मत खींचो।</li><li>★ पूरा करो · ★★ कोई रद्द खिंचाव नहीं · ★★★ समय से पहले खत्म करो। Esc से रोकें।</li>", "<li><b style=\"color:#ffd36b\">Altın pimi</b> boyunca sürükleyerek çıkar.</li><li>Yolu aç ki <b class=\"blue\">mavi toplar</b> <b style=\"color:#37e6a0\">yeşil kaba</b> ulaşsın.</li><li><b class=\"red\">Kırmızı topları</b> tutan pimi asla çekme.</li><li>★ bitir · ★★ iptal çekiş yok · ★★★ süreden önce bitir. Esc duraklatır.</li>", "<li>Kéo <b style=\"color:#ffd36b\">chốt vàng</b> dọc theo thân để rút ra.</li><li>Mở đường để <b class=\"blue\">bóng xanh dương</b> vào được <b style=\"color:#37e6a0\">hộp xanh lá</b>.</li><li>Đừng bao giờ kéo chốt giữ <b class=\"red\">bóng đỏ</b>.</li><li>★ hoàn thành · ★★ không kéo huỷ · ★★★ xong trước giờ. Esc để tạm dừng.</li>"),
  mechh: E("New elements", "العناصر الجديدة", "नए तत्व", "Yeni öğeler", "Yếu tố mới"),

  // Element cards (title / description)
  tt_trap: E("Trap pin", "دبوس الفخ", "जाल पिन", "Tuzak pim", "Chốt bẫy"),
  td_trap: E("Some pins hold red balls. Never pull the pin holding them — the level fails at once. Red balls must stay out of the container.", "بعض الدبابيس تحجز كرات حمراء. لا تسحب الدبوس الذي يحجزها أبداً — يفشل المستوى فوراً. ويجب ألا تدخل كرة حمراء إلى الحاوية.", "कुछ पिन लाल गेंदें रोकती हैं। उन्हें कभी मत खींचो — स्तर तुरंत फेल। लाल गेंदें कंटेनर से बाहर ही रहें।", "Bazı pimler kırmızı topları tutar. Onları asla çekme — bölüm anında biter. Kırmızı toplar kabın dışında kalmalı.", "Một số chốt giữ bóng đỏ. Đừng bao giờ kéo chúng — màn thua ngay. Bóng đỏ phải ở ngoài hộp."),
  tt_ordered: E("Locked pins", "دبابيس مقفولة", "लॉक पिन", "Kilitli pimler", "Chốt khóa"),
  td_ordered: E("Grey pins are locked. Pull the golden pin first — each lock opens once the pin before it is out.", "الدبابيس الرمادية مقفولة. اسحب الدبوس الذهبي أولاً — يُفتح كل قفل بعد خروج الدبوس الذي قبله.", "ग्रे पिन लॉक हैं। पहले सोने की पिन खींचो — हर लॉक तब खुलता है जब उससे पहले वाली पिन निकल जाए।", "Gri pimler kilitli. Önce altın pimi çek — her kilit, kendinden önceki pim çıkınca açılır.", "Chốt xám bị khóa. Kéo chốt vàng trước — mỗi khóa mở khi chốt trước nó đã ra."),
  tt_wind: E("Wind", "الرياح", "हवा", "Rüzgâr", "Gió"),
  td_wind: E("Moving arrows over the flat ramp show wind. It carries the balls that land there toward the container — pull the pin, then wait.", "الأسهم المتحركة فوق المنحدر المسطح تعني رياحاً. تحمل الكرات الهابطة عليه نحو الحاوية — اسحب الدبوس ثم انتظر.", "सपाट ढलान पर चलते तीर हवा दिखाते हैं। यह वहाँ गिरी गेंदों को कंटेनर की ओर ले जाती है — पिन खींचो, फिर इंतज़ार करो।", "Düz rampanın üstündeki hareketli oklar rüzgârı gösterir. Oraya düşen topları kaba doğru taşır — pimi çek, sonra bekle.", "Mũi tên chạy trên dốc phẳng là gió. Gió đẩy bóng rơi ở đó về phía hộp — kéo chốt rồi chờ."),
  tt_fragile: E("Cracked pin", "دبوس متشقق", "टूटी पिन", "Çatlak pim", "Chốt nứt"),
  td_fragile: E("The reddish cracked pin cannot be pulled. It breaks by itself after you pull the other pin(s), so pull those first.", "الدبوس المتشقق (المائل للأحمر) لا يُسحب. ينكسر وحده بعد سحب الدبوس أو الدبابيس الأخرى، فاسحبها أولاً.", "लाल-सी टूटी पिन खींची नहीं जा सकती। बाकी पिन खींचने के बाद यह खुद टूटती है, इसलिए पहले वे खींचो।", "Kırmızımsı çatlak pim çekilemez. Diğer pimleri çektikten sonra kendi kırılır, o yüzden önce onları çek.", "Chốt nứt (hơi đỏ) không kéo được. Nó tự gãy sau khi bạn kéo các chốt khác, nên hãy kéo chúng trước."),
  tt_magnet: E("Magnet", "المغناطيس", "चुंबक", "Mıknatıs", "Nam châm"),
  td_magnet: E("The glowing purple orb pulls the blue balls along the flat ramp toward it. Pull the pin and let the magnet do the rest.", "المغناطيس البنفسجي المضيء يجذب الكرات الزرقاء على المنحدر المسطح نحوه. اسحب الدبوس ودعه يكمل.", "चमकता बैंगनी गोला नीली गेंदों को सपाट ढलान पर अपनी ओर खींचता है। पिन खींचो और बाकी चुंबक पर छोड़ दो।", "Parlayan mor küre mavi topları düz rampa boyunca kendine çeker. Pimi çek, gerisini mıknatıs yapsın.", "Quả cầu tím phát sáng hút bóng xanh dọc dốc phẳng về phía nó. Kéo chốt và để nam châm làm phần còn lại."),
  tt_door: E("Timed door", "الباب المؤقت", "समय वाला दरवाज़ा", "Zamanlı kapı", "Cửa hẹn giờ"),
  td_door: E("The cyan door opens and closes on its own — you cannot pull it. Balls wait behind it until it opens.", "الباب الفيروزي يفتح ويغلق وحده ولا يمكن سحبه. تنتظر الكرات خلفه حتى يفتح.", "फ़िरोज़ी दरवाज़ा अपने आप खुलता-बंद होता है — इसे खींचा नहीं जा सकता। गेंदें इसके पीछे खुलने तक रुकी रहती हैं।", "Turkuaz kapı kendi kendine açılıp kapanır — çekilemez. Toplar açılana kadar arkasında bekler.", "Cửa xanh ngọc tự mở và đóng — không kéo được. Bóng chờ phía sau đến khi cửa mở."),
  tt_sort: E("Two containers", "حاويتان", "दो कंटेनर", "İki kap", "Hai hộp"),
  td_sort: E("Blue balls go to the green container, gold balls to the yellow one. Colour magnets sort them along the flat ramp; a ball in the wrong container fails the level.", "الكرات الزرقاء للحاوية الخضراء والذهبية للصفراء. مغناطيسات لونية تفرزها على المنحدر المسطح، ودخول كرة إلى حاوية خاطئة يفشل المستوى.", "नीली गेंदें हरे कंटेनर में, सोने की पीले में। रंगीन चुंबक उन्हें सपाट ढलान पर छाँटते हैं; गलत कंटेनर में गेंद गई तो स्तर फेल।", "Mavi toplar yeşil kaba, altın toplar sarı kaba. Renkli mıknatıslar onları düz rampada ayırır; yanlış kaba giren top bölümü bitirir.", "Bóng xanh vào hộp xanh lá, bóng vàng vào hộp vàng. Nam châm màu phân loại trên dốc phẳng; bóng vào sai hộp là thua màn."),
  tt_bounce: E("Bouncy pad", "منصة ارتداد", "उछाल पैड", "Zıplatma yastığı", "Đệm nảy"),
  td_bounce: E("The orange pad bounces balls far across the flat ramp. Pull the pin and the balls are kicked into the container.", "المنصة البرتقالية ترتد بالكرات بعيداً عبر المنحدر المسطح. اسحب الدبوس فتُقذف الكرات إلى الحاوية.", "नारंगी पैड गेंदों को सपाट ढलान के पार दूर उछालता है। पिन खींचो और गेंदें कंटेनर में पहुँच जाएँगी।", "Turuncu yastık topları düz rampanın öbür ucuna fırlatır. Pimi çek, toplar kaba uçsun.", "Đệm cam đưa bóng văng xa qua dốc phẳng. Kéo chốt là bóng bay vào hộp."),

  // In-level note
  note: E("🎯 Drop all {b} blue balls into the green container.", "🎯 أسقط كل الكرات الزرقاء ({b}) في الحاوية الخضراء.", "🎯 सारी {b} नीली गेंदें हरे कंटेनर में डालो।", "🎯 {b} mavi topun hepsini yeşil kaba düşür.", "🎯 Thả hết {b} bóng xanh vào hộp xanh lá."),
  note2: E("🎯 Sort {b} blue and {g} gold balls into the matching containers.", "🎯 افرز {b} كرات زرقاء و{g} ذهبية في الحاويتين المناسبتين.", "🎯 {b} नीली और {g} सोने की गेंदें सही कंटेनर में डालो।", "🎯 {b} mavi ve {g} altın topu doğru kaplara ayır.", "🎯 Đưa {b} bóng xanh và {g} bóng vàng vào đúng hộp."),
  noteR: E(" ⚠ Never pull the pin holding the {r} red ball(s).", " ⚠ لا تسحب أبداً الدبوس الذي يحجز الكرات الحمراء ({r}).", " ⚠ {r} लाल गेंदें रोकने वाली पिन कभी मत खींचो।", " ⚠ {r} kırmızı topu tutan pimi asla çekme.", " ⚠ Đừng bao giờ kéo chốt giữ {r} bóng đỏ."),
  noteS: E("★★ no aborted pulls · ★★★ finish within {n} s", "★★ بلا سحبات ملغاة · ★★★ أنهِ خلال {n} ثانية", "★★ कोई रद्द खिंचाव नहीं · ★★★ {n} सेकंड में पूरा करो", "★★ iptal çekiş yok · ★★★ {n} sn içinde bitir", "★★ không kéo huỷ · ★★★ xong trong {n} giây"),
  noteP: E("📌 Minimum pulls: {n}", "📌 أقل عدد سحبات: {n}", "📌 कम से कम खिंचाव: {n}", "📌 En az çekiş: {n}", "📌 Số lần kéo tối thiểu: {n}"),
  mn_gate: E("Pull the golden pin to release the balls.", "اسحب الدبوس الذهبي لتحرير الكرات.", "सोने की पिन खींचो और गेंदें छूट जाएँगी।", "Altın pimi çek, toplar serbest kalsın.", "Kéo chốt vàng để thả bóng."),
  mn_ordered: E("🔒 Locked pins open in order — pull the unlocked one first.", "🔒 الدبابيس المقفولة تُفتح بالترتيب — ابدأ بغير المقفول.", "🔒 लॉक पिन क्रम से खुलते हैं — पहले खुली वाली खींचो।", "🔒 Kilitli pimler sırayla açılır — önce açık olanı çek.", "🔒 Chốt khóa mở theo thứ tự — kéo cái đang mở trước."),
  mn_wind: E("💨 Wind blows along the flat ramp and carries the balls.", "💨 الرياح تحمل الكرات على المنحدر المسطح.", "💨 हवा गेंदों को सपाट ढलान पर बहा ले जाती है।", "💨 Rüzgâr topları düz rampa boyunca sürükler.", "💨 Gió thổi bóng dọc theo dốc phẳng."),
  mn_fragile: E("🧱 The cracked pin cannot be pulled — it breaks by itself after you pull the other pin(s).", "🧱 الدبوس المتشقق لا يُسحب — ينكسر وحده بعد سحب الدبابيس الأخرى.", "🧱 टूटी पिन खींची नहीं जा सकती — बाकी पिन खींचने के बाद खुद टूट जाती है।", "🧱 Çatlak pim çekilemez — diğer pimleri çektikten sonra kendi kırılır.", "🧱 Chốt nứt không kéo được — nó tự gãy sau khi bạn kéo các chốt khác."),
  mn_magnet: E("🧲 A magnet drags the blue balls along the flat ramp.", "🧲 مغناطيس يجذب الكرات الزرقاء على المنحدر المسطح.", "🧲 चुंबक नीली गेंदों को सपाट ढलान पर खींचता है।", "🧲 Mıknatıs mavi topları düz rampa boyunca çeker.", "🧲 Nam châm hút bóng xanh dọc theo dốc phẳng."),
  mn_door: E("🚪 The gate is shut. Pull its pin and it opens — let go and it closes again.", "🚪 الباب مقفول. اسحب دبوسه فيفتح — ولو سيبته يرجع يقفل.", "🚪 गेट बंद है। इसकी पिन खींचो तो खुल जाएगा — छोड़ दिया तो फिर बंद।", "🚪 Kapı kapalı. Pimini çek, açılsın — bırakırsan yine kapanır.", "🚪 Cổng đang đóng. Kéo chốt để mở — thả ra là đóng lại."),
  mn_door_timed: E("🚪 The door opens and closes on its own — wait for your turn.", "🚪 الباب يفتح ويغلق وحده — انتظر دورك.", "🚪 दरवाज़ा अपने आप खुलता-बंद होता है — अपनी बारी का इंतज़ार करो।", "🚪 Kapı kendi kendine açılıp kapanır — sıranı bekle.", "🚪 Cửa tự mở và đóng — chờ lượt của bạn."),
  mn_sort: E("🎨 Sort: blue → green container, gold → yellow container.", "🎨 فرز: الأزرق للحاوية الخضراء والذهبي للحاوية الصفراء.", "🎨 छँटाई: नीला → हरा कंटेनर, सोना → पीला कंटेनर।", "🎨 Ayır: mavi → yeşil kap, altın → sarı kap.", "🎨 Phân loại: xanh dương → hộp xanh lá, vàng → hộp vàng."),
  mn_bounce: E("🟠 A bouncy pad kicks the balls across the flat ramp.", "🟠 منصة ارتداد تقذف الكرات عبر المنحدر المسطح.", "🟠 उछालने वाला पैड गेंदों को सपाट ढलान के पार उछालता है।", "🟠 Zıplatma yastığı topları düz rampanın öbür ucuna fırlatır.", "🟠 Đệm nảy đưa bóng văng qua dốc phẳng."),

  // New element banner
  tutnew: E("New!", "جديد!", "नया!", "Yeni!", "Mới!"),

  // End of level
  won: E("Level Complete!", "أحسنت! اكتمل المستوى", "स्तर पूरा!", "Bölüm tamam!", "Hoàn thành màn!"),
  allw: E("All levels complete!", "أنهيت كل المستويات!", "सारे स्तर पूरे!", "Tüm bölümler bitti!", "Xong tất cả màn!"),
  fail: E("Level Failed", "فشل المستوى", "स्तर फेल", "Bölüm başarısız", "Thua màn"),
  c1: E("Complete the level", "أكمل المستوى", "स्तर पूरा करें", "Bölümü bitir", "Hoàn thành màn"),
  c2: E("No aborted pulls", "بلا سحبات ملغاة", "कोई रद्द खिंचाव नहीं", "İptal çekiş yok", "Không kéo huỷ"),
  c3r: E("Time {ab} s", "الوقت {ab} ث", "समय {ab} से", "Süre {ab} sn", "Thời gian {ab} giây"),
  earn: E("+{n} coins", "+{n} عملة", "+{n} सिक्के", "+{n} para", "+{n} xu"),
  wbonus: E("World bonus +{n}!", "مكافأة إنهاء العالم +{n}!", "दुनिया बोनस +{n}!", "Dünya bonusu +{n}!", "Thưởng thế giới +{n}!"),
  f_wrong: E("A ball entered the wrong container.", "دخلت كرة إلى حاوية لا تناسب لونها.", "एक गेंद गलत कंटेनर में चली गई।", "Bir top yanlış kaba girdi.", "Một quả bóng vào sai hộp."),
  f_red: E("A red ball entered the container.", "دخلت كرة حمراء إلى الحاوية.", "लाल गेंद कंटेनर में चली गई।", "Kırmızı top kaba girdi.", "Bóng đỏ đã vào hộp."),
  f_lost: E("A ball fell off the board.", "سقطت كرة خارج اللوحة.", "गेंद बोर्ड से नीचे गिर गई।", "Bir top tahtadan düştü.", "Một quả bóng rơi khỏi bàn."),
  f_trap: E("You pulled the pin holding the red balls.", "سحبت الدبوس الذي يحجز الكرات الحمراء.", "आपने लाल गेंदें रोकने वाली पिन खींच दी।", "Kırmızı topları tutan pimi çektin.", "Bạn đã kéo chốt giữ bóng đỏ."),

  // Ads (rewarded, on the end-of-level screen)
  ad_watch: E("Watch an ad · double the coins", "شاهد إعلاناً · وضاعف العملات", "विज्ञापन देखें · सिक्के दोगुने करें", "Reklam izle · paraları ikiye katla", "Xem quảng cáo · nhân đôi xu"),
  ad_unavailable: E("No ad available right now", "لا يوجد إعلان متاح الآن", "अभी कोई विज्ञापन उपलब्ध नहीं है", "Şu anda reklam yok", "Hiện chưa có quảng cáo"),
  ad_thanks: E("Thanks! Coins doubled", "شكراً! تضاعفت العملات", "धन्यवाद! सिक्के दोगुने हो गए", "Teşekkürler! Paralar ikiye katlandı", "Cảm ơn! Xu đã nhân đôi"),
  // Pause
  paused: E("Paused", "إيقاف مؤقت", "रुका हुआ", "Duraklatıldı", "Tạm dừng"),

  // Screen readers (invisible)
  a_hint: E("Hint", "اطلب تلميحاً", "संकेत लें", "İpucu al", "Lấy gợi ý"),
  a_time: E("Add {n} seconds", "أضف {n} ثانية", "{n} सेकंड जोड़ें", "{n} saniye ekle", "Thêm {n} giây"),
  a_skip: E("Skip level", "تخطَّ المستوى", "स्तर छोड़ें", "Bölümü atla", "Bỏ qua màn"),
  a_pause: E("Pause", "إيقاف مؤقت", "रोकें", "Duraklat", "Tạm dừng"),
  a_restart: E("Restart level", "أعد المستوى من الأول", "स्तर फिर से शुरू करें", "Bölümü baştan başlat", "Chơi lại màn từ đầu"),
  a_lang: E("Language", "اللغة", "भाषा", "Dil", "Ngôn ngữ"),
  a_close: E("Close", "إغلاق", "बंद करें", "Kapat", "Đóng"),

  // Errors
  err_start: E("Failed to start the game.", "تعذّر تشغيل اللعبة.", "गेम शुरू नहीं हो सका।", "Oyun başlatılamadı.", "Không khởi động được trò chơi."),
} satisfies Record<string, Entry>;

export type StrKey = keyof typeof STRINGS;
export const STR_KEYS = Object.keys(STRINGS) as StrKey[];
