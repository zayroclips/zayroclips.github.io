/* ZAYRO CLIPS 3.0 — public site configuration.
   Never commit private credentials. YouTube API keys are public browser keys:
   restrict them by HTTP referrer and YouTube Data API v3 in Google Cloud. */
window.ZAYRO_CONFIG = {
  channel: {
    id: "UCbkBJHqhKCcBPc6uUTTG1fA",
    handle: "@zayroclips-w5o",
    youtube: "https://youtube.com/@zayroclips-w5o?sub_confirmation=1",
    tiktok: "https://www.tiktok.com/@zayro.clips1",
    instagram: "https://www.instagram.com/zayroclips1/",
    x: "https://x.com/ZayroClips1",
    apiKey: "AIzaSyAbaJvPATFV2CbsUu48vKtPCkDIkAr6E1s", // Referrer-restricted YouTube Data API v3 key (https://zayroclips.github.io/* and https://zayroclips.pages.dev/*).
    /* Videos the hero must never feature, even when they are the newest.
       Add an id here when its cover is wrong; fix the cover on YouTube too,
       because this list hides the symptom, not the cause. */
    heroSkip: ["NR32h11gl7c"],
    statsFallback: { subscribers: 6, views: 13011, videos: 66, asOf: "2026-12-21T09:51:22.782Z" },
    maxVideos: 50
  },

  /* Playlists on the channel, in the order they are shown on the site.
     Counts and covers are read live from the YouTube Data API on every page
     load; these numbers are only the fallback for when the API cannot be reached. */
  playlists: [
    { id: "PLGBPGmx6uZwc", name: "GAME PLAN", descKey: "plDescGamePlan", desc: "The GAME PLAN series: the rules to know before a big moment in a game, one plan at a time.", fallback: { count: 1, thumb: "https://i.ytimg.com/vi/40AzwJK4rGs/maxresdefault.jpg" } },
    { id: "PLBSUxIbWbE28", name: "Fortnite", descKey: "plDescFortnite", desc: "Featured Fortnite clips and guides, from the drop to the win.", fallback: { count: 1, thumb: "https://i.ytimg.com/vi/LD427o0Z5Ag/maxresdefault.jpg" } },
    { id: "PLAIJytfvoeQg", name: "AI Scenes", descKey: "plDescAi", desc: "AI-generated illustrative scenes inspired by the games, not captured footage.", fallback: { count: 1, thumb: "https://i.ytimg.com/vi/cKNuy3MdQqQ/maxresdefault.jpg" } },
    { id: "PLUS6CCyV-k2o", name: "GTA 6 – The Ultimate Guide", descKey: "plDescGtaGuide", desc: "The full GTA VI walkthrough, mission by mission.", fallback: { count: 30, thumb: "https://i.ytimg.com/vi/I1neQoJojNc/maxresdefault.jpg" } },
    { id: "PLMeJ5HhOiWdY", name: "Fortnite – The Ultimate Guide", descKey: "plDescFortniteGuide", desc: "Fortnite guides: the mistakes to avoid and the tips that keep you alive.", fallback: { count: 10, thumb: "https://i.ytimg.com/vi/GUHhLx_bqjM/maxresdefault.jpg" } },
    { id: "PLTBbxIwfdTgc", name: "Minecraft – The Ultimate Guide", descKey: "plDescMinecraftGuide", desc: "Minecraft guides: builds, redstone and the plans that go wrong in the best way.", fallback: { count: 0, thumb: "" } }
  ],
  /* These are your known uploads and remain visible if the API is not configured. */
  /* One source for every platform: its name, handle, link, icons and the
     translation key for its follow label. The header strip, the social cards,
     the accounts page and the contact page all read this map, so a platform's
     icon and label are defined once and never guessed per list. */
  platforms: {
    youtube: {
      name: "YouTube", handle: "@zayroclips-w5o", url: "https://youtube.com/@zayroclips-w5o?sub_confirmation=1",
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
        ar:"GTA VI: واحدة من أكتر ألعاب العالم المفتوح اللي الكل مستنيها",
        es:"GTA VI: una de las aventuras de mundo abierto más esperadas",
        pt:"GTA VI: uma das aventuras de mundo aberto mais aguardadas",
        de:"GTA VI: Eines der meist erwarteten Open-World-Abenteuer"
      },
      excerpt:{
        en:"A look at Vice City, Leonida and the details that make Rockstar's next chapter so intriguing.",
        ar:"نظرة على فايس سيتي وليونيدا والتفاصيل اللي بتخلي الجزء الجديد من Rockstar مشوق كده.",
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
          "Grand Theft Auto VI بيرجع اللاعبين تاني لفايس سيتي، في ولاية ليونيدا الخيالية. المكان مستوحي من فلوريدا وبيدي السلسلة خلفية حديثة مليانة حركة.",
          "القصة بتتابع Lucia وJason. شراكتهما وقراراتهما وطموحهما في عالم الجريمة هما قلب المغامرة الجديدة.",
          "الجذب مش بس في حجم الخريطة. اللاعبين كمان مستنيين تفاصيل أكتر في العالم، وأماكن فيها حياة، وشخصيات تفتكرها، واللحظات اللي مش بتتوقعها اللي بتخلي ألعاب العالم المفتوح ممتعة.",
          "في ZAYRO CLIPS هنغطي أهم التريلرات وتفاصيل الجيم بلاي ولحظات المجتمع في GTA VI وغيرها من الألعاب."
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
        "ar": "أغرب التفاصيل اللي ممكن تفوتك في شوارع Vice City",
        "en": "The strangest details you might miss on the streets of Vice City"
      },
      "excerpt": {
        "ar": "عالم GTA VI مش بس مدينة كبيرة مليانة عمارات وعربيات وشوارع، ده عالم افتراضي مليان تفاصيل صغيرة بتخلي كل لحظة جواه مختلفة.",
        "en": "GTA VI is not just a big city full of buildings, cars and streets. It is a virtual world packed with small details that make every moment different."
      },
      "body": {
        "ar": [
          "GTA VI مش بس مدينة كبيرة مليانة عمارات وعربيات وشوارع. ده عالم افتراضي مليان تفاصيل صغيرة بتخلي كل لحظة جواه مختلفة. فايس سيتي اللي الكل مستنيها بتوعد بتجربة غنية ومليانة تفاصيل، المتعة فيها مش بس في إنك تخلص مهمات أو تسوق، لكن في إنك تستكشف الحياة اليومية وتشوف الشخصيات حواليك بتتصرف إزاي.",
          "من الحاجات اللي بتخلي ألعاب العالم المفتوح ممتعة هي المواقف العشوائية اللي بتحصل من غير أي تخطيط. ممكن تشوف شخصيات بتتفاعل مع بعض بشكل غريب، أو تلقط مشهد مضحك في الشارع، أو تلاحظ حركة غريبة من واحد ماشي وإنت سايق.",
          "تفاصيل صغيرة بتعمل تجربة كبيرة",
          "فيه كام حاجة تستاهل تركز عليها وإنت بتستكشف فايس سيتي:",
          "1. تصرفات الشخصيات: المارة بيتفاعلوا إزاي مع الأحداث والمواقف حواليهم.",
          "2. الحياة اليومية: الأنشطة المختلفة اللي بتخلي المدينة حاسة إنها عايشة.",
          "3. المواقف العشوائية: أحداث مش متوقعة ممكن تتحول للحظات مضحكة أو مشوقة.",
          "4. البيئة: الشوارع والشواطئ والمحلات والأماكن اللي بتدي المدينة طابعها.",
          "5. تفاصيل سينمائية: انعكاس الضوء، حركة المرور، وإزاي الجو بيتغير على مدار اليوم.",
          "ليه التفاصيل دي تستاهل الانتباه؟",
          "لأن أحسن لحظات الجيمنج مش دايماً جزء من القصة الأساسية. ساعات أكتر اللحظات متعة هي اللي بتحصل بالصدفة، اللي بتخلي اللاعب يضحك أو يتنفس بعمق أو يعيد المقطع أكتر من مرة.",
          "وهنا بييجي دور إنك تسجل اللحظات دي وتشاركها مع مجتمع الجيمنج. ثانية واحدة من موقف عشوائي ممكن تبقى أمتع من مهمة كاملة.",
          "الخلاصة",
          "ماتستعجلش في المهمات أول ما تدخل فايس سيتي. استكشف الشوارع، وشوف الشخصيات، ودوّر على التفاصيل اللي ناس تانية ممكن تفوتها.",
          "وماتنساش تتابع Replays على ZAYRO CLIPS عشان تشوف أغرب وأمتع لحظات الجيمنج!"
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
        "ar": "إزاي تعمل أحسن لقطات الفوضى وتسجلها زي المحترفين؟",
        "en": "How to capture the best Chaos clips and record them like a pro"
      },
      "excerpt": {
        "ar": "لقطات Chaos من أكتر أنواع المحتوى المحبوبة عند محبي ألعاب العالم المفتوح، خصوصاً لما لحظة عادية جوه اللعبة تتحول لفوضى غير متوقعة.",
        "en": "Chaos clips are one of the most popular kinds of content among open-world fans, especially when an ordinary moment turns into unexpected chaos."
      },
      "body": {
        "ar": [
          "لقطات Chaos من أكتر أنواع المحتوى المحبوبة عند محبي ألعاب العالم المفتوح، خصوصاً لما لحظة عادية جوه اللعبة تتحول لفوضى غير متوقعة مليانة مطاردات وانفجارات وكوميديا.",
          "بس إنك تطلع مقطع ناجح مش معتمد بس على إن يحصل حاجة غريبة في اللعبة. محتاج اللحظة الصح، ومسجلها بطريقة تخلي المشاهد يعيش التجربة معاك.",
          "1. اختار اللحظة الصح",
          "مش كل موقف يستاهل التسجيل. ركز على الأحداث اللي فيها مفاجأة: مطاردة غير متوقعة، تصادم مضحك، أو سلسلة أحداث بتتصاعد بسرعة.",
          "2. اهتم بزاوية الكاميرا",
          "زاوية الكاميرا ممكن تغير المقطع كله. استخدم زوايا واضحة بتوري الأكشن من غير ما تخبي التفاصيل المهمة، وطابق حركة الكاميرا مع سرعة اللي بيحصل.",
          "3. ماتطوّلش المقطع من غير داعي",
          "المقاطع القصيرة السريعة عادةً بتبقى أجذب. ابدأ بلحظة تشد الانتباه، ووري الحدث الأساسي، واقفل على أحسن لحظة عندك.",
          "4. استخدم المؤثرات الصوتية بحكمة",
          "الأصوات الصح بتخلي الموقف الكوميدي أضحك والمطاردة أشد. بس بلاش تزوّد المؤثرات لدرجة تبعد المشاهد عن الأكشن نفسه.",
          "5. سيب بس أحسن اللحظات",
          "ممكن تسجل عشرات المقاطع، بس شوية منهم بس يستاهلوا ينزلوا. راجع تسجيلاتك واختار اللي فيها مفاجأة أو ضحكة أو مشهد يستاهل يتشاف مرتين.",
          "إيه اللي بيخلي مقطع Chaos ناجح؟",
          "فيه تلات عناصر أساسية:",
          "- المفاجأة: بيحصل حاجة المشاهد مكانش متوقعها.",
          "- الإيقاع: انتقال سريع ومنظم من حدث للتاني.",
          "- النهاية: لقطة أخيرة قوية تخلي المشاهد يفتكر الفيديو.",
          "الخلاصة",
          "عمل محتوى Chaos ممتع مش دايماً محتاج مهارات احتراف. محتاج عين تلقط اللحظات اللي بتتميز، وقدرة تعرضها بطريقة تشد الناس.",
          "في ZAYRO CLIPS إحنا شايفين إن أمتع اللحظات ممكن تحصل في ثانية واحدة، وعشان كده دايماً بندور على أحسن المقاطع اللي تستاهل تتفرج عليها!"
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
        "ar": "5 لحظات Clutch بتقلب الماتش في ثواني",
        "en": "5 Clutch moments that turn a match around in seconds"
      },
      "excerpt": {
        "ar": "في الجيمنج التنافسي فيه لحظات مبتتنسيش، الفوز فيها قريب يضيع وبعدها حاجة غير متوقعة تقلب الماتش كله.",
        "en": "In competitive gaming there are unforgettable moments, moments when a win is close to slipping away and then something unexpected flips the whole match."
      },
      "body": {
        "ar": [
          "في الجيمنج التنافسي فيه لحظات مبتتنسيش، لحظات الفوز فيها قريب يضيع وبعدها يحصل حاجة غير متوقعة تقلب الماتش كله.",
          "ده اللي بنسميه Clutch: اللحظة اللي اللاعب فيها بيعمل حركة حاسمة تحت ضغط كبير ويحوّل موقف وحش لانتصار جامد.",
          "وفي Fortnite بالأخص، اللحظات دي ممكن تحصل في كام ثانية.",
          "1. تفوز وإنت آخر واحد",
          "تخيل إنك قدام سكواد كامل وإنت اللاعب الوحيد اللي فاضل. كل قرار ممكن يحدد الماتش. الفوز من هنا من أمتع لحظات الكلاتش اللي موجودة.",
          "2. إصابة حاسمة في آخر ثانية",
          "ساعات الفايت بتبقى خلصت واللاعب محتاج إصابة واحدة يفوز. الدقة وسرعة رد الفعل هما اللي بيفرقوا.",
          "3. رجوع بعد خسارة شبه مؤكدة",
          "من أحسن اللحظات لما الكل يفتكر الماتش خلص، وبعدها اللاعب يرجع بطريقة غير متوقعة ويقلب النتيجة.",
          "4. الخطة اللي محدش كان متوقعها",
          "الفوز مش دايماً عن سرعة التصويب. ساعات خدعة ذكية أو حركة غريبة كفاية تفاجئ الخصم وتاخد انتصار جامد.",
          "5. الفوز وسط الفوضى",
          "آخر الماتش ممكن يبقى مشهد مليان انفجارات وحركة سريعة وقرارات عشوائية. وفي وسط الفوضى دي كلها، لاعب واحد يقفلها.",
          "ليه بنحب نتفرج على لحظات الكلاتش؟",
          "لأنها بتجمع التوتر والمفاجأة والمهارة. المشاهد مش عارف إيه اللي هيحصل في الثانية الجاية، وده اللي بيخلي المقاطع دي ممتعة تتفرج عليها وتعيدها وتشاركها.",
          "ولحظات الكلاتش كمان بتثبت إن الماتش مبيتحسمش غير في آخر لحظة.",
          "الخلاصة",
          "سواء إنت لاعب Fortnite محترف أو واحد بيحب يتفرج على اللحظات الكبيرة، مقاطع الكلاتش تجربة مشوقة.",
          "تابع ZAYRO CLIPS عشان تشوف أقوى لحظات الحسم، والانتصارات المستحيلة، والمقاطع اللي بتقلب اللعبة في ثواني!"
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
        "ar": "ليه بنضحك على أخطاء البناء والقفز أكتر من الانتصارات النضيفة؟",
        "en": "Why we laugh at building and jump fails more than clean wins"
      },
      "excerpt": {
        "ar": "في الجيمنج الفوز مش دايماً أكتر حاجة بنستمتع بيها. ساعات اللحظات اللي بنفتكرها هي الأخطاء العفوية والمواقف المضحكة.",
        "en": "In gaming, winning is not always the thing we enjoy most. Sometimes the moments we remember are the accidental mistakes and funny situations nobody planned."
      },
      "body": {
        "ar": [
          "في الجيمنج، الفوز مش دايماً أكتر حاجة بنستمتع بيها. ساعات اللحظات اللي بنفتكرها هي الأخطاء العفوية والمواقف المضحكة اللي محدش خطط لها.",
          "وFortnite ممكن تبقى من أحسن الألعاب للحظات دي، خصوصاً بنظام البناء والحركة السريعة اللي بيحول موقف عادي لكوميديا في ثواني.",
          "الأخطاء بتعمل ذكريات مبتتنسيش",
          "تخيل لاعب بيبني برج ضخم عشان يوصل لمكان عالي، وبعدين يغلط في قطعة واحدة ويقع من فوق. أو لاعب بيحاول يهرب من خصمه بقفزة وينزل في مكان مكانش متوقعه خالص.",
          "المواقف دي ممكن تبقى بسيطة، بس غالباً بتطلع أضحك من فايت خلص بفوز عادي.",
          "ليه بنحب اللحظات دي؟",
          "فيه كام سبب بيخلي الأخطاء المضحكة تجذب المشاهدين:",
          "1. المفاجأة: بتحصل بطريقة محدش متوقعها.",
          "2. العفوية: المشهد مش شكله متظبط ولا متخطط.",
          "3. سهولة المشاركة: أي لاعب يفهمه ويضحك عليه.",
          "4. حاسة إنها مألوفة: معظم اللاعبين عدّوا في نفس الموقف.",
          "5. قيمة الإعادة: بعض الفيلات بتطلع أضحك تاني لما تشوفها.",
          "الأخطاء جزء من المتعة",
          "مش لازم تبقى محترف عشان تعمل محتوى الناس تحبه. ساعات خطأ بسيط يكون أحسن مقطع تسجله.",
          "ممكن تخسر ماتش بسبب قفزة وحشة، أو خطة فشلت بعد ما كنت مجهزها من أول الراوند، بس اللحظات دي ممكن تتحول لمقاطع بتجيب تفاعل حقيقي.",
          "وأحلى حاجة إن اللحظات دي بتقرب مجتمع الجيمنج، لأن الكل عارف إن الغلط جزء طبيعي من التجربة.",
          "الفوز أهم من الضحك؟",
          "الفوز حلو طبعاً، بس المتعة الحقيقية في الألعاب مبتوقفش عند الانتصارات. اللحظات العشوائية والكوميديا بتضيف روح تانية وبتدي كل ماتش حكاية جديدة.",
          "الخلاصة",
          "المرة الجاية لو بوّظت بناء أو وقعت من قفزة مكانش لها لازمة، ماتستعجلش تقفل اللعبة!",
          "ممكن تكون لسه عامل أضحك مقطع يستاهل المشاركة.",
          "تابع ZAYRO CLIPS عشان أحسن لحظات الجيمنج، من الانتصارات المستحيلة لأضحك فيلات مش ممكن تتوقعها!"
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
    endpoint: "/api",
    /* التعليقات بتظهر لما الـKV يتربط على كلاود فلير. لغاية ساعتها الفورم مخفى —
       زائر بيكتب تعليق ومايقدرش يبعته أسوأ من قسم مش ظاهر. */
    commentsLive: false,
    /* 20 Dec 2026: the votes/comments deployment disappeared (404) and is being
       rebuilt. While pollsLive is false the poll blocks are hidden, so a visitor
       never meets a poll that cannot record an answer. */
    pollsLive: false,
    /* Same deployment: the contact form and the idea box are hidden while it is down. */
    formsLive: false,
    weeklyPoll:{id:"2026-w51",options:["GTA VI: endings & secrets","GTA VI: money routes","Fortnite: aim drills","Fortnite: late-game fights"]},poll: { question: "What should Zayro play next?", options: ["GTA VI","Fortnite","AI Video","Other"] }
  }
};
