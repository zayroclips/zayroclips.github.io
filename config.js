/* ZAYRO CLIPS 3.0 — public site configuration.
   Never commit private credentials. YouTube API keys are public browser keys:
   restrict them by HTTP referrer and YouTube Data API v3 in Google Cloud. */
window.ZAYRO_CONFIG = {
  channel: {
    id: "UCbkBJHqhKCcBPc6uUTTG1fA",
    handle: "@zayroclips-w5o",
    youtube: "https://youtube.com/@zayroclips-w5o",
    tiktok: "https://www.tiktok.com/@zayro.clips1",
    instagram: "https://www.instagram.com/zayroclips1/",
    x: "https://x.com/ZayroClips1",
    apiKey: "AIzaSyAbaJvPATFV2CbsUu48vKtPCkDIkAr6E1s", // Referrer-restricted YouTube Data API v3 key (https://zayroclips.github.io/* and https://zayroclips.pages.dev/*).
    statsFallback: { subscribers: 4, views: 3303, videos: 11, asOf: "2026-12-06" },
    maxVideos: 50
  },

  /* Playlists on the channel, in the order they are shown on the site.
     Counts and covers are read live from the YouTube Data API on every page
     load; these numbers are only the fallback for when the API cannot be reached. */
  playlists: [
    { id: "PLJQUALycfenc", name: "GTA VI", descKey: "plDescGta", desc: "Featured GTA VI clips from the channel: missions, secrets and the moments in between.", fallback: { count: 4, thumb: "https://i.ytimg.com/vi/31yw2T4itno/maxresdefault.jpg" } },
    { id: "PLBSUxIbWbE28", name: "Fortnite", descKey: "plDescFortnite", desc: "Featured Fortnite clips and guides, from the drop to the win.", fallback: { count: 1, thumb: "https://i.ytimg.com/vi/LD427o0Z5Ag/maxresdefault.jpg" } },
    { id: "PLAIJytfvoeQg", name: "AI Scenes", descKey: "plDescAi", desc: "AI-generated illustrative scenes inspired by the games, not captured footage.", fallback: { count: 1, thumb: "https://i.ytimg.com/vi/cKNuy3MdQqQ/maxresdefault.jpg" } },
    { id: "PLUS6CCyV-k2o", name: "GTA 6 – The Ultimate Guide", descKey: "plDescGtaGuide", desc: "The full GTA VI walkthrough, mission by mission.", fallback: { count: 30, thumb: "https://i.ytimg.com/vi/I1neQoJojNc/maxresdefault.jpg" } },
    { id: "PLMeJ5HhOiWdY", name: "Fortnite – The Ultimate Guide", descKey: "plDescFortniteGuide", desc: "Fortnite guides: the mistakes to avoid and the tips that keep you alive.", fallback: { count: 10, thumb: "https://i.ytimg.com/vi/GUHhLx_bqjM/maxresdefault.jpg" } }
  ],
  /* These are your known uploads and remain visible if the API is not configured. */
  /* One source for every platform: its name, handle, link, icons and the
     translation key for its follow label. The header strip, the social cards,
     the accounts page and the contact page all read this map, so a platform's
     icon and label are defined once and never guessed per list. */
  platforms: {
    youtube: {
      name: "YouTube", handle: "@zayroclips-w5o", url: "https://youtube.com/@zayroclips-w5o",
      labelKey: "subscribe", descKey: "accountYoutube",
      desc: "Every full clip, every guide and every short. The main channel.",
      icon: '<path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8Z"/><path fill="#fff" d="M9.6 15.6 15.8 12 9.6 8.4v7.2Z"/>',
      mono: '<path fill="currentColor" fill-rule="evenodd" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"/>'
    },
    tiktok: {
      name: "TikTok", handle: "@zayro.clips1", url: "https://www.tiktok.com/@zayro.clips1",
      labelKey: "follow", descKey: "accountTiktok",
      desc: "Fast cuts, vertical chaos and the moments that work best on a loop.",
      icon: '<path fill="#25F4EE" transform="translate(-1 0)" d="M12.9 2.2h3.2c.2 1.5.9 2.8 2 3.7 1 .9 2.3 1.4 3.6 1.5v3.3c-1.4 0-2.8-.4-4-1.2v6.3c0 1.5-.5 3-1.4 4.1-.9 1.1-2.2 1.8-3.6 2-1.4.2-2.8-.1-4-.9-1.2-.8-2-2-2.3-3.4-.3-1.4 0-2.9.8-4.1.8-1.2 2-2 3.4-2.3 1-.2 2-.2 3 .1v3.4c-.4-.1-.9-.2-1.3-.1-.7.1-1.3.5-1.7 1.1-.4.6-.5 1.3-.3 2 .2.7.7 1.2 1.3 1.5.6.3 1.3.3 1.9 0 .6-.3 1-.8 1.2-1.4.1-.3.1-.6.1-.9V2.2Z"/><path fill="#FE2C55" transform="translate(1 0)" d="M12.9 2.2h3.2c.2 1.5.9 2.8 2 3.7 1 .9 2.3 1.4 3.6 1.5v3.3c-1.4 0-2.8-.4-4-1.2v6.3c0 1.5-.5 3-1.4 4.1-.9 1.1-2.2 1.8-3.6 2-1.4.2-2.8-.1-4-.9-1.2-.8-2-2-2.3-3.4-.3-1.4 0-2.9.8-4.1.8-1.2 2-2 3.4-2.3 1-.2 2-.2 3 .1v3.4c-.4-.1-.9-.2-1.3-.1-.7.1-1.3.5-1.7 1.1-.4.6-.5 1.3-.3 2 .2.7.7 1.2 1.3 1.5.6.3 1.3.3 1.9 0 .6-.3 1-.8 1.2-1.4.1-.3.1-.6.1-.9V2.2Z"/><path fill="var(--brand-ink,#fff)" d="M12.9 2.2h3.2c.2 1.5.9 2.8 2 3.7 1 .9 2.3 1.4 3.6 1.5v3.3c-1.4 0-2.8-.4-4-1.2v6.3c0 1.5-.5 3-1.4 4.1-.9 1.1-2.2 1.8-3.6 2-1.4.2-2.8-.1-4-.9-1.2-.8-2-2-2.3-3.4-.3-1.4 0-2.9.8-4.1.8-1.2 2-2 3.4-2.3 1-.2 2-.2 3 .1v3.4c-.4-.1-.9-.2-1.3-.1-.7.1-1.3.5-1.7 1.1-.4.6-.5 1.3-.3 2 .2.7.7 1.2 1.3 1.5.6.3 1.3.3 1.9 0 .6-.3 1-.8 1.2-1.4.1-.3.1-.6.1-.9V2.2Z"/>',
      mono: '<path fill="currentColor" d="M12.9 2.2h3.2c.2 1.5.9 2.8 2 3.7 1 .9 2.3 1.4 3.6 1.5v3.3c-1.4 0-2.8-.4-4-1.2v6.3c0 1.5-.5 3-1.4 4.1-.9 1.1-2.2 1.8-3.6 2-1.4.2-2.8-.1-4-.9-1.2-.8-2-2-2.3-3.4-.3-1.4 0-2.9.8-4.1.8-1.2 2-2 3.4-2.3 1-.2 2-.2 3 .1v3.4c-.4-.1-.9-.2-1.3-.1-.7.1-1.3.5-1.7 1.1-.4.6-.5 1.3-.3 2 .2.7.7 1.2 1.3 1.5.6.3 1.3.3 1.9 0 .6-.3 1-.8 1.2-1.4.1-.3.1-.6.1-.9V2.2Z"/>'
    },
    instagram: {
      name: "Instagram", handle: "@zayroclips1", url: "https://www.instagram.com/zayroclips1/",
      labelKey: "follow", descKey: "accountInstagram",
      desc: "Behind the scenes, new drops and the odd screenshot from the edit.",
      icon: '<defs><linearGradient id="igGrad" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FEDA75"/><stop offset=".28" stop-color="#FA7E1E"/><stop offset=".55" stop-color="#D62976"/><stop offset=".78" stop-color="#962FBF"/><stop offset="1" stop-color="#4F5BD5"/></linearGradient></defs><rect x="2.2" y="2.2" width="19.6" height="19.6" rx="5.6" fill="none" stroke="url(#igGrad)" stroke-width="2.1"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="url(#igGrad)" stroke-width="2.1"/><circle cx="17.3" cy="6.7" r="1.35" fill="url(#igGrad)"/>',
      mono: '<rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/>'
    },
    x: {
      name: "X", handle: "@ZayroClips1", url: "https://x.com/ZayroClips1",
      labelKey: "follow", descKey: "accountX",
      desc: "Quick takes, replies and the posts that don't fit a clip.",
      icon: '<path fill="var(--brand-ink,#fff)" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>',
      mono: '<path fill="currentColor" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>'
    },
    telegram: {
      name: "Telegram", handle: "@zayroclips", url: "https://t.me/zayroclips",
      labelKey: "follow", descKey: "accountTelegram",
      desc: "The channel feed: new clips, drops and quick updates between uploads.",
      icon: '<path fill="#26A5E4" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.259-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>',
      mono: '<path fill="currentColor" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.259-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>'
    }
  },

  /* Display order for every list of accounts on the site. */
  socials: ["youtube", "tiktok", "instagram", "x", "telegram"],

  /* Videos come from data/videos.json, which is generated from the channel;
     nothing is hand-written here any more. */
  videos: [],
  posts: [
    {
      tag:"GTA VI",
      title:{
        en:"GTA VI: The Most Anticipated Open-World Adventure",
        ar:"GTA VI: واحدة من أكثر ألعاب العالم المفتوح انتظاراً",
        es:"GTA VI: una de las aventuras de mundo abierto más esperadas",
        pt:"GTA VI: uma das aventuras de mundo aberto mais aguardadas",
        de:"GTA VI: Eines der meist erwarteten Open-World-Abenteuer"
      },
      excerpt:{
        en:"A look at Vice City, Leonida and the details that make Rockstar's next chapter so intriguing.",
        ar:"نظرة على فايس سيتي وليونيدا والتفاصيل التي تجعل الجزء الجديد من Rockstar مثيراً للاهتمام.",
        es:"Un vistazo a Vice City, Leonida y los detalles del próximo capítulo de Rockstar.",
        pt:"Um olhar sobre Vice City, Leonida e os detalhes do próximo capítulo da Rockstar.",
        de:"Ein Blick auf Vice City, Leonida und die Details des nächsten Rockstar-Kapitels."
      },
      body:{
        en:[
          "Grand Theft Auto VI takes players back to Vice City, in the fictional state of Leonida. The setting draws inspiration from Florida and gives the series a vibrant modern backdrop.",
          "The story follows Lucia Caminos and Jason Duval. Their partnership, choices and criminal ambitions are central to the new adventure.",
          "The appeal is not only the scale of the map. Players are also watching for richer world detail, lively locations, memorable characters and the unpredictable moments that make open-world games fun.",
          "At ZAYRO CLIPS, we will cover the biggest trailers, gameplay details and community moments across GTA VI and many other games."
        ],
        ar:[
          "تعيد GTA VI اللاعبين إلى مدينة فايس سيتي داخل ولاية ليونيدا الخيالية، المستوحاة من ولاية فلوريدا الأمريكية، في عالم حديث مليء بالتفاصيل.",
          "تدور القصة حول لوسيا كامِينوس وجيسون دوفال، وتجمع رحلتهما بين الطموح والمخاطر وعالم الجريمة.",
          "لا تقتصر أهمية اللعبة على حجم الخريطة فقط، بل تشمل تفاصيل العالم والشخصيات والأماكن واللحظات غير المتوقعة التي تجعل ألعاب العالم المفتوح ممتعة.",
          "في ZAYRO CLIPS سنتابع أبرز الأخبار والتفاصيل واللحظات المميزة من GTA VI وغيرها من الألعاب."
        ],
        es:[
          "Grand Theft Auto VI lleva a los jugadores de vuelta a Vice City, en el estado ficticio de Leonida, inspirado en Florida.",
          "La historia sigue a Lucia Caminos y Jason Duval, cuya relación y ambiciones criminales impulsan la aventura.",
          "La expectación no se limita al tamaño del mapa: también incluye los detalles del mundo, sus personajes y los momentos inesperados.",
          "En ZAYRO CLIPS seguiremos las novedades y los mejores momentos de GTA VI y muchos otros juegos."
        ],
        pt:[
          "Grand Theft Auto VI leva os jogadores de volta a Vice City, no estado fictício de Leonida, inspirado na Flórida.",
          "A história acompanha Lucia Caminos e Jason Duval, cuja parceria e ambições criminosas conduzem a aventura.",
          "A expectativa não está apenas no tamanho do mapa, mas também nos detalhes do mundo, personagens e momentos inesperados.",
          "No ZAYRO CLIPS, acompanharemos novidades e grandes momentos de GTA VI e muitos outros jogos."
        ],
        de:[
          "Grand Theft Auto VI führt Spieler zurück nach Vice City im fiktiven Bundesstaat Leonida, der von Florida inspiriert ist.",
          "Die Geschichte folgt Lucia Caminos und Jason Duval. Ihre Partnerschaft und ihre kriminellen Ambitionen prägen das Abenteuer.",
          "Die Spannung dreht sich nicht nur um die Größe der Karte, sondern auch um die Details der Welt, Figuren und unerwarteten Momente.",
          "Bei ZAYRO CLIPS verfolgen wir Neuigkeiten und Highlights aus GTA VI und vielen weiteren Spielen."
        ]
      }
    },
    {
      "tag": "GTA VI",
      "title": {
        "ar": "أغرب التفاصيل التي قد تفوتك في شوارع Vice City",
        "en": "The strangest details you might miss on the streets of Vice City"
      },
      "excerpt": {
        "ar": "عالم GTA VI ليس مجرد مدينة كبيرة مليئة بالمباني والسيارات والشوارع، بل هو عالم افتراضي مليء بالتفاصيل الصغيرة التي تجعل كل لحظة داخله مختلفة عن الأخرى.",
        "en": "GTA VI is not just a big city full of buildings, cars and streets. It is a virtual world packed with small details that make every moment different."
      },
      "body": {
        "ar": [
          "عالم GTA VI ليس مجرد مدينة كبيرة مليئة بالمباني والسيارات والشوارع، بل هو عالم افتراضي مليء بالتفاصيل الصغيرة التي تجعل كل لحظة داخله مختلفة عن الأخرى. مدينة Vice City المنتظرة تعد بتجربة غنية بالتفاصيل، حيث لا تقتصر المتعة على تنفيذ المهام أو قيادة السيارات، بل تمتد إلى استكشاف الحياة اليومية ومراقبة تصرفات الشخصيات من حولك.",
          "من أكثر الأشياء التي تجعل ألعاب العالم المفتوح ممتعة هي المواقف العشوائية التي تحدث دون تخطيط مسبق. قد تشاهد شخصيات تتفاعل مع بعضها بطريقة غير متوقعة، أو تجد موقفاً كوميدياً في الشارع، أو تلاحظ تصرفاً غريباً من أحد المارة أثناء قيادتك للسيارة.",
          "التفاصيل الصغيرة تصنع تجربة كبيرة",
          "هناك عدة أشياء تستحق الانتباه أثناء استكشاف Vice City:",
          "1. تصرفات الشخصيات: طريقة تفاعل المارة مع الأحداث والمواقف المحيطة بهم.",
          "2. الحياة اليومية: الأنشطة المختلفة التي تجعل المدينة تبدو نابضة بالحياة.",
          "3. المواقف العشوائية: أحداث غير متوقعة قد تتحول إلى لحظات مضحكة أو مثيرة.",
          "4. البيئة المحيطة: الشوارع والشواطئ والمحلات والأماكن التي تمنح المدينة طابعها الخاص.",
          "5. التفاصيل السينمائية: انعكاسات الإضاءة وحركة السيارات والأجواء المختلفة خلال اليوم.",
          "لماذا تستحق هذه التفاصيل الاهتمام؟",
          "لأن أفضل لحظات الألعاب ليست دائماً جزءاً من القصة الرئيسية. أحياناً تكون أكثر اللحظات الممتعة هي تلك التي تحدث بالصدفة، والتي تجعل اللاعب يضحك أو يندهش أو يعيد مشاهدة المقطع أكثر من مرة.",
          "وهنا تأتي أهمية تسجيل هذه اللحظات ومشاركتها مع مجتمع اللاعبين، فقد تكون ثانية واحدة من موقف عشوائي أكثر متعة من مهمة كاملة.",
          "الخلاصة",
          "لا تتسرع في إنهاء المهام عندما تدخل عالم Vice City. استكشف الشوارع، راقب الشخصيات، وابحث عن التفاصيل التي قد لا ينتبه إليها الآخرون.",
          "ولا تنسَ متابعة مقاطع Replays على ZAYRO CLIPS لمشاهدة أغرب اللحظات وأكثرها إثارة في عالم الألعاب!"
        ],
        "en": [
          "GTA VI is not just a big city full of buildings, cars and streets. It is a virtual world packed with small details that make every moment inside it different. The long-awaited Vice City promises a rich, detailed experience, where the fun is not only in finishing missions or driving, but in exploring daily life and watching how the characters around you behave.",
          "One of the things that makes open-world games so enjoyable is the random situations that happen with no planning at all. You might see characters reacting to each other in unexpected ways, catch a funny scene in the street, or notice a strange move from a passer-by while you are driving.",
          "Small details make a big experience",
          "There are several things worth paying attention to while exploring Vice City:",
          "1. Character behaviour: how passers-by react to events and situations around them.",
          "2. Daily life: the different activities that make the city feel alive.",
          "3. Random situations: unexpected events that can turn into funny or exciting moments.",
          "4. The environment: the streets, beaches, shops and places that give the city its own character.",
          "5. Cinematic details: light reflections, traffic movement and the way the atmosphere changes through the day.",
          "Why do these details deserve attention?",
          "Because the best gaming moments are not always part of the main story. Sometimes the most fun moments are the ones that happen by accident, the ones that make a player laugh, or gasp, or replay the clip more than once.",
          "That is where recording these moments and sharing them with the gaming community comes in. One second of a random situation can be more fun than a whole mission.",
          "The takeaway",
          "Do not rush through missions when you enter Vice City. Explore the streets, watch the characters, and look for the details other people might miss.",
          "And do not forget to follow the Replays on ZAYRO CLIPS to see the strangest and most exciting moments in gaming!"
        ]
      }
    },
    {
      "tag": "CHAOS",
      "title": {
        "ar": "كيف تصنع أفضل لقطات Chaos وتوثقها باحتراف؟",
        "en": "How to capture the best Chaos clips and record them like a pro"
      },
      "excerpt": {
        "ar": "تُعتبر لقطات Chaos من أكثر أنواع المحتوى انتشاراً بين محبي ألعاب العالم المفتوح، خصوصاً عندما تتحول لحظة عادية داخل اللعبة إلى فوضى غير متوقعة.",
        "en": "Chaos clips are one of the most popular kinds of content among open-world fans, especially when an ordinary moment turns into unexpected chaos."
      },
      "body": {
        "ar": [
          "تُعتبر لقطات Chaos من أكثر أنواع المحتوى انتشاراً بين محبي ألعاب العالم المفتوح، خصوصاً عندما تتحول لحظة عادية داخل اللعبة إلى فوضى غير متوقعة مليئة بالمطاردات والانفجارات والمواقف الكوميدية.",
          "لكن الحصول على مقطع ممتع لا يعتمد فقط على حدوث شيء غريب داخل اللعبة، بل يحتاج إلى اختيار اللحظة المناسبة وتسجيلها بطريقة تجعل المشاهد يعيش التجربة معك.",
          "1. اختر اللحظة المناسبة",
          "ليس كل موقف يستحق التسجيل. حاول التركيز على الأحداث التي تحتوي على عنصر المفاجأة، مثل مطاردة غير متوقعة، أو تصادم مضحك، أو سلسلة من الأحداث التي تتصاعد بسرعة.",
          "2. اهتم بزاوية التصوير",
          "زاوية الكاميرا قد تغير شكل المقطع بالكامل. حاول استخدام زوايا واضحة تظهر الحدث دون إخفاء التفاصيل المهمة، واجعل حركة الكاميرا مناسبة لسرعة الأحداث.",
          "3. لا تطل المقطع دون داعٍ",
          "المقاطع القصيرة ذات الإيقاع السريع غالباً ما تكون أكثر جاذبية. ابدأ بلحظة تشد الانتباه، ثم اعرض الحدث الأساسي، وأنهِ الفيديو بأفضل لحظة ممكنة.",
          "4. استخدم المؤثرات الصوتية بحكمة",
          "الأصوات المناسبة يمكن أن تجعل الموقف الكوميدي أكثر إضحاكاً والمطاردة أكثر حماساً. لكن تجنب المبالغة في المؤثرات حتى لا تشتت المشاهد عن الحدث نفسه.",
          "5. احتفظ بأفضل اللحظات",
          "قد تسجل عشرات المقاطع، لكن القليل منها فقط يستحق النشر. راجع التسجيلات واختر اللحظات التي تحمل مفاجأة أو ضحكة أو مشهداً يستحق إعادة المشاهدة.",
          "ما الذي يجعل مقطع Chaos ناجحاً؟",
          "هناك ثلاثة عناصر أساسية:",
          "- المفاجأة: حدوث شيء لم يكن المشاهد يتوقعه.",
          "- الإيقاع: انتقال سريع ومنظم بين الأحداث.",
          "- النهاية: لقطة قوية تجعل المشاهد يتذكر الفيديو.",
          "الخلاصة",
          "صناعة محتوى Chaos ممتع لا تحتاج دائماً إلى مهارات احترافية، بل تحتاج إلى عين تلاحظ اللحظات المميزة وقدرة على تقديمها بشكل جذاب.",
          "في ZAYRO CLIPS نؤمن أن أكثر اللحظات إثارة قد تحدث في ثانية واحدة، ولهذا نبحث دائماً عن أفضل اللقطات التي تستحق المشاهدة!"
        ],
        "en": [
          "Chaos clips are one of the most popular kinds of content among open-world fans, especially when an ordinary moment inside the game turns into unexpected chaos full of chases, explosions and comedy.",
          "But getting a clip that works does not depend only on something strange happening in the game. It needs the right moment, recorded in a way that lets the viewer live the experience with you.",
          "1. Pick the right moment",
          "Not every situation is worth recording. Focus on events with a surprise in them: an unexpected chase, a funny collision, or a chain of events that escalates fast.",
          "2. Care about the camera angle",
          "The camera angle can change the whole clip. Use clear angles that show the action without hiding the important details, and match the camera movement to how fast things are happening.",
          "3. Do not drag the clip out for no reason",
          "Short, fast-paced clips are usually more appealing. Open on a moment that grabs attention, show the main event, and end on the best moment you have.",
          "4. Use sound effects wisely",
          "The right sounds can make a comedy moment funnier and a chase more intense. But avoid overdoing the effects so you do not pull the viewer away from the action itself.",
          "5. Keep only the best moments",
          "You might record dozens of clips, but only a few deserve to be posted. Review your recordings and pick the ones with a surprise, a laugh, or a scene worth watching twice.",
          "What makes a Chaos clip work?",
          "There are three core elements:",
          "- Surprise: something happens that the viewer did not expect.",
          "- Pace: a quick, organised move from one event to the next.",
          "- Ending: a strong final shot that makes the viewer remember the video.",
          "The takeaway",
          "Making fun Chaos content does not always need pro skills. It needs an eye for the moments that stand out and the ability to present them in a way that pulls people in.",
          "At ZAYRO CLIPS we believe the most exciting moments can happen in a single second, which is why we are always looking for the best clips worth watching!"
        ]
      }
    },
    {
      "tag": "FORTNITE",
      "title": {
        "ar": "5 لحظات Clutch تغيّر مجرى الجيم في ثوانٍ",
        "en": "5 Clutch moments that turn a match around in seconds"
      },
      "excerpt": {
        "ar": "في عالم الألعاب التنافسية، هناك لحظات لا تُنسى، لحظات يكون فيها الفوز قريباً من الضياع، ثم يحدث شيء غير متوقع يقلب نتيجة المباراة بالكامل.",
        "en": "In competitive gaming there are unforgettable moments, moments when a win is close to slipping away and then something unexpected flips the whole match."
      },
      "body": {
        "ar": [
          "في عالم الألعاب التنافسية، هناك لحظات لا تُنسى، لحظات يكون فيها الفوز قريباً من الضياع، ثم يحدث شيء غير متوقع يقلب نتيجة المباراة بالكامل.",
          "هذا ما يُعرف باسم Clutch، وهي اللحظة التي ينجح فيها اللاعب في تنفيذ حركة حاسمة تحت ضغط كبير، ليحول موقفاً صعباً إلى انتصار مذهل.",
          "وفي Fortnite تحديداً، يمكن أن تحدث هذه اللحظات خلال ثوانٍ قليلة!",
          "1. الفوز عندما تكون آخر لاعب",
          "تخيل أنك تواجه فريقاً كاملاً بينما أنت اللاعب الوحيد المتبقي. كل قرار تتخذه قد يحدد مصير المباراة. الفوز في هذا الموقف يُعتبر من أكثر لحظات Clutch إثارة.",
          "2. إصابة حاسمة في اللحظة الأخيرة",
          "أحياناً تكون المواجهة على وشك الانتهاء، ويحتاج اللاعب إلى إصابة واحدة فقط لتحقيق الفوز. الدقة وسرعة رد الفعل هنا تصنعان الفرق.",
          "3. العودة بعد خسارة شبه مؤكدة",
          "من أجمل اللحظات عندما يعتقد الجميع أن المباراة انتهت، ثم ينجح اللاعب في العودة بطريقة غير متوقعة ويقلب النتيجة لصالحه.",
          "4. الخطة غير المتوقعة",
          "ليس الفوز دائماً مرتبطاً بسرعة التصويب. أحياناً تكون الخدعة الذكية أو الحركة غير التقليدية كافية لمفاجأة الخصم وتحقيق انتصار مذهل.",
          "5. الفوز وسط الفوضى",
          "قد تتحول نهاية المباراة إلى مشهد مليء بالانفجارات والتحركات السريعة والقرارات العشوائية. وفي وسط كل هذه الفوضى، ينجح لاعب واحد في حسم المواجهة.",
          "لماذا نحب مشاهدة لحظات Clutch؟",
          "لأنها تجمع بين التوتر والمفاجأة والمهارة. المشاهد لا يعرف ما سيحدث في الثانية التالية، وهذا ما يجعل هذه المقاطع ممتعة وقابلة لإعادة المشاهدة والمشاركة.",
          "كما أن لحظات Clutch تثبت أن نتيجة المباراة لا تكون محسومة حتى اللحظة الأخيرة.",
          "الخلاصة",
          "سواء كنت لاعب Fortnite محترفاً أو مجرد شخص يحب مشاهدة اللحظات الحماسية، فإن لقطات Clutch تقدم تجربة مليئة بالإثارة.",
          "تابع ZAYRO CLIPS لمشاهدة أقوى اللحظات الحاسمة، والانتصارات المستحيلة، واللقطات التي تقلب مجرى اللعب في ثوانٍ!"
        ],
        "en": [
          "In competitive gaming there are unforgettable moments, moments when a win is close to slipping away and then something unexpected flips the whole match.",
          "That is what we call a Clutch: the moment a player pulls off a decisive move under heavy pressure and turns a bad situation into an amazing win.",
          "In Fortnite especially, these moments can happen in just a few seconds.",
          "1. Winning as the last player standing",
          "Imagine facing a full squad while you are the only player left. Every decision can decide the match. Winning from there is one of the most exciting clutch moments there is.",
          "2. A decisive hit at the last second",
          "Sometimes the fight is almost over and a player needs one hit to win. Accuracy and reaction speed make the difference.",
          "3. Coming back from a near-certain loss",
          "Some of the best moments are when everyone thinks the match is over, then a player comes back in an unexpected way and flips the result.",
          "4. The plan nobody expected",
          "Winning is not always about aim speed. Sometimes a smart trick or an unusual move is enough to surprise the opponent and take an amazing win.",
          "5. Winning in the middle of chaos",
          "The end of a match can turn into a scene full of explosions, fast movement and random decisions. And in the middle of all that chaos, one player closes it out.",
          "Why do we love watching clutch moments?",
          "Because they combine tension, surprise and skill. The viewer does not know what happens in the next second, and that is what makes these clips fun to watch, rewatch and share.",
          "Clutch moments also prove that a match is never decided until the last moment.",
          "The takeaway",
          "Whether you are a pro Fortnite player or someone who just loves watching big moments, clutch clips are a thrilling experience.",
          "Follow ZAYRO CLIPS for the strongest decisive moments, impossible wins, and the clips that flip a game in seconds!"
        ]
      }
    },
    {
      "tag": "FORTNITE",
      "title": {
        "ar": "لماذا نضحك على أخطاء البناء والقفز أكثر من الانتصارات النظيفة؟",
        "en": "Why we laugh at building and jump fails more than clean wins"
      },
      "excerpt": {
        "ar": "في عالم الألعاب، ليس الفوز دائماً هو أكثر شيء يجعلنا نستمتع. أحياناً تكون أكثر اللحظات التي نتذكرها هي الأخطاء العفوية والمواقف المضحكة التي تحدث دون أي تخطيط.",
        "en": "In gaming, winning is not always the thing we enjoy most. Sometimes the moments we remember are the accidental mistakes and funny situations nobody planned."
      },
      "body": {
        "ar": [
          "في عالم الألعاب، ليس الفوز دائماً هو أكثر شيء يجعلنا نستمتع. أحياناً تكون أكثر اللحظات التي نتذكرها هي الأخطاء العفوية والمواقف المضحكة التي تحدث دون أي تخطيط.",
          "ولعل Fortnite واحدة من أفضل الألعاب التي تقدم هذا النوع من اللحظات، خصوصاً بسبب نظام البناء والحركة السريعة الذي قد يحول موقفاً عادياً إلى مشهد كوميدي في ثوانٍ.",
          "الأخطاء العفوية تصنع ذكريات لا تُنسى",
          "تخيل لاعباً يحاول بناء برج ضخم للوصول إلى مكان مرتفع، لكنه يخطئ في وضع قطعة واحدة ويسقط من أعلى البناء! أو لاعباً يحاول الهروب من خصمه بالقفز، لكنه ينتهي بالسقوط في مكان لم يتوقعه.",
          "هذه المواقف قد تكون بسيطة، لكنها غالباً ما تكون أكثر إضحاكاً من مواجهة انتهت بفوز تقليدي.",
          "لماذا نحب هذه اللحظات؟",
          "هناك عدة أسباب تجعل الأخطاء المضحكة جذابة للمشاهدين:",
          "1. المفاجأة: الموقف يحدث بطريقة غير متوقعة تماماً.",
          "2. العفوية: لا يبدو المشهد مصطنعاً أو مخططاً له.",
          "3. سهولة المشاركة: يستطيع أي لاعب فهم الموقف والضحك عليه.",
          "4. التشابه مع تجاربنا: معظم اللاعبين مروا بمواقف مشابهة أثناء اللعب.",
          "5. إعادة المشاهدة: بعض الأخطاء تصبح أكثر إضحاكاً عندما نشاهدها مرة ثانية.",
          "الأخطاء جزء من متعة الألعاب",
          "لا يجب أن تكون لاعباً محترفاً حتى تصنع محتوى ممتعاً. أحياناً يكون الخطأ البسيط هو أفضل لقطة يمكنك تسجيلها.",
          "قد تخسر المباراة بسبب قفزة خاطئة، أو تفشل في تنفيذ خطة كنت تجهز لها منذ بداية الجولة، لكن هذه اللحظات قد تتحول إلى مقاطع تحقق تفاعلاً كبيراً بين اللاعبين.",
          "والأجمل أن هذه المواقف تجعل مجتمع الألعاب أكثر قرباً من بعضه، لأن الجميع يعرف أن الخطأ جزء طبيعي من التجربة.",
          "هل الفوز أهم من الضحك؟",
          "بالتأكيد الفوز شعور رائع، لكن المتعة الحقيقية في الألعاب لا تتوقف عند تحقيق الانتصارات. فاللحظات العشوائية والمواقف الكوميدية تضيف روحاً مختلفة للتجربة وتجعل كل مباراة تحمل قصة جديدة.",
          "الخلاصة",
          "في المرة القادمة التي تخطئ فيها أثناء البناء أو تسقط بسبب قفزة غير محسوبة، لا تتسرع في إغلاق اللعبة!",
          "ربما تكون قد صنعت للتو أفضل لقطة كوميدية تستحق المشاركة.",
          "تابع ZAYRO CLIPS لأفضل لحظات الألعاب، من الانتصارات المستحيلة إلى أكثر الأخطاء والمواقف المضحكة التي لا يمكن توقعها!"
        ],
        "en": [
          "In gaming, winning is not always the thing we enjoy most. Sometimes the moments we remember are the accidental mistakes and funny situations nobody planned.",
          "Fortnite may be one of the best games for this kind of moment, especially with its building and fast movement, which can turn an ordinary situation into comedy in seconds.",
          "Accidents make memories you do not forget",
          "Picture a player building a huge tower to reach a high spot, missing one piece and falling from the top. Or a player trying to escape an opponent with a jump and landing somewhere completely unexpected.",
          "These situations can be simple, but they are often funnier than a fight that ends in a normal win.",
          "Why do we love these moments?",
          "There are several reasons funny mistakes appeal to viewers:",
          "1. Surprise: it happens in a way nobody expects.",
          "2. Spontaneity: the scene does not look staged or planned.",
          "3. Easy to share: any player can understand it and laugh.",
          "4. It feels familiar: most players have been in the same spot.",
          "5. Rewatch value: some fails get funnier the second time you see them.",
          "Mistakes are part of the fun",
          "You do not have to be a pro to make content people enjoy. Sometimes a simple mistake is the best clip you can record.",
          "You might lose a match because of a bad jump, or fail a plan you had set up since the start of the round, but those moments can turn into clips that get real engagement.",
          "The best part is that these moments bring the gaming community closer, because everyone knows a mistake is a normal part of the experience.",
          "Is winning more important than laughing?",
          "Winning feels great, of course, but the real fun in games does not stop at victories. Random moments and comedy add a different spirit and give every match a new story.",
          "The takeaway",
          "Next time you mess up a build or fall from a jump you did not plan, do not rush to close the game!",
          "You may have just made the funniest clip worth sharing.",
          "Follow ZAYRO CLIPS for the best gaming moments, from impossible wins to the funniest fails you cannot predict!"
        ]
      }
    }
  ],
  games: ["GTA VI","Fortnite","AI Video","Minecraft"],
  pollOptions:["GTA VI","Fortnite","AI Video","Other Games"],
  community: {
    /* Google Apps Script web app bound to the owner's Sheet. Empty = not connected yet. */
    endpoint: "https://script.google.com/macros/s/AKfycby0pEmvgtfy1zeR7dncbqSOedYTz8kUiiaBaC5eQUtHQSWRTa5Yw19eFM4fjlhDS59h/exec",
    commentsForm: "https://docs.google.com/forms/d/e/1FAIpQLScGnVnSrehPk0uhYrN1Oq81C-9L_eFA9Yg-odg3qja_08YJ-w/viewform?embedded=true",
    commentsSheet: "https://docs.google.com/spreadsheets/d/1hf1j-RuEwbwEuqIGnEzsPAWzR4gbR_fpbDcBvQYvjWk/edit",
    suggestForm: "https://docs.google.com/forms/d/e/1FAIpQLScGnVnSrehPk0uhYrN1Oq81C-9L_eFA9Yg-odg3qja_08YJ-w/viewform?embedded=true",
    weeklyPoll:{id:"2026-w49",options:["GTA VI police chases","Fortnite clutch endings","AI-made cinematics","Minecraft builds"]},poll: { question: "What should Zayro play next?", options: ["GTA VI","Fortnite","AI Video","Other"] }
  }
};
