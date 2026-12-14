/* ZAYRO CLIPS assistant — knowledge base.
   Every answer is written from the site's own content (pages, guides, links).
   Nothing is generated at runtime, so the bot cannot invent a fact. */
(function (root) {
  var LANGS = ["ar", "en", "de", "es", "fr", "hi", "id", "it", "ja", "pt", "ru"];

  /* Short UI strings: title, subtitle, placeholder, send, close, the four
     starter chips and the two limit/error lines. */
  var UI = {
    ar: { title: "مساعد ZAYRO CLIPS", sub: "اسألني عن الموقع أو القناة أو الأدلة", ph: "اكتب سؤالك…", send: "إرسال", close: "إغلاق",
      chips: ["إيه القناة؟", "دليل GTA 6", "فورتنايت", "المقالات"],
      limit: "وصلت لحد الرسايل في الساعة. جرّب تاني بعد شوية.",
      err: "مشكلة صغيرة عندي. جرّب تاني." },
    en: { title: "ZAYRO CLIPS ASSISTANT", sub: "Ask about the site, the channel or the guides", ph: "Type your question…", send: "Send", close: "Close",
      chips: ["What is the channel?", "GTA 6 guides", "Fortnite", "Articles"],
      limit: "You reached the hourly message limit. Try again a little later.",
      err: "Something went wrong on my side. Try again." },
    de: { title: "ZAYRO CLIPS ASSISTENT", sub: "Frag zum Shop, Kanal oder zu den Guides", ph: "Deine Frage…", send: "Senden", close: "Schließen",
      chips: ["Welcher Kanal?", "GTA-6-Guides", "Fortnite", "Artikel"],
      limit: "Du hast das Stundenlimit erreicht. Versuch es später noch einmal.",
      err: "Bei mir ist etwas schiefgelaufen. Versuch es noch einmal." },
    es: { title: "ASISTENTE DE ZAYRO CLIPS", sub: "Pregunta por el sitio, el canal o las guías", ph: "Escribe tu pregunta…", send: "Enviar", close: "Cerrar",
      chips: ["¿Cuál es el canal?", "Guías de GTA 6", "Fortnite", "Artículos"],
      limit: "Llegaste al límite de mensajes por hora. Inténtalo más tarde.",
      err: "Algo falló de mi lado. Inténtalo otra vez." },
    fr: { title: "ASSISTANT ZAYRO CLIPS", sub: "Posez une question sur le site, la chaîne ou les guides", ph: "Votre question…", send: "Envoyer", close: "Fermer",
      chips: ["C'est quoi la chaîne ?", "Guides GTA 6", "Fortnite", "Articles"],
      limit: "Vous avez atteint la limite de messages par heure. Réessayez plus tard.",
      err: "Un souci de mon côté. Réessayez." },
    hi: { title: "ZAYRO CLIPS सहायक", sub: "साइट, चैनल या गाइड के बारे में पूछें", ph: "अपना सवाल लिखें…", send: "भेजें", close: "बंद करें",
      chips: ["चैनल क्या है?", "GTA 6 गाइड", "Fortnite", "लेख"],
      limit: "आप प्रति घंटा संदेश सीमा तक पहुँच गए हैं। थोड़ी देर बाद कोशिश करें।",
      err: "मेरी तरफ़ कुछ गड़बड़ हुई। फिर कोशिश करें।" },
    id: { title: "ASISTEN ZAYRO CLIPS", sub: "Tanya soal situs, kanal, atau panduannya", ph: "Tulis pertanyaanmu…", send: "Kirim", close: "Tutup",
      chips: ["Kanalnya apa?", "Panduan GTA 6", "Fortnite", "Artikel"],
      limit: "Kamu sudah mencapai batas pesan per jam. Coba lagi nanti.",
      err: "Ada masalah di sisiku. Coba lagi." },
    it: { title: "ASSISTENTE ZAYRO CLIPS", sub: "Chiedi del sito, del canale o delle guide", ph: "Scrivi la tua domanda…", send: "Invia", close: "Chiudi",
      chips: ["Qual è il canale?", "Guide di GTA 6", "Fortnite", "Articoli"],
      limit: "Hai raggiunto il limite di messaggi all'ora. Riprova più tardi.",
      err: "Qualcosa è andato storto. Riprova." },
    ja: { title: "ZAYRO CLIPS アシスタント", sub: "サイト・チャンネル・ガイドについて聞いてください", ph: "質問を入力…", send: "送信", close: "閉じる",
      chips: ["チャンネルは？", "GTA 6 ガイド", "フォートナイト", "記事"],
      limit: "1時間のメッセージ上限に達しました。しばらくしてからどうぞ。",
      err: "こちらで問題が起きました。もう一度お試しください。" },
    pt: { title: "ASSISTENTE ZAYRO CLIPS", sub: "Pergunte sobre o site, o canal ou os guias", ph: "Escreva sua pergunta…", send: "Enviar", close: "Fechar",
      chips: ["Qual é o canal?", "Guias de GTA 6", "Fortnite", "Artigos"],
      limit: "Você atingiu o limite de mensagens por hora. Tente mais tarde.",
      err: "Algo deu errado do meu lado. Tente de novo." },
    ru: { title: "ПОМОЩНИК ZAYRO CLIPS", sub: "Спросите о сайте, канале или гайдах", ph: "Напишите вопрос…", send: "Отправить", close: "Закрыть",
      chips: ["Что за канал?", "Гайды GTA 6", "Fortnite", "Статьи"],
      limit: "Достигнут лимит сообщений в час. Попробуйте позже.",
      err: "У меня что-то пошло не так. Попробуйте ещё раз." }
  };

  var SITE = "https://zayroclips.pages.dev/";
  var YT = "https://youtube.com/@zayroclips-w5o?sub_confirmation=1";
  var X = "https://x.com/ZayroClips1";
  var TT = "https://www.tiktok.com/@zayro.clips1";
  var IG = "https://www.instagram.com/zayroclips1/";
  var TG = "https://t.me/zayroclips";

  /* GTA VI and Fortnite guide episodes, in order. */
  var GUIDE = {
    gta: { 1: "I1neQoJojNc", 2: "7o-TfIRgQVc", 3: "hGjiKWguDUQ", 4: "_EUAIwdoa7U", 5: "_FZhZ2BNdmk",
           6: "FIBE9PU2rwA", 7: "gpMgOVJZsqo", 8: "9IUN8EY_S1M", 9: "lbblPYKiaIM", 10: "YdzRuWqBk20",
           11: "RNiBbgNA3K0", 12: "HfAo1tP0bXQ", 13: "3NB72BExaoQ" },
    fortnite: { 1: "GUHhLx_bqjM", 2: "Le6mEr5aZBE" }
  };

  /* One entry per topic. kw = trigger words in every supported language;
     a = the answer, written per language. */
  var KB = [
    { id: "schedule",
      kw: ["upload", "schedule", "when do you", "new videos", "post time", "how often", "مواعيد", "امتى", "إمتى", "بينزل", "تنزل", "موعد", "وقت النزول", "كل قد ايه", "wann", "wie oft", "cuándo", "cada cuánto", "quand", "à quelle heure", "quando", "ogni quanto", "когда", "как часто", "いつ", "投稿時間", "कब", "कितनी बार", "kapan", "berapa sering", "quando sai", "com que frequência"],
      a: {
        ar: "الفيديوهات بتنزل كل يوم تقريبًا، من حوالي 4 العصر لحد 11 بالليل بتوقيت القاهرة. أحدث فيديو دايمًا في أول الصفحة الرئيسية: " + SITE,
        en: "New videos land most days, roughly between 4 PM and 11 PM Cairo time. The newest one is always at the top of the home page: " + SITE,
        de: "Neue Videos kommen fast täglich, etwa zwischen 16 und 23 Uhr Kairoer Zeit. Das neueste steht immer oben auf der Startseite: " + SITE,
        es: "Los vídeos nuevos salen casi todos los días, más o menos entre las 4 de la tarde y las 11 de la noche, hora de El Cairo. El más reciente siempre está arriba en la portada: " + SITE,
        fr: "Les nouvelles vidéos sortent presque tous les jours, entre 16 h et 23 h, heure du Caire. La plus récente est toujours en haut de la page d'accueil : " + SITE,
        hi: "नई वीडियो लगभग हर दिन आती हैं, काहिरा समय से शाम 4 से रात 11 बजे के बीच। सबसे नई वीडियो होम पेज पर सबसे ऊपर रहती है: " + SITE,
        id: "Video baru muncul hampir setiap hari, sekitar pukul 16.00 sampai 23.00 waktu Kairo. Yang terbaru selalu di paling atas halaman utama: " + SITE,
        it: "I nuovi video escono quasi ogni giorno, più o meno tra le 16 e le 23, ora del Cairo. Il più recente è sempre in cima alla home: " + SITE,
        ja: "新しい動画はほぼ毎日、カイロ時間の16時から23時ごろに公開されます。最新の動画はいつもホームの一番上にあります: " + SITE,
        pt: "Vídeos novos saem quase todos os dias, mais ou menos entre 16h e 23h no horário do Cairo. O mais recente fica sempre no topo da home: " + SITE,
        ru: "Новые видео выходят почти каждый день, примерно с 16:00 до 23:00 по каирскому времени. Самое свежее всегда сверху на главной: " + SITE
      } },

    { id: "greet",
      kw: ["hello", "hi", "hey", "salam", "سلام", "أهلا", "اهلا", "مرحبا", "hallo", "hola", "bonjour", "salut", "ciao", "olá", "ola", "привет", "здравствуйте", "こんにちは", "はじめまして", "नमस्ते", "halo", "hai"],
      a: {
        ar: "أهلًا بيك 👋 أنا مساعد ZAYRO CLIPS. اسألني عن القناة، أدلة GTA 6، فورتنايت، المقالات أو أي حاجة في الموقع.",
        en: "Hey 👋 I'm the ZAYRO CLIPS assistant. Ask me about the channel, the GTA 6 guides, Fortnite, the articles or anything on the site.",
        de: "Hallo 👋 Ich bin der ZAYRO CLIPS Assistent. Frag mich nach dem Kanal, den GTA-6-Guides, Fortnite, den Artikeln oder irgendetwas auf der Seite.",
        es: "Hola 👋 Soy el asistente de ZAYRO CLIPS. Pregúntame por el canal, las guías de GTA 6, Fortnite, los artículos o cualquier cosa del sitio.",
        fr: "Salut 👋 Je suis l'assistant ZAYRO CLIPS. Posez-moi une question sur la chaîne, les guides GTA 6, Fortnite, les articles ou le site.",
        hi: "नमस्ते 👋 मैं ZAYRO CLIPS सहायक हूँ। चैनल, GTA 6 गाइड, Fortnite, लेख या साइट की किसी भी चीज़ के बारे में पूछें।",
        id: "Hai 👋 Aku asisten ZAYRO CLIPS. Tanya soal kanal, panduan GTA 6, Fortnite, artikel, atau apa pun di situs ini.",
        it: "Ciao 👋 Sono l'assistente di ZAYRO CLIPS. Chiedimi del canale, delle guide di GTA 6, di Fortnite, degli articoli o di qualsiasi cosa sul sito.",
        ja: "こんにちは 👋 ZAYRO CLIPS のアシスタントです。チャンネル、GTA 6 ガイド、フォートナイト、記事など、サイトのことを聞いてください。",
        pt: "Oi 👋 Sou o assistente do ZAYRO CLIPS. Pergunte sobre o canal, os guias de GTA 6, Fortnite, os artigos ou qualquer coisa do site.",
        ru: "Привет 👋 Я помощник ZAYRO CLIPS. Спросите о канале, гайдах по GTA 6, Fortnite, статьях или о чём угодно на сайте."
      } },

    { id: "about",
      kw: ["about", "who are you", "what is zayro", "zayro clips", "site", "website", "موقع", "صفحة", "seite", "sitio", "site web", "sito", "сайт", "サイト", "साइट", "situs", "شركة", "القناة", "ايه هو زايرو", "الموقع بيقدم ايه", "was ist zayro", "was ist die seite", "worum geht es", "acerca", "qué es zayro", "qué es esta página", "de qué trata", "à propos", "qu'est-ce que zayro", "c'est quoi ce site", "de quoi parle", "su", "che cos'è zayro", "che cos'è questo sito", "di cosa parla", "über uns", "о канале", "что такое zayro", "что за сайт", "о чём сайт", "とは", "ザイロとは", "何のサイト", "どんなサイト", "साइट क्या है", "zayro क्या है", "यह साइट क्या है", "tentang", "apa itu zayro", "apa itu situs ini", "situs ini apa", "sobre", "o que é zayro", "o que é este site"],
      a: {
        ar: "ZAYRO CLIPS قناة جيمنج وموقع: أدلة GTA 6 خطوة بخطوة، لحظات فورتنايت، ومشاهد معمولة بالـ AI مستوحاة من الألعاب. الموقع: " + SITE,
        en: "ZAYRO CLIPS is a gaming channel and site: step-by-step GTA 6 guides, Fortnite moments and AI-made illustrative scenes inspired by the games. Site: " + SITE,
        de: "ZAYRO CLIPS ist ein Gaming-Kanal mit Website: Schritt-für-Schritt-Guides zu GTA 6, Fortnite-Momente und KI-erstellte Szenen, inspiriert von den Spielen. Seite: " + SITE,
        es: "ZAYRO CLIPS es un canal de gaming y un sitio: guías de GTA 6 paso a paso, momentos de Fortnite y escenas ilustrativas hechas con IA inspiradas en los juegos. Sitio: " + SITE,
        fr: "ZAYRO CLIPS est une chaîne de gaming et un site : des guides GTA 6 pas à pas, des moments Fortnite et des scènes illustratives créées par IA, inspirées des jeux. Site : " + SITE,
        hi: "ZAYRO CLIPS एक गेमिंग चैनल और साइट है: GTA 6 की स्टेप-बाय-स्टेप गाइड, Fortnite के पल और खेलों से प्रेरित AI से बने दृश्य। साइट: " + SITE,
        id: "ZAYRO CLIPS adalah kanal gaming dan situs: panduan GTA 6 langkah demi langkah, momen Fortnite, dan adegan ilustratif buatan AI yang terinspirasi game. Situs: " + SITE,
        it: "ZAYRO CLIPS è un canale gaming e un sito: guide di GTA 6 passo passo, momenti di Fortnite e scene illustrative create con l'IA ispirate ai giochi. Sito: " + SITE,
        ja: "ZAYRO CLIPS はゲームのチャンネルとサイトです。GTA 6 のステップ別ガイド、フォートナイトの名場面、ゲームに着想を得た AI 生成のイメージシーンを扱っています。サイト: " + SITE,
        pt: "ZAYRO CLIPS é um canal de games e um site: guias de GTA 6 passo a passo, momentos de Fortnite e cenas ilustrativas feitas com IA inspiradas nos jogos. Site: " + SITE,
        ru: "ZAYRO CLIPS — игровой канал и сайт: пошаговые гайды по GTA 6, моменты Fortnite и иллюстративные сцены, созданные ИИ по мотивам игр. Сайт: " + SITE
      } },

    { id: "youtube",
      kw: ["youtube", "channel", "subscribe", "يوتيوب", "قناة", "اشترك", "kanal", "chaîne", "chaine", "abonn", "canal", "suscrib", "iscriv", "inscrev", "канал", "подпис", "チャンネル", "登録", "चैनल", "सब्सक्राइब", "saluran", "kanalı", "berlangganan"],
      a: {
        ar: "القناة على يوتيوب: " + YT + " — كل الكليبات والأدلة هناك، والعداد في الصفحة الرئيسية بيتحدّث من يوتيوب نفسه.",
        en: "The YouTube channel is " + YT + " — every clip and guide lives there, and the counter on the home page reads straight from YouTube.",
        de: "Der YouTube-Kanal: " + YT + " — dort liegen alle Clips und Guides, und der Zähler auf der Startseite kommt direkt von YouTube.",
        es: "El canal de YouTube es " + YT + " — ahí están todos los clips y guías, y el contador de la portada se lee directo de YouTube.",
        fr: "La chaîne YouTube : " + YT + " — tous les clips et les guides y sont, et le compteur de la page d'accueil vient directement de YouTube.",
        hi: "YouTube चैनल: " + YT + " — सारे क्लिप और गाइड वहीं हैं, और होम पेज का काउंटर सीधे YouTube से आता है।",
        id: "Kanal YouTube-nya: " + YT + " — semua klip dan panduan ada di sana, dan penghitung di halaman utama dibaca langsung dari YouTube.",
        it: "Il canale YouTube è " + YT + " — lì ci sono tutti i clip e le guide, e il contatore in home page arriva direttamente da YouTube.",
        ja: "YouTube チャンネルは " + YT + " です。クリップもガイドもすべてそこにあり、ホームのカウンターは YouTube から直接読み込んでいます。",
        pt: "O canal no YouTube é " + YT + " — todos os clipes e guias estão lá, e o contador da home vem direto do YouTube.",
        ru: "Канал на YouTube: " + YT + " — там все клипы и гайды, а счётчик на главной берётся прямо из YouTube."
      } },

    { id: "fortnite",
      kw: ["fortnite", "فورتنايت", "فورتنایت", "fortinite", "フォートナイト", "फोर्टनाइट", "फोर्ट"],
      a: {
        ar: "فورتنايت عندنا نوعين: أدلة (أخطاء بتقتلك، أفضل مكان تنزل فيه) وكليبات. الكل في البلاي ليست: " + SITE + "playlists.html",
        en: "Fortnite here comes in two shapes: guides (the mistakes that get you eliminated, where to land) and clips. All on the playlists page: " + SITE + "playlists.html",
        de: "Fortnite gibt es hier in zwei Formen: Guides (die Fehler, die dich rauswerfen, wo du landest) und Clips. Alles auf der Playlists-Seite: " + SITE + "playlists.html",
        es: "Fortnite aquí viene en dos formas: guías (los errores que te eliminan, dónde aterrizar) y clips. Todo en la página de listas: " + SITE + "playlists.html",
        fr: "Fortnite, c'est deux formats : des guides (les erreurs qui vous éliminent, où atterrir) et des clips. Tout sur la page des playlists : " + SITE + "playlists.html",
        hi: "Fortnite यहाँ दो तरह से है: गाइड (जो गलतियाँ आपको आउट कराती हैं, कहाँ उतरें) और क्लिप। सब प्लेलिस्ट पेज पर: " + SITE + "playlists.html",
        id: "Fortnite di sini ada dua bentuk: panduan (kesalahan yang bikin kamu gugur, di mana mendarat) dan klip. Semua di halaman playlist: " + SITE + "playlists.html",
        it: "Fortnite qui arriva in due forme: guide (gli errori che ti eliminano, dove atterrare) e clip. Tutto nella pagina playlist: " + SITE + "playlists.html",
        ja: "フォートナイトは2種類あります。ガイド（やられてしまうミス、降りる場所）とクリップ。すべてプレイリストページに: " + SITE + "playlists.html",
        pt: "Fortnite aqui vem em duas formas: guias (os erros que te eliminam, onde pousar) e clipes. Tudo na página de playlists: " + SITE + "playlists.html",
        ru: "Fortnite у нас в двух видах: гайды (ошибки, из-за которых вас выносят, куда прыгать) и клипы. Всё на странице плейлистов: " + SITE + "playlists.html"
      } },

    { id: "guides",
      kw: ["guide", "walkthrough", "mission", "دليل", "شرح", "مهمة", "مهام", "anleitung", "komplettlösung", "mission", "guía", "guia", "misión", "guide", "solution", "guida", "missione", "missão", "гайд", "прохождение", "миссия", "ガイド", "攻略", "ミッション", "गाइड", "मिशन", "panduan", "misi"],
      a: {
        ar: "سلسلة أدلة GTA 6 على القناة: مشي المهمات خطوة بخطوة، الأسرار، والإعدادات. كلها متجمعة في صفحة البلاي ليست: " + SITE + "playlists.html — ولو عايز حلقة معينة اكتبلي مثلًا «دليل GTA 7».",
        en: "The GTA 6 guide series runs on the channel: mission walkthroughs, secrets and settings. They're collected on the playlists page: " + SITE + "playlists.html — ask me e.g. \"GTA guide 7\" for one episode.",
        de: "Die GTA-6-Guide-Reihe läuft auf dem Kanal: Missions-Walkthroughs, Secrets und Einstellungen. Gesammelt auf der Playlists-Seite: " + SITE + "playlists.html — frag z. B. \"GTA Guide 7\" für eine Folge.",
        es: "La serie de guías de GTA 6 está en el canal: misiones paso a paso, secretos y ajustes. Todas reunidas en la página de listas: " + SITE + "playlists.html — pídeme por ejemplo «guía GTA 7».",
        fr: "La série de guides GTA 6 est sur la chaîne : missions pas à pas, secrets et réglages. Tout est réuni sur la page des playlists : " + SITE + "playlists.html — demandez par exemple « guide GTA 7 ».",
        hi: "GTA 6 गाइड सीरीज़ चैनल पर है: मिशन स्टेप-बाय-स्टेप, सीक्रेट और सेटिंग्स। सब प्लेलिस्ट पेज पर: " + SITE + "playlists.html — जैसे «GTA गाइड 7» लिखें।",
        id: "Seri panduan GTA 6 ada di kanal: misi langkah demi langkah, rahasia, dan pengaturan. Semua terkumpul di halaman playlist: " + SITE + "playlists.html — coba tulis «panduan GTA 7».",
        it: "La serie di guide di GTA 6 è sul canale: missioni passo passo, segreti e impostazioni. Sono tutte nella pagina playlist: " + SITE + "playlists.html — chiedimi ad esempio «guida GTA 7».",
        ja: "GTA 6 のガイドシリーズはチャンネルにあります。ミッション攻略、秘密、設定など。プレイリストページにまとめてあります: " + SITE + "playlists.html —「GTA ガイド 7」のように聞いてください。",
        pt: "A série de guias de GTA 6 está no canal: missões passo a passo, segredos e ajustes. Tudo reunido na página de playlists: " + SITE + "playlists.html — peça por exemplo «guia GTA 7».",
        ru: "Серия гайдов по GTA 6 — на канале: прохождения миссий, секреты, настройки. Всё собрано на странице плейлистов: " + SITE + "playlists.html — напишите, например, «гайд GTA 7»."
      } },

    { id: "blog",
      kw: ["blog", "article", "articles", "مدونة", "مقال", "مقالات", "artikel", "beitrag", "artículo", "articulo", "article", "articolo", "articol", "artigo", "стать", "記事", "लेख", "artikel", "ब्लॉग", "блог", "ブログ"],
      a: {
        ar: "في المدونة ٥ مقالات: GTA 6، تفاصيل شوارع فايس سيتي، إزاي بنصوّر الكليبات، لحظات الكلاتش، وليه بنضحك على الفيلز. كل مقال متاح بالـ١١ لغة: " + SITE + "blog.html",
        en: "The blog has five articles: GTA 6, the details on Vice City's streets, how the clips get recorded, clutch moments, and why fail clips make us laugh. Every article is readable in all 11 languages: " + SITE + "blog.html",
        de: "Im Blog stehen fünf Artikel: GTA 6, die Details in den Straßen von Vice City, wie die Clips entstehen, Clutch-Momente und warum Fail-Clips uns zum Lachen bringen. Jeder Artikel in allen 11 Sprachen: " + SITE + "blog.html",
        es: "El blog tiene cinco artículos: GTA 6, los detalles de las calles de Vice City, cómo se graban los clips, momentos clutch y por qué nos reímos de los fails. Cada artículo en los 11 idiomas: " + SITE + "blog.html",
        fr: "Le blog compte cinq articles : GTA 6, les détails des rues de Vice City, comment les clips sont tournés, les moments clutch et pourquoi les fails nous font rire. Chaque article est lisible dans les 11 langues : " + SITE + "blog.html",
        hi: "ब्लॉग में पाँच लेख हैं: GTA 6, वाइस सिटी की सड़कों की बारीकियाँ, क्लिप कैसे रिकॉर्ड होते हैं, क्लच पल, और फेल क्लिप पर हँसी क्यों आती है। हर लेख 11 भाषाओं में: " + SITE + "blog.html",
        id: "Blog punya lima artikel: GTA 6, detail jalanan Vice City, cara klip direkam, momen clutch, dan kenapa klip gagal bikin kita ketawa. Semua artikel tersedia dalam 11 bahasa: " + SITE + "blog.html",
        it: "Il blog ha cinque articoli: GTA 6, i dettagli delle strade di Vice City, come nascono i clip, i momenti clutch e perché i fail ci fanno ridere. Ogni articolo è leggibile in tutte le 11 lingue: " + SITE + "blog.html",
        ja: "ブログには5本の記事があります。GTA 6、バイスシティの街の細部、クリップの撮り方、クラッチな瞬間、失敗クリップが笑える理由。どの記事も11言語で読めます: " + SITE + "blog.html",
        pt: "O blog tem cinco artigos: GTA 6, os detalhes das ruas de Vice City, como os clipes são gravados, momentos clutch e por que os fails nos fazem rir. Cada artigo em todos os 11 idiomas: " + SITE + "blog.html",
        ru: "В блоге пять статей: GTA 6, детали улиц Вайс-Сити, как записываются клипы, клатч-моменты и почему фейлы смешат. Каждая статья доступна на 11 языках: " + SITE + "blog.html"
      } },

    { id: "playlists",
      kw: ["playlist", "list", "قائمة", "بلاي ليست", "قوائم", "wiedergabeliste", "liste", "lista", "listas", "playlists", "плейлист", "список", "プレイリスト", "リスト", "प्लेलिस्ट", "सूची", "daftar"],
      a: {
        ar: "صفحة البلاي ليست فيها كل السلاسل: GTA VI، Fortnite، مشاهد الـAI، ودليل GTA 6 الكامل ودليل فورتنايت. " + SITE + "playlists.html",
        en: "The playlists page holds every series: GTA VI, Fortnite, AI scenes, plus the full GTA 6 guide and the Fortnite guide. " + SITE + "playlists.html",
        de: "Auf der Playlists-Seite liegen alle Serien: GTA VI, Fortnite, KI-Szenen sowie der komplette GTA-6-Guide und der Fortnite-Guide. " + SITE + "playlists.html",
        es: "La página de listas reúne todas las series: GTA VI, Fortnite, escenas de IA, además de la guía completa de GTA 6 y la de Fortnite. " + SITE + "playlists.html",
        fr: "La page des playlists réunit toutes les séries : GTA VI, Fortnite, scènes IA, plus le guide complet GTA 6 et celui de Fortnite. " + SITE + "playlists.html",
        hi: "प्लेलिस्ट पेज पर सारी सीरीज़ हैं: GTA VI, Fortnite, AI सीन, और पूरा GTA 6 गाइड तथा Fortnite गाइड। " + SITE + "playlists.html",
        id: "Halaman playlist memuat semua seri: GTA VI, Fortnite, adegan AI, plus panduan lengkap GTA 6 dan panduan Fortnite. " + SITE + "playlists.html",
        it: "La pagina playlist raccoglie tutte le serie: GTA VI, Fortnite, scene IA, più la guida completa a GTA 6 e quella di Fortnite. " + SITE + "playlists.html",
        ja: "プレイリストページには全シリーズがあります。GTA VI、フォートナイト、AI シーン、そして GTA 6 の完全ガイドとフォートナイトのガイドです。 " + SITE + "playlists.html",
        pt: "A página de playlists reúne todas as séries: GTA VI, Fortnite, cenas de IA, além do guia completo de GTA 6 e o de Fortnite. " + SITE + "playlists.html",
        ru: "На странице плейлистов собраны все серии: GTA VI, Fortnite, сцены ИИ, а также полный гайд по GTA 6 и гайд по Fortnite. " + SITE + "playlists.html"
      } },

    { id: "socials",
      kw: ["social", "x.com", "twitter", "tiktok", "instagram", "telegram", "سوشيال", "تويتر", "تيك توك", "انستجرام", "تليجرام", "sozial", "redes", "réseaux", "social", "redes sociais", "соцсет", "телеграм", "sns", "सोशल", "medsos", "sosial", "follow", "تابع", "folgen", "seguir", "suivre", "segui", "подписаться", "フォロー", "फॉलो", "ikuti"],
      a: {
        ar: "تلاقينا على: يوتيوب " + YT + " · إكس " + X + " · تيك توك " + TT + " · إنستجرام " + IG + " · تليجرام " + TG,
        en: "Find us on: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        de: "Du findest uns auf: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        es: "Estamos en: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        fr: "On est sur : YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        hi: "हम यहाँ हैं: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        id: "Kami ada di: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        it: "Ci trovi su: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        ja: "ここにいます: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        pt: "Estamos em: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG,
        ru: "Мы здесь: YouTube " + YT + " · X " + X + " · TikTok " + TT + " · Instagram " + IG + " · Telegram " + TG
      } },

    { id: "contact",
      kw: ["contact", "email", "message", "reach", "business", "تواصل", "اتصل", "رسالة", "ايميل", "بريد", "kontakt", "contacto", "mensaje", "contato", "mensagem", "contatti", "contatt", "messaggio", "контакт", "связ", "сообщени", "お問い合わせ", "連絡", "संपर्क", "संदेश", "kontak", "hubungi", "falo", "falar", "contactar", "contatt", "pesan"],
      a: {
        ar: "للتواصل فيه فورم في صفحة التواصل: " + SITE + "contact.html — ولو عايز تصوّت أو تعلّق على كليب، استخدم صفحة المجتمع: " + SITE + "community.html",
        en: "For contact there's a form on the contact page: " + SITE + "contact.html — to vote or comment on a clip, use the community page: " + SITE + "community.html",
        de: "Für Kontakt gibt es ein Formular auf der Kontaktseite: " + SITE + "contact.html — zum Abstimmen oder Kommentieren eines Clips die Community-Seite: " + SITE + "community.html",
        es: "Para contactar hay un formulario en la página de contacto: " + SITE + "contact.html — para votar o comentar un clip, usa la página de comunidad: " + SITE + "community.html",
        fr: "Pour nous contacter, un formulaire sur la page contact : " + SITE + "contact.html — pour voter ou commenter un clip, la page communauté : " + SITE + "community.html",
        hi: "संपर्क के लिए कॉन्टैक्ट पेज पर फ़ॉर्म है: " + SITE + "contact.html — वोट या क्लिप पर कमेंट के लिए कम्युनिटी पेज: " + SITE + "community.html",
        id: "Untuk kontak ada formulir di halaman kontak: " + SITE + "contact.html — untuk memilih atau mengomentari klip, pakai halaman komunitas: " + SITE + "community.html",
        it: "Per contattarci c'è un modulo nella pagina contatti: " + SITE + "contact.html — per votare o commentare un clip usa la pagina community: " + SITE + "community.html",
        ja: "お問い合わせはコンタクトページのフォームから: " + SITE + "contact.html — 投票やクリップへのコメントはコミュニティページへ: " + SITE + "community.html",
        pt: "Para contato há um formulário na página de contato: " + SITE + "contact.html — para votar ou comentar um clipe, use a página da comunidade: " + SITE + "community.html",
        ru: "Для связи есть форма на странице контактов: " + SITE + "contact.html — голосовать и комментировать клипы можно на странице сообщества: " + SITE + "community.html"
      } },

    { id: "legal",
      kw: ["real footage", "gameplay", "ai", "fake", "rockstar", "epic", "legal", "copyright", "حقيق", "جيم بلاي", "ذكاء", "روكستار", "epic", "حقوق", "echt", "ki", "real", "ia", "réel", "vrai", "vero", "reale", "reali", "реальн", "ии", "本物", "実写", "AI", "असली", "अधिकार", "asli", "nyata"],
      a: {
        ar: "المشاهد المعلّمة بالـAI هي مشاهد توضيحية معمولة بالذكاء الاصطناعي مستوحاة من الألعاب، مش تسجيل من اللعبة نفسها. ZAYRO CLIPS مش تابع ولا مدعوم ولا معتمد من أي ناشر ألعاب.",
        en: "The scenes marked AI are illustrative scenes made with AI, inspired by the games — not captured gameplay. ZAYRO CLIPS is not affiliated with, sponsored by or endorsed by any game publisher.",
        de: "Die als KI markierten Szenen sind mit KI erstellte illustrative Szenen, inspiriert von den Spielen — kein aufgenommenes Gameplay. ZAYRO CLIPS ist mit keinem Spiele-Publisher verbunden, wird von keinem gesponsert oder unterstützt.",
        es: "Las escenas marcadas como IA son escenas ilustrativas hechas con IA, inspiradas en los juegos, no gameplay capturado. ZAYRO CLIPS no está afiliado, patrocinado ni respaldado por ningún editor de juegos.",
        fr: "Les scènes marquées IA sont des scènes illustratives créées par IA, inspirées des jeux — pas du gameplay capturé. ZAYRO CLIPS n'est ni affilié, ni sponsorisé, ni approuvé par un éditeur de jeux.",
        hi: "AI चिह्नित दृश्य AI से बने उदाहरणात्मक दृश्य हैं, खेलों से प्रेरित — असली गेमप्ले नहीं। ZAYRO CLIPS किसी गेम पब्लिशर से जुड़ा, स्पॉन्सर्ड या समर्थित नहीं है।",
        id: "Adegan bertanda AI adalah adegan ilustratif buatan AI yang terinspirasi game, bukan rekaman gameplay. ZAYRO CLIPS tidak berafiliasi, disponsori, atau didukung penerbit game mana pun.",
        it: "Le scene contrassegnate IA sono scene illustrative create con l'IA, ispirate ai giochi: non sono gameplay registrato. ZAYRO CLIPS non è affiliato, sponsorizzato o approvato da nessun editore di giochi.",
        ja: "AI と表示されたシーンは、ゲームに着想を得て AI で作ったイメージシーンで、実際のプレイ映像ではありません。ZAYRO CLIPSはいかなるゲームパブリッシャーとも提携、スポンサー、承認関係にありません。",
        pt: "As cenas marcadas como IA são cenas ilustrativas feitas com IA, inspiradas nos jogos — não é gameplay gravado. ZAYRO CLIPS não é afiliado, patrocinado ou endossado por nenhuma publicadora de jogos.",
        ru: "Сцены с пометкой ИИ — иллюстративные сцены, созданные ИИ по мотивам игр, а не записанный геймплей. ZAYRO CLIPS не связан, не спонсируется и не одобряется ни одним издателем игр."
      } },

    { id: "langs",
      kw: ["language", "languages", "لغة", "لغات", "sprache", "sprachen", "idioma", "idiomas", "langue", "langues", "lingua", "lingue", "idioma", "язык", "языки", "言語", "भाषा", "bahasa", "dil"],
      a: {
        ar: "الموقع متاح بـ١١ لغة: العربية، English، Deutsch، Español، Français، हिन्दी، Indonesia، Italiano، 日本語، Português، Русский. غيّر اللغة من قائمة اللغة في الهيدر.",
        en: "The site comes in 11 languages: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Switch from the language menu in the header.",
        de: "Die Seite gibt es in 11 Sprachen: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Wechseln über das Sprachmenü im Kopfbereich.",
        es: "El sitio está en 11 idiomas: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Cámbialo en el menú de idioma de la cabecera.",
        fr: "Le site existe en 11 langues : العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Changez dans le menu de langue en haut.",
        hi: "साइट 11 भाषाओं में है: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. हेडर के भाषा मेन्यू से बदलें।",
        id: "Situs tersedia dalam 11 bahasa: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Ganti lewat menu bahasa di header.",
        it: "Il sito è in 11 lingue: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Cambia dal menu lingua in alto.",
        ja: "サイトは11言語に対応しています: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский。ヘッダーの言語メニューから切り替えられます。",
        pt: "O site está em 11 idiomas: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Troque no menu de idioma do topo.",
        ru: "Сайт на 11 языках: العربية, English, Deutsch, Español, Français, हिन्दी, Indonesia, Italiano, 日本語, Português, Русский. Переключить можно в меню языка в шапке."
      } },

    { id: "videos",
      kw: ["clip", "video", "كليب", "فيديو", "شاهد", "مقاطع", "видео", "動画", "वीडियो"],
      a: {
        ar: "كل الكليبات في صفحة المقاطع: " + SITE + "videos.html — وبتحمّل الأرقام لايف من يوتيوب، وممكن تدوّر بالاسم أو تدوّر على لعبة معينة.",
        en: "Every clip is on the clips page: " + SITE + "videos.html — the numbers load live from YouTube, and you can search by name or filter by game.",
        de: "Alle Clips auf der Clips-Seite: " + SITE + "videos.html — die Zahlen kommen live von YouTube, und du kannst nach Namen oder Spiel filtern.",
        es: "Todos los clips están en la página de clips: " + SITE + "videos.html — los números cargan en vivo desde YouTube y puedes buscar por nombre o filtrar por juego.",
        fr: "Tous les clips sont sur la page clips : " + SITE + "videos.html — les chiffres viennent en direct de YouTube, et la recherche se fait par nom ou par jeu.",
        hi: "सारे क्लिप क्लिप्स पेज पर हैं: " + SITE + "videos.html — आँकड़े YouTube से लाइव आते हैं, और आप नाम या गेम से खोज सकते हैं।",
        id: "Semua klip ada di halaman klip: " + SITE + "videos.html — angkanya dimuat langsung dari YouTube, dan bisa cari berdasarkan nama atau game.",
        it: "Tutti i clip sono nella pagina clip: " + SITE + "videos.html — i numeri arrivano live da YouTube e puoi cercare per nome o per gioco.",
        ja: "すべてのクリップはクリップページに: " + SITE + "videos.html — 数字は YouTube からライブで読み込み、名前やゲームで絞り込めます。",
        pt: "Todos os clipes estão na página de clipes: " + SITE + "videos.html — os números vêm ao vivo do YouTube e dá para buscar por nome ou por jogo.",
        ru: "Все клипы на странице клипов: " + SITE + "videos.html — цифры загружаются вживую из YouTube, есть поиск по названию и фильтр по игре."
      } },

    { id: "offtopic",
      kw: [],
      a: {
        ar: "أنا مساعد الموقع بس، فمش هقدر أساعد في حاجة برّاه. اسألني عن ZAYRO CLIPS: القناة، أدلة GTA 6، فورتنايت، المقالات، أو إزاي تتواصل معانا.",
        en: "I only cover this site, so I can't help with that. Ask me about ZAYRO CLIPS: the channel, the GTA 6 guides, Fortnite, the articles or how to reach us.",
        de: "Ich bin nur für diese Seite da und kann dabei nicht helfen. Frag mich zu ZAYRO CLIPS: Kanal, GTA-6-Guides, Fortnite, Artikel oder Kontakt.",
        es: "Solo cubro este sitio, así que no puedo ayudar con eso. Pregúntame por ZAYRO CLIPS: el canal, las guías de GTA 6, Fortnite, los artículos o cómo contactarnos.",
        fr: "Je ne couvre que ce site, je ne peux pas aider là-dessus. Posez-moi une question sur ZAYRO CLIPS : la chaîne, les guides GTA 6, Fortnite, les articles ou le contact.",
        hi: "मैं सिर्फ़ इस साइट के लिए हूँ, इसमें मदद नहीं कर सकता। ZAYRO CLIPS के बारे में पूछें: चैनल, GTA 6 गाइड, Fortnite, लेख या संपर्क।",
        id: "Aku hanya untuk situs ini, jadi itu di luar jangkauanku. Tanya soal ZAYRO CLIPS: kanal, panduan GTA 6, Fortnite, artikel, atau cara menghubungi kami.",
        it: "Copro solo questo sito, quindi non posso aiutarti su questo. Chiedimi di ZAYRO CLIPS: canale, guide di GTA 6, Fortnite, articoli o contatti.",
        ja: "このサイト専門なので、それはお答えできません。ZAYRO CLIPS について聞いてください: チャンネル、GTA 6 ガイド、フォートナイト、記事、連絡方法。",
        pt: "Eu só cuido deste site, então não consigo ajudar nisso. Pergunte sobre o ZAYRO CLIPS: o canal, os guias de GTA 6, Fortnite, os artigos ou como falar com a gente.",
        ru: "Я отвечаю только за этот сайт и тут не помогу. Спросите о ZAYRO CLIPS: канал, гайды по GTA 6, Fortnite, статьи или как с нами связаться."
      } },
  ];

  var UNKNOWN = {
    ar: "مش عندي الإجابة دي. جرّب تسألني عن القناة، أدلة GTA 6، فورتنايت، المقالات، البلاي ليست، أو صفحة التواصل.",
    en: "I don't have that answer. Try asking about the channel, the GTA 6 guides, Fortnite, the articles, the playlists or the contact page.",
    de: "Die Antwort habe ich nicht. Frag nach dem Kanal, den GTA-6-Guides, Fortnite, den Artikeln, den Playlists oder der Kontaktseite.",
    es: "No tengo esa respuesta. Pregunta por el canal, las guías de GTA 6, Fortnite, los artículos, las listas o la página de contacto.",
    fr: "Je n'ai pas cette réponse. Demandez la chaîne, les guides GTA 6, Fortnite, les articles, les playlists ou la page contact.",
    hi: "यह जवाब मेरे पास नहीं है। चैनल, GTA 6 गाइड, Fortnite, लेख, प्लेलिस्ट या कॉन्टैक्ट पेज के बारे में पूछें।",
    id: "Aku tidak punya jawabannya. Coba tanya kanal, panduan GTA 6, Fortnite, artikel, playlist, atau halaman kontak.",
    it: "Non ho questa risposta. Chiedi del canale, delle guide di GTA 6, di Fortnite, degli articoli, delle playlist o della pagina contatti.",
    ja: "その答えは持っていません。チャンネル、GTA 6 ガイド、フォートナイト、記事、プレイリスト、コンタクトページを聞いてください。",
    pt: "Não tenho essa resposta. Pergunte sobre o canal, os guias de GTA 6, Fortnite, os artigos, as playlists ou a página de contato.",
    ru: "Такого ответа у меня нет. Спросите о канале, гайдах по GTA 6, Fortnite, статьях, плейлистах или странице контактов."
  };

  var GUIDE_LINE = {
    ar: "دليل %s — حلقة %s: %s",
    en: "%s guide episode %s: %s",
    de: "%s-Guide, Folge %s: %s",
    es: "Guía de %s, episodio %s: %s",
    fr: "Guide %s, épisode %s : %s",
    hi: "%s गाइड, एपिसोड %s: %s",
    id: "Panduan %s episode %s: %s",
    it: "Guida %s, episodio %s: %s",
    ja: "%s ガイド 第%s話: %s",
    pt: "Guia de %s, episódio %s: %s",
    ru: "Гайд по %s, выпуск %s: %s"
  };

  var API = { LANGS: LANGS, UI: UI, KB: KB, UNKNOWN: UNKNOWN, GUIDE: GUIDE, GUIDE_LINE: GUIDE_LINE, SITE: SITE };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  root.ZAYRO_BOT_KB = API;
})(typeof window !== "undefined" ? window : globalThis);
