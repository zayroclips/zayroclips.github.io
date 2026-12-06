(() => {
  "use strict";
  const cfg = window.ZAYRO_CONFIG || {};
  const channel = cfg.channel || {};
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const langs = {
    en:{navFeatured:"Featured",navClips:"Clips",navBlog:"Blog",navGames:"Games",navCommunity:"Community",navAbout:"About",kicker:"THE NEXT LEVEL OF GAMING MOMENTS",welcome:"WELCOME TO THE ZAYRO UNIVERSE",heroA:"PLAY LOUD.",heroB:"LIVE WILD.",heroCopy:"The wildest missions, funniest fails and insane clutch moments — all in one place.",explore:"EXPLORE THE CLIPS ↘"},
    ar:{navFeatured:"المميز",navClips:"المقاطع",navBlog:"المدونة",navGames:"الألعاب",navCommunity:"المجتمع",navAbout:"عن القناة",kicker:"المستوى التالي من لحظات الألعاب",welcome:"أهلاً بك في عالم ZAYRO",heroA:"العب بقوة.",heroB:"وعِش اللحظة.",heroCopy:"أقوى المهمات وأطرف المواقف واللقطات الحاسمة — كلها في مكان واحد.",explore:"اكتشف المقاطع ↘"},
    es:{navFeatured:"Destacado",navClips:"Clips",navBlog:"Blog",navGames:"Juegos",navCommunity:"Comunidad",navAbout:"Acerca de",kicker:"EL SIGUIENTE NIVEL DE MOMENTOS GAMING",welcome:"BIENVENIDO AL UNIVERSO ZAYRO",heroA:"JUEGA FUERTE.",heroB:"VIVE SALVAJE.",heroCopy:"Misiones increíbles, fails divertidos y jugadas épicas — todo en un solo lugar.",explore:"EXPLORAR CLIPS ↘"},
    pt:{navFeatured:"Destaque",navClips:"Clipes",navBlog:"Blog",navGames:"Jogos",navCommunity:"Comunidade",navAbout:"Sobre",kicker:"O PRÓXIMO NÍVEL DOS MOMENTOS GAMING",welcome:"BEM-VINDO AO UNIVERSO ZAYRO",heroA:"JOGUE FORTE.",heroB:"VIVA INTENSO.",heroCopy:"Missões insanas, fails engraçados e jogadas épicas — tudo em um só lugar.",explore:"EXPLORAR CLIPES ↘"},
    de:{navFeatured:"Highlight",navClips:"Clips",navBlog:"Blog",navGames:"Spiele",navCommunity:"Community",navAbout:"Über uns",kicker:"DAS NÄCHSTE LEVEL DER GAMING-MOMENTE",welcome:"WILLKOMMEN IM ZAYRO-UNIVERSUM",heroA:"SPIEL LAUT.",heroB:"LEB WILD.",heroCopy:"Die wildesten Missionen, lustigsten Fails und verrücktesten Momente – alles an einem Ort.",explore:"CLIPS ENTDECKEN ↘"}
  };

  const extraLangs = {
    hi:{navFeatured:"मुख्य",navClips:"क्लिप्स",navBlog:"ब्लॉग",navGames:"गेम",navCommunity:"समुदाय",navAbout:"हमारे बारे में",kicker:"गेमिंग पलों का अगला स्तर",welcome:"ZAYRO की दुनिया में आपका स्वागत है",heroA:"खेलो ज़ोर से।",heroB:"जियो खुलकर।",heroCopy:"रोमांचक मिशन, मज़ेदार गलतियाँ और शानदार पल — सब एक जगह।",explore:"क्लिप्स देखें ↘"},
    id:{navFeatured:"Unggulan",navClips:"Klip",navBlog:"Blog",navGames:"Game",navCommunity:"Komunitas",navAbout:"Tentang",kicker:"LEVEL BERIKUTNYA DARI MOMEN GAMING",welcome:"SELAMAT DATANG DI DUNIA ZAYRO",heroA:"BERMAIN TOTAL.",heroB:"HIDUPKAN MOMEN.",heroCopy:"Misi seru, kegagalan lucu, dan momen clutch luar biasa — semuanya di satu tempat.",explore:"JELAJAHI KLIP ↘"},
    ja:{navFeatured:"注目",navClips:"クリップ",navBlog:"ブログ",navGames:"ゲーム",navCommunity:"コミュニティ",navAbout:"概要",kicker:"ゲームの瞬間を次のレベルへ",welcome:"ZAYROの世界へようこそ",heroA:"思いきり遊べ。",heroB:"最高の瞬間を。",heroCopy:"熱いミッション、笑える失敗、驚きの逆転劇をすべてここで。",explore:"クリップを見る ↘"},
    fr:{navFeatured:"À la une",navClips:"Clips",navBlog:"Blog",navGames:"Jeux",navCommunity:"Communauté",navAbout:"À propos",kicker:"LE NIVEAU SUPÉRIEUR DES MOMENTS GAMING",welcome:"BIENVENUE DANS L’UNIVERS ZAYRO",heroA:"JOUE À FOND.",heroB:"VIS INTENSÉMENT.",heroCopy:"Missions folles, échecs hilarants et actions décisives — tout au même endroit.",explore:"DÉCOUVRIR LES CLIPS ↘"},
    it:{navFeatured:"In evidenza",navClips:"Clip",navBlog:"Blog",navGames:"Giochi",navCommunity:"Community",navAbout:"Info",kicker:"IL PROSSIMO LIVELLO DEI MOMENTI GAMING",welcome:"BENVENUTO NELL’UNIVERSO ZAYRO",heroA:"GIOCA AL MASSIMO.",heroB:"VIVI SENZA LIMITI.",heroCopy:"Missioni folli, fail esilaranti e momenti decisivi — tutto in un unico posto.",explore:"SCOPRI LE CLIP ↘"}
  };

  let lang = localStorage.getItem("zayro-language") || "en";
  const allLangs = {...langs, ...extraLangs};
  let filter = "recent";
  let allVideos = Array.isArray(cfg.videos) ? cfg.videos.slice() : [];
  let installPrompt = null;

  function setLanguage(next) {
    lang = (allLangs[next] || (window.ZAYRO_I18N && window.ZAYRO_I18N[next])) ? next : "en";
    localStorage.setItem("zayro-language", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $("#languageSelect").value = lang;
    $$("[data-i18n]").forEach(el => { const val = allLangs[lang]?.[el.dataset.i18n]; if (val) el.textContent = val; });
    renderPosts();
  }

  function getVideoId(url="") {
    const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|watch\?v=|embed\/))([\w-]{6,})/);
    return m ? m[1] : "";
  }
  function gameGroup(game="") {
    const g = game.toLowerCase();
    if (g.includes("gta")) return "GTA VI";
    if (g.includes("fortnite")) return "Fortnite";
    return "Other";
  }
  function renderClips() {
    const query = ($("#clipSearch").value || "").trim().toLowerCase();
    let items = allVideos.slice();
    if (query) items = items.filter(v => `${v.title} ${v.game} ${v.type || ""}`.toLowerCase().includes(query));
    else if (filter === "recent") items = items.slice(0, 3);
    else if (filter !== "all") items = items.filter(v => gameGroup(v.game || "") === filter);
    $("#clipGrid").innerHTML = items.map(v => {
      const id = getVideoId(v.url || "");
      const thumb = v.thumbnail || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "");
      return `<button class="clip-card" type="button" data-video="${safe(id)}" data-url="${safe(v.url || "")}">
        <span class="clip-thumb">${thumb ? `<img loading="lazy" src="${safe(thumb)}" alt="" onerror="this.style.opacity='.15'">` : ""}<i class="play">▶</i><small>${safe(v.type || "CLIP")}</small></span>
        <span class="clip-info"><small>${safe(v.game || "GAMING")}</small><strong>${safe(v.title || "Gaming moment")}</strong><span>WATCH MOMENT ↗</span></span>
      </button>`;
    }).join("");
    $("#emptyState").hidden = items.length > 0;
    $("#clipCount").textContent = `${String(items.length).padStart(2,"0")} CLIPS`;
  }
  function openVideo(id, url) {
    if (!id) { if (url) window.open(url, "_blank", "noopener"); return; }
    $("#modalFrame").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="ZAYRO CLIPS video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    $("#videoModal").classList.add("open");
    $("#videoModal").setAttribute("aria-hidden","false");
    document.body.classList.add("locked");
  }
  function closeVideo() {
    $("#videoModal").classList.remove("open");
    $("#videoModal").setAttribute("aria-hidden","true");
    $("#modalFrame").innerHTML = "";
    document.body.classList.remove("locked");
  }

  function renderPosts() {
    const posts = Array.isArray(cfg.posts) ? cfg.posts : [];
    $("#postGrid").innerHTML = posts.map((p,i) => {
      const title = p.title?.[lang] || p.title?.en || "ZAYRO ARTICLE";
      const excerpt = p.excerpt?.[lang] || p.excerpt?.en || "";
      return `<button class="post-card" type="button" data-post="${i}"><small>${safe(p.tag || "ZAYRO BLOG")}</small><h3>${safe(title)}</h3><p>${safe(excerpt)}</p><span>READ ARTICLE ↗</span></button>`;
    }).join("");
  }
  function openPost(i) {
    const p = (cfg.posts || [])[i]; if (!p) return;
    const title = p.title?.[lang] || p.title?.en || "";
    const body = p.body?.[lang] || p.body?.en || [];
    $("#readerContent").innerHTML = `<p class="eyebrow">${safe(p.tag || "ZAYRO BLOG")}</p><h2>${safe(title)}</h2>${body.map(t=>`<p>${safe(t)}</p>`).join("")}`;
    $("#readerModal").classList.add("open");
    $("#readerModal").setAttribute("aria-hidden","false");
    document.body.classList.add("locked");
  }
  function closePost() {
    $("#readerModal").classList.remove("open");
    $("#readerModal").setAttribute("aria-hidden","true");
    document.body.classList.remove("locked");
  }

  async function loadYouTube() {
    if (!channel.apiKey) {
      $("#feedStatus").textContent = "Showing the channel video list saved in config.js. Add a YouTube API key for automatic updates.";
      setStatsFallback();
      return;
    }
    const base = "https://www.googleapis.com/youtube/v3";
    const params = new URLSearchParams({part:"snippet,statistics,contentDetails",forHandle:channel.handle || "@zayroclips-w5o",key:channel.apiKey});
    try {
      const channelRes = await fetch(`${base}/channels?${params}`);
      const channelData = await channelRes.json();
      if (!channelRes.ok || !channelData.items?.length) throw new Error(channelData.error?.message || "Channel lookup failed. Check API key and handle.");
      const ch = channelData.items[0];
      const stats = ch.statistics || {};
      setStat("subscribers", stats.hiddenSubscriberCount ? "Hidden" : stats.subscriberCount);
      setStat("views", stats.viewCount);
      setStat("videos", stats.videoCount);
      $("#statsStatus").textContent = "Public channel statistics loaded from YouTube Data API.";
      $("#updatedAt").textContent = new Date().toLocaleDateString();
      const playlist = ch.contentDetails?.relatedPlaylists?.uploads;
      if (playlist) {
        const vp = new URLSearchParams({part:"snippet,contentDetails",playlistId:playlist,maxResults:String(Math.min(50,channel.maxVideos || 18)),key:channel.apiKey});
        const vr = await fetch(`${base}/playlistItems?${vp}`);
        const vd = await vr.json();
        if (!vr.ok) throw new Error(vd.error?.message || "Video feed request failed.");
        const live = (vd.items || []).map(item => {
          const id = item.contentDetails?.videoId;
          const title = item.snippet?.title || "Gaming video";
          const desc = item.snippet?.description || "";
          const tags = `${title} ${desc}`.toLowerCase();
          const game = tags.includes("fortnite") ? "Fortnite" : tags.includes("gta") ? "GTA VI" : "Other";
          return {title,game,url:`https://www.youtube.com/watch?v=${id}`,thumbnail:item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url,type:"YOUTUBE"};
        }).filter(v=>getVideoId(v.url));
        if (live.length) allVideos = live;
        $("#feedStatus").textContent = live.length ? `Live YouTube feed · ${live.length} recent uploads` : "YouTube returned no public uploads. Showing saved videos.";
      }
      renderClips();
    } catch (err) {
      $("#feedStatus").textContent = `YouTube API unavailable: ${err.message} Showing saved videos instead.`;
      setStatsFallback();
    }
  }
  function setStat(key,value) {
    const el = $(`[data-stat="${key}"]`);
    if (!el || value === undefined || value === null || value === "") return;
    el.textContent = typeof value === "string" && !/^\d+$/.test(value) ? value : Number(value).toLocaleString();
  }
  function setStatsFallback() {
    $("#statsStatus").textContent = "Live stats are not configured. No numbers are fabricated.";
  }

  function initCommunity() {
    const options = cfg.pollOptions || ["GTA VI","Fortnite","Other Games"];
    const saved = localStorage.getItem("zayro-vote");
    $("#pollOptions").innerHTML = options.map(option => `<button type="button" class="poll-option ${saved===option?"selected":""}" data-vote="${safe(option)}"><span>${safe(option)}</span><b>${saved===option?"YOUR VOTE":"VOTE"}</b></button>`).join("");
    $("#pollOptions").addEventListener("click", e => {
      const btn = e.target.closest("[data-vote]"); if (!btn) return;
      localStorage.setItem("zayro-vote", btn.dataset.vote);
      $$(".poll-option").forEach(b => { b.classList.toggle("selected", b===btn); b.querySelector("b").textContent = b===btn ? "YOUR VOTE" : "VOTE"; });
      $("#voteNote").textContent = `Saved on this device: ${btn.dataset.vote}. This is not a shared/global poll.`;
    });
    $("#ideaForm").addEventListener("submit", e => {
      e.preventDefault();
      const idea = $("#ideaInput").value.trim(); if (!idea) return;
      const list = JSON.parse(localStorage.getItem("zayro-ideas") || "[]");
      list.unshift({idea,createdAt:new Date().toISOString()});
      localStorage.setItem("zayro-ideas", JSON.stringify(list.slice(0,20)));
      $("#ideaInput").value = "";
      $("#ideaStatus").textContent = "Idea saved in this browser. To collect ideas from all visitors, connect a shared database or form endpoint.";
    });
  }

  function initPwa() {
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(err => console.warn("Service worker:",err)));
    }
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault(); installPrompt = e; $("#installBanner").hidden = false;
    });
    $("#installButton").addEventListener("click", async () => {
      if (!installPrompt) return;
      installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; $("#installBanner").hidden = true;
    });
    $("#installDismiss").addEventListener("click", () => $("#installBanner").hidden = true);
  }

  function init() {
    $("#year").textContent = new Date().getFullYear();
    setLanguage(lang);
    $("#languageSelect").addEventListener("change", e => setLanguage(e.target.value));
    $("#menuToggle").addEventListener("click", () => {
      const open = $("#mainNav").classList.toggle("open");
      $("#menuToggle").setAttribute("aria-expanded", String(open));
    });
    $$("#mainNav a").forEach(a => a.addEventListener("click", () => $("#mainNav").classList.remove("open")));
    $("#filterList").addEventListener("click", e => {
      const b = e.target.closest("[data-filter]"); if (!b) return;
      filter = b.dataset.filter;
      $$(".filter-chip").forEach(x=>x.classList.toggle("active",x===b));
      renderClips();
    });
    $("#clipSearch").addEventListener("input", renderClips);
    $("#clipGrid").addEventListener("click", e => { const b=e.target.closest("[data-video]"); if(b) openVideo(b.dataset.video,b.dataset.url); });
    $("#postGrid").addEventListener("click", e => { const b=e.target.closest("[data-post]"); if(b) openPost(Number(b.dataset.post)); });
    $("#modalClose").addEventListener("click",closeVideo);
    $("#readerClose").addEventListener("click",closePost);
    $("#videoModal").addEventListener("click",e=>{if(e.target.id==="videoModal")closeVideo();});
    $("#readerModal").addEventListener("click",e=>{if(e.target.id==="readerModal")closePost();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeVideo();closePost();}});
    $$("[data-game-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.gameFilter;$$(".filter-chip").forEach(x=>x.classList.toggle("active",x.dataset.filter===filter));$("#clipSearch").value="";renderClips();location.hash="#clips";}));
    initCommunity(); initPwa(); renderClips(); renderPosts(); loadYouTube();
  }
  document.addEventListener("DOMContentLoaded", init);
})();
