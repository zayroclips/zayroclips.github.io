export type Lang = 'en' | 'ar';
const D: Record<string, [string, string]> = {
  play: ['▶ Play', '▶ ابدأ اللعب'], cont: ['▶ Continue', '▶ متابعة'], worlds: ['Worlds', 'العوالم'], shop: ['Shop', 'المتجر'], how: ['How to play', 'طريقة اللعب'], settings: ['Settings', 'الإعدادات'],
  back: ['← Back', 'رجوع →'], ok: ['Got it', 'فهمت'], paused: ['Paused', 'إيقاف مؤقت'], resume: ['▶ Resume', '▶ استئناف'], restart: ['↻ Restart', '↻ إعادة'], menu: ['Main menu', 'القائمة الرئيسية'],
  next: ['Next level ▶', 'المستوى التالي ◀'], replay: ['↻ Replay', '↻ أعد المحاولة'], sound: ['Sound: {v}', 'الصوت: {v}'], on: ['On', 'تشغيل'], off: ['Off', 'إيقاف'],
  gfx: ['Graphics: {v}', 'الرسوم: {v}'], hi: ['High', 'عالية'], lo: ['Low (faster)', 'منخفضة (أسرع)'], reset: ['Reset progress', 'مسح التقدم'], sure: ['Tap again to confirm', 'اضغط مرة أخرى للتأكيد'],
  gold: ['Gold', 'الذهبية'], f_wrong: ['A ball entered the wrong container.', 'دخلت كرة إلى حاوية لا تناسب لونها.'],
  mn_gate: ['Pull the golden pin to release the balls.', 'اسحب الدبوس الذهبي لتحرير الكور.'],
  mn_ordered: ['🔒 Locked pins open in order — pull the unlocked one first.', '🔒 الدبابيس المقفولة تُفتح بالترتيب — ابدأ بغير المقفول.'],
  mn_wind: ['💨 Wind blows along the flat ramp and carries the balls.', '💨 الرياح تحمل الكور على المنحدر المسطح.'],
  mn_fragile: ['🧱 The cracked pin cannot be pulled — it breaks by itself after you pull the other pin(s).', '🧱 الدبوس المتشقق لا يُسحب — ينكسر وحده بعد سحب الدبابيس الأخرى.'],
  mn_magnet: ['🧲 A magnet drags the blue balls along the flat ramp.', '🧲 مغناطيس يجذب الكور الزرقاء على المنحدر المسطح.'],
  mn_door: ['🚪 The gate is shut. Pull its pin and it opens — let go and it closes again.', '🚪 البوابة مقفولة. اسحب البين بتاعها وهتفتح — ولو سيبتها ترجع تقفل.'],
  mn_door_timed: ['🚪 The door opens and closes on its own — wait for your turn.', '🚪 الباب يفتح ويغلق وحده — انتظر دورك.'],
  mn_sort: ['🎨 Sort: blue → green container, gold → yellow container.', '🎨 فرز: الأزرق للحاوية الخضراء والذهبي للحاوية الصفراء.'],
  note2: ['🎯 Sort {b} blue and {g} gold balls into the matching containers.', '🎯 افرز {b} كرات زرقاء و{g} ذهبية في الحاويتين المناسبتين.'],
  mechh: ['New elements', 'العناصر الجديدة'], tutnew: ['New!', 'جديد!'], noteP: ['📌 Minimum pulls: {n}', '📌 أقل عدد سحبات: {n}'], mn_bounce: ['🟠 A bouncy pad kicks the balls across the flat ramp.', '🟠 منصة ارتداد تقذف الكور عبر المنحدر المسطح.'],
  tt_trap: ['Trap pin', 'دبوس الفخ'], td_trap: ['Some pins hold red balls. Never pull the pin holding them — the level fails at once. Red balls must stay out of the container.', 'بعض الدبابيس تحجز كوراً حمراء. لا تسحب الدبوس الذي يحجزها أبداً — يفشل المستوى فوراً. ويجب ألا تدخل كرة حمراء إلى الحاوية.'],
  tt_ordered: ['Locked pins', 'دبابيس مقفولة'], td_ordered: ['Grey pins are locked. Pull the golden pin first — each lock opens once the pin before it is out.', 'الدبابيس الرمادية مقفولة. اسحب الدبوس الذهبي أولاً — يُفتح كل قفل بعد خروج الدبوس الذي قبله.'],
  tt_wind: ['Wind', 'الرياح'], td_wind: ['Moving arrows over the flat ramp show wind. It carries the balls that land there toward the container — pull the pin, then wait.', 'الأسهم المتحركة فوق المنحدر المسطح تعني رياحاً. تحمل الكور الهابطة عليه نحو الحاوية — اسحب الدبوس ثم انتظر.'],
  tt_fragile: ['Cracked pin', 'دبوس متشقق'], td_fragile: ['The reddish cracked pin cannot be pulled. It breaks by itself after you pull the other pin(s), so pull those first.', 'الدبوس المتشقق (المائل للأحمر) لا يُسحب. ينكسر وحده بعد سحب الدبوس أو الدبابيس الأخرى، فاسحبها أولاً.'],
  tt_magnet: ['Magnet', 'المغناطيس'], td_magnet: ['The glowing purple orb pulls the blue balls along the flat ramp toward it. Pull the pin and let the magnet do the rest.', 'الكرة البنفسجية المضيئة تجذب الكور الزرقاء على المنحدر المسطح نحوها. اسحب الدبوس ودع المغناطيس يكمل.'],
  tt_door: ['Timed door', 'الباب المؤقت'], td_door: ['The cyan door opens and closes on its own — you cannot pull it. Balls wait behind it until it opens.', 'الباب الفيروزي يفتح ويغلق وحده ولا يمكن سحبه. تنتظر الكور خلفه حتى يفتح.'],
  tt_sort: ['Two containers', 'حاويتان'], td_sort: ['Blue balls go to the green container, gold balls to the yellow one. Colour magnets sort them along the flat ramp; a ball in the wrong container fails the level.', 'الكور الزرقاء للحاوية الخضراء والذهبية للصفراء. مغناطيسات لونية تفرزها على المنحدر المسطح، ودخول كرة حاوية خاطئة يفشل المستوى.'],
  tt_bounce: ['Bouncy pad', 'منصة ارتداد'], td_bounce: ['The orange pad bounces balls far across the flat ramp. Pull the pin and the balls are kicked into the container.', 'المنصة البرتقالية ترتد بالكور بعيداً عبر المنحدر المسطح. اسحب الدبوس فتُقذف الكور إلى الحاوية.'],
  pulls: ['Pulls', 'السحبات'], blue: ['Blue', 'الزرقاء'], time: ['Time', 'الوقت'], level: ['Level {n}', 'المستوى {n}'],
  w0: ['World 1 · Crystal Meadow', 'العالم 1 · مرج الكريستال'], w1: ['World 2 · Neon Foundry', 'العالم 2 · مصنع النيون'], w2: ['World 3 · Void Temple', 'العالم 3 · معبد الفراغ'],
  won: ['Level Complete!', 'أحسنت! اكتمل المستوى'], allw: ['All levels complete!', 'أنهيت كل المستويات!'], fail: ['Level Failed', 'فشل المستوى'],
  f_red: ['A red ball entered the container.', 'دخلت كرة حمراء إلى الحاوية.'], f_lost: ['A ball fell off the board.', 'سقطت كرة خارج اللوحة.'], f_trap: ['You pulled the pin holding the red balls.', 'سحبت الدبوس الذي يحجز الكرات الحمراء.'],
  c1: ['Complete the level', 'أكمل المستوى'], c2: ['No aborted pulls', 'بلا سحبات ملغاة'], c3r: ['Time {ab} s', 'الوقت {ab} ث'],
  note: ['🎯 Drop all {b} blue balls into the green container.', '🎯 أسقط كل الكرات الزرقاء ({b}) في الحاوية الخضراء.'],
  noteR: [' ⚠ Never pull the pin holding the {r} red ball(s).', ' ⚠ لا تسحب أبداً الدبوس الذي يحجز الكرات الحمراء ({r}).'],
  noteS: ['★★ no aborted pulls · ★★★ finish within {n} s', '★★ بلا سحبات ملغاة · ★★★ أنهِ خلال {n} ثانية'],
  coins: ['Coins', 'العملات'], buy: ['Buy', 'شراء'], h_hint: ['💡 Hint', '💡 تلميح'], h_time: ['⏱ +15 s', '⏱ +15 ث'], h_skip: ['⏭ Skip', '⏭ تخطٍّ'],
  d_hint: ['Highlights the next pin to pull (caps that level at ★★).', 'يضيء الدبوس التالي (أقصى نتيجة نجمتان).'], d_time: ['Adds 15 s to the ★★★ time limit.', 'يضيف 15 ثانية لوقت النجوم الثلاث.'], d_skip: ['Skips one level (★ only, no coins).', 'يتخطى مستوى (نجمة فقط بلا عملات).'],
  earn: ['+{n} coins', '+{n} عملة'], wbonus: ['World bonus +{n}!', 'مكافأة إنهاء العالم +{n}!'],
  howl: ['<li>Drag a <b style="color:#ffd36b">golden pin</b> along its length to pull it out.</li><li>Open the way so the <b class="blue">blue balls</b> reach the <b style="color:#37e6a0">green container</b>.</li><li>Never pull the pin holding the <b class="red">red balls</b>.</li><li>★ complete · ★★ no aborted pulls · ★★★ beat the clock. Esc pauses.</li>',
    '<li>اسحب <b style="color:#ffd36b">الدبوس الذهبي</b> على طوله لإخراجه.</li><li>افتح الطريق لتصل <b class="blue">الكرات الزرقاء</b> إلى <b style="color:#37e6a0">الحاوية الخضراء</b>.</li><li>لا تسحب أبداً الدبوس الذي يحجز <b class="red">الكرات الحمراء</b>.</li><li>★ إكمال · ★★ بلا سحبات ملغاة · ★★★ أنهِ قبل انتهاء الوقت. زر Esc للإيقاف.</li>'],
};
let L: Lang = 'en';
export const setLang = (l: Lang) => { L = l; if (typeof document === 'undefined') return; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; };
export const t = (k: string, v: Record<string, string | number> = {}) => (D[k]?.[L === 'ar' ? 1 : 0] ?? k).replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? ''));
export const applyStatic = () => {
  document.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => (e.textContent = t(e.dataset.k!)));
  document.querySelectorAll<HTMLElement>('[data-kh]').forEach((e) => (e.innerHTML = t(e.dataset.kh!)));
};
 
