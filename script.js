const config = window.ZAYRO_CONFIG || {};
const videos = Array.isArray(config.videos) ? config.videos : [];
const translations = {
en:{navFeatured:"Featured",navClips:"Clips",navGames:"Games",navAbout:"About",subscribe:"SUBSCRIBE",heroKicker:"THE NEXT LEVEL OF GAMING MOMENTS",heroOverline:"WELCOME TO THE ZAYRO UNIVERSE",heroTitleTop:"PLAY LOUD.",heroTitleMain:"LIVE WILD.",heroDescription:"The wildest missions, funniest fails and insane clutch moments — all in one place.",explore:"EXPLORE THE CLIPS",watchChannel:"WATCH CHANNEL",heroMeta:"GTA VI • FORTNITE • MORE GAMES",scroll:"SCROLL TO DISCOVER",followUs:"FOLLOW THE CHAOS",featuredIndex:"THE SPOTLIGHT",featuredLabel:"HAND-PICKED MOMENT",featuredEyebrow:"FEATURED DROP",featuredTitle:"THE CITY<br>NEVER SLEEPS.",featuredText:"Step into the chaos. Catch the details. Stay for the moments that make every game unforgettable.",browseLatest:"BROWSE LATEST CLIPS",clipsIndex:"THE ARCHIVE",clipsLabel:"FRESH FROM THE CHANNEL",clipsEyebrow:"RECENT UPLOADS",clipsTitle:"LATEST <em>DROPS.</em>",clipsIntro:"Quick hits, big reactions and moments worth watching twice. Pick your next clip.",filterRecent:"RECENTLY ADDED",filterOther:"OTHER GAMES",searchPlaceholder:"Search clips...",emptyState:"No clips match your search yet.",clipsCtaLine:"Watch all our videos here",clipsCtaBtn:"Visit the channel on YouTube",viewYoutube:"VIEW ALL ON YOUTUBE",gamesIndex:"THE PLAYGROUND",gamesLabel:"ONE CHANNEL / MANY WORLDS",gamesEyebrow:"CHOOSE YOUR WORLD",gamesTitle:"MORE GAMES.<br><em>MORE STORIES.</em>",gamesIntro:"From neon-soaked streets to last-player-standing chaos. The game changes, the energy doesn't.",gtaSub:"THE CITY IS YOURS",fortniteSub:"DROP IN. STAND OUT.",moreGames:"MORE<br>GAMES",moreSub:"THE NEXT SURPRISE",numbersEyebrow:"THE COMMUNITY",numbersTitle:"BUILT ON<br><em>BIG MOMENTS.</em>",numbersText:"Every view, every comment and every new subscriber helps build the Zayro universe. Thanks for being part of it.",joinCommunity:"JOIN THE COMMUNITY",subscribers:"SUBSCRIBERS",views:"TOTAL VIEWS",published:"PUBLISHED CLIPS",communityCard:"GOOD GAMES.<br>GREAT PEOPLE.<br><b>UNREAL MOMENTS.</b>",ctaEyebrow:"YOUR NEXT FAVORITE CLIP IS WAITING",ctaTitle:"DON'T JUST<br><em>HEAR ABOUT IT.</em>",subscribeNow:"SUBSCRIBE TO ZAYRO",footerText:"Gaming is better when the moment is shared.",footerNote:"NOT AFFILIATED WITH ROCKSTAR GAMES.",backTop:"BACK TO TOP",play:"PLAY CLIP",short:"SHORT",navBlog:"Blog",blogIndex:"THE BLOG",blogLabel:"READ IT ON THE PAGE",blogEyebrow:"FROM THE BLOG",blogTitle:"GOOD READS.<br><em>RIGHT HERE.</em>",blogIntro:"Short reads from the channel. Open one and read it without leaving the page.",readPost:"READ ARTICLE",allPosts:"ALL ARTICLES",navComments:"Comments",commentsIndex:"THE GUEST BOOK",commentsLabel:"YOUR TURN",commentsEyebrow:"VISITOR COMMENTS",commentsTitle:"LEAVE A <em>MARK.</em>",commentsIntro:"Say what you think about the channel, a clip or an idea for the next one. It goes straight to me.",commentsNote:"No account needed. Comments land in a private sheet only the channel owner can read."},
ar:{navFeatured:"المميز",navClips:"المقاطع",navGames:"الألعاب",navAbout:"عن القناة",subscribe:"اشترك الآن",heroKicker:"مستوى جديد من لحظات الألعاب",heroOverline:"أهلاً بك في عالم ZAYRO",heroTitleTop:"العب بقوة.",heroTitleMain:"وعِش اللحظة.",heroDescription:"أقوى المهمات وأطرف المواقف واللقطات الحاسمة — كلها في مكان واحد.",explore:"اكتشف المقاطع",watchChannel:"شاهد القناة",heroMeta:"GTA VI • FORTNITE • ألعاب أخرى",scroll:"مرر لاكتشاف المزيد",followUs:"تابع الحماس",featuredIndex:"في دائرة الضوء",featuredLabel:"لحظة مختارة",featuredEyebrow:"اختيار مميز",featuredTitle:"المدينة<br>لا تنام أبداً.",featuredText:"ادخل قلب الأحداث، انتبه للتفاصيل، واستمتع بلحظات تجعل كل لعبة تجربة لا تُنسى.",browseLatest:"تصفح أحدث المقاطع",clipsIndex:"الأرشيف",clipsLabel:"جديد القناة",clipsEyebrow:"أحدث المنشورات",clipsTitle:"أحدث <em>المقاطع.</em>",clipsIntro:"لقطات سريعة وردود فعل قوية ولحظات تستحق المشاهدة مرتين. اختر مقطعك القادم.",filterRecent:"مضاف حديثاً",filterOther:"ألعاب أخرى",searchPlaceholder:"ابحث عن مقطع...",emptyState:"لا توجد مقاطع تطابق بحثك حالياً.",clipsCtaLine:"شاهد جميع فيديوهاتنا هنا",clipsCtaBtn:"زور القناة على يوتيوب",viewYoutube:"شاهد الكل على يوتيوب",gamesIndex:"ساحة اللعب",gamesLabel:"قناة واحدة / عوالم متعددة",gamesEyebrow:"اختر عالمك",gamesTitle:"ألعاب أكثر.<br><em>حكايات أكثر.</em>",gamesIntro:"من شوارع النيون إلى معارك البقاء حتى النهاية. تتغير اللعبة وتبقى الطاقة كما هي.",gtaSub:"المدينة أصبحت ملكك",fortniteSub:"انزل إلى المعركة وتميز",moreGames:"ألعاب<br>أكثر",moreSub:"المفاجأة القادمة",numbersEyebrow:"المجتمع",numbersTitle:"نبني عالمنا<br><em>بلحظات عظيمة.</em>",numbersText:"كل مشاهدة وتعليق ومشترك جديد يساهم في بناء عالم Zayro. شكراً لكونك جزءاً منه.",joinCommunity:"انضم للمجتمع",subscribers:"المشتركون",views:"إجمالي المشاهدات",published:"المقاطع المنشورة",communityCard:"ألعاب ممتعة.<br>أشخاص رائعون.<br><b>لحظات استثنائية.</b>",ctaEyebrow:"مقطعك المفضل القادم في انتظارك",ctaTitle:"لا تكتفِ<br><em>بسماع الحكاية.</em>",subscribeNow:"اشترك في ZAYRO",footerText:"الألعاب أجمل عندما نتشارك لحظاتها.",footerNote:"لا توجد شراكة مع ROCKSTAR GAMES.",backTop:"العودة للأعلى",play:"شاهد المقطع",short:"شورتس",navBlog:"المدونة",blogIndex:"المدونة",blogLabel:"اقرأها على الصفحة",blogEyebrow:"من المدونة",blogTitle:"مقالات.<br><em>اقرأها هنا.</em>",blogIntro:"مقالات قصيرة من القناة. افتح أي مقال واقرأه دون مغادرة الصفحة.",readPost:"اقرأ المقال",allPosts:"كل المقالات",navComments:"التعليقات",commentsIndex:"سجل الزوار",commentsLabel:"دورك",commentsEyebrow:"تعليقات الزوار",commentsTitle:"سيب <em>بصمتك.</em>",commentsIntro:"قول رأيك في القناة أو في مقطع، أو اقترح فكرة للمقطع الجاي. كلامك يوصلني على طول.",commentsNote:"مش محتاج حساب. التعليقات بتوصل في جدول خاص بصاحب القناة بس."},
es:{navFeatured:"Destacado",navClips:"Clips",navGames:"Juegos",navAbout:"Acerca de",subscribe:"SUSCRÍBETE",heroKicker:"EL SIGUIENTE NIVEL DE MOMENTOS GAMING",heroOverline:"BIENVENIDO AL UNIVERSO ZAYRO",heroTitleTop:"JUEGA FUERTE.",heroTitleMain:"VIVE SALVAJE.",heroDescription:"Misiones increíbles, fails divertidos y jugadas épicas — todo en un solo lugar.",explore:"EXPLORAR CLIPS",watchChannel:"VER CANAL",heroMeta:"GTA VI • FORTNITE • MÁS JUEGOS",scroll:"DESLIZA PARA DESCUBRIR",followUs:"SIGUE EL CAOS",featuredIndex:"EL FOCO",featuredLabel:"MOMENTO SELECCIONADO",featuredEyebrow:"DESTACADO",featuredTitle:"LA CIUDAD<br>NUNCA DUERME.",featuredText:"Entra en el caos y disfruta de los momentos que hacen inolvidable cada juego.",browseLatest:"VER LOS ÚLTIMOS CLIPS",clipsIndex:"EL ARCHIVO",clipsLabel:"RECIÉN EN EL CANAL",clipsEyebrow:"SUBIDAS RECIENTES",clipsTitle:"ÚLTIMOS <em>CLIPS.</em>",clipsIntro:"Acción rápida, grandes reacciones y momentos para ver dos veces.",filterRecent:"AÑADIDOS RECIENTEMENTE",filterOther:"OTROS JUEGOS",searchPlaceholder:"Buscar clips...",emptyState:"No hay clips que coincidan.",clipsCtaLine:"Mira todos nuestros vídeos aquí",clipsCtaBtn:"Visitar el canal en YouTube",viewYoutube:"VER TODO EN YOUTUBE",gamesIndex:"EL PATIO DE JUEGO",gamesLabel:"UN CANAL / MUCHOS MUNDOS",gamesEyebrow:"ELIGE TU MUNDO",gamesTitle:"MÁS JUEGOS.<br><em>MÁS HISTORIAS.</em>",gamesIntro:"De calles de neón a batallas intensas. Cambia el juego, no la energía.",gtaSub:"LA CIUDAD ES TUYA",fortniteSub:"ENTRA Y DESTACA",moreGames:"MÁS<br>JUEGOS",moreSub:"LA PRÓXIMA SORPRESA",numbersEyebrow:"LA COMUNIDAD",numbersTitle:"HECHO DE<br><em>GRANDES MOMENTOS.</em>",numbersText:"Cada vista y cada suscriptor construyen el universo Zayro. Gracias por formar parte.",joinCommunity:"ÚNETE",subscribers:"SUSCRIPTORES",views:"VISUALIZACIONES",published:"CLIPS PUBLICADOS",communityCard:"BUENOS JUEGOS.<br>GRAN GENTE.<br><b>MOMENTOS ÚNICOS.</b>",ctaEyebrow:"TU PRÓXIMO CLIP FAVORITO TE ESPERA",ctaTitle:"NO TE LO<br><em>CUENTEN.</em>",subscribeNow:"SUSCRÍBETE A ZAYRO",footerText:"Jugar es mejor cuando compartimos el momento.",footerNote:"NO AFILIADO A ROCKSTAR GAMES.",backTop:"VOLVER ARRIBA",play:"VER CLIP",short:"SHORT",navBlog:"Blog",blogIndex:"EL BLOG",blogLabel:"LÉELO EN LA PÁGINA",blogEyebrow:"DEL BLOG",blogTitle:"BUENAS LECTURAS.<br><em>AQUÍ MISMO.</em>",blogIntro:"Lecturas cortas del canal. Abre una y léela sin salir de la página.",readPost:"LEER ARTÍCULO",allPosts:"TODOS LOS ARTÍCULOS",navComments:"Comentarios",commentsIndex:"EL LIBRO DE VISITAS",commentsLabel:"TU TURNO",commentsEyebrow:"COMENTARIOS DE VISITANTES",commentsTitle:"DEJA TU <em>HUELLA.</em>",commentsIntro:"Cuéntame qué piensas del canal, de un clip o de una idea para el próximo.",commentsNote:"Sin cuenta. Los comentarios llegan a una hoja privada solo del dueño del canal."},
pt:{navFeatured:"Destaque",navClips:"Clipes",navGames:"Jogos",navAbout:"Sobre",subscribe:"INSCREVA-SE",heroKicker:"O PRÓXIMO NÍVEL DOS MOMENTOS GAMING",heroOverline:"BEM-VINDO AO UNIVERSO ZAYRO",heroTitleTop:"JOGUE FORTE.",heroTitleMain:"VIVA INTENSO.",heroDescription:"Missões insanas, fails engraçados e jogadas épicas — tudo em um só lugar.",explore:"EXPLORAR CLIPES",watchChannel:"VER CANAL",heroMeta:"GTA VI • FORTNITE • MAIS JOGOS",scroll:"ROLE PARA DESCOBRIR",followUs:"SIGA O CAOS",featuredIndex:"EM DESTAQUE",featuredLabel:"MOMENTO SELECIONADO",featuredEyebrow:"DESTAQUE",featuredTitle:"A CIDADE<br>NUNCA DORME.",featuredText:"Entre no caos e aproveite os momentos que tornam cada jogo inesquecível.",browseLatest:"VER CLIPES RECENTES",clipsIndex:"O ARQUIVO",clipsLabel:"NOVO NO CANAL",clipsEyebrow:"ENVIADOS RECENTEMENTE",clipsTitle:"ÚLTIMOS <em>CLIPES.</em>",clipsIntro:"Ação rápida, reações incríveis e momentos para assistir de novo.",filterRecent:"ADICIONADOS RECENTEMENTE",filterOther:"OUTROS JOGOS",searchPlaceholder:"Buscar clipes...",emptyState:"Nenhum clipe encontrado.",clipsCtaLine:"Veja todos os nossos vídeos aqui",clipsCtaBtn:"Visitar o canal no YouTube",viewYoutube:"VER TUDO NO YOUTUBE",gamesIndex:"O PLAYGROUND",gamesLabel:"UM CANAL / VÁRIOS MUNDOS",gamesEyebrow:"ESCOLHA SEU MUNDO",gamesTitle:"MAIS JOGOS.<br><em>MAIS HISTÓRIAS.</em>",gamesIntro:"Das ruas neon às batalhas intensas. O jogo muda, a energia não.",gtaSub:"A CIDADE É SUA",fortniteSub:"ENTRE E DESTAQUE-SE",moreGames:"MAIS<br>JOGOS",moreSub:"A PRÓXIMA SURPRESA",numbersEyebrow:"A COMUNIDADE",numbersTitle:"FEITO DE<br><em>GRANDES MOMENTOS.</em>",numbersText:"Cada visualização e inscrito ajuda a construir o universo Zayro. Obrigado por fazer parte.",joinCommunity:"JUNTE-SE",subscribers:"INSCRITOS",views:"VISUALIZAÇÕES",published:"CLIPES PUBLICADOS",communityCard:"BONS JOGOS.<br>GENTE BOA.<br><b>MOMENTOS INCRÍVEIS.</b>",ctaEyebrow:"SEU PRÓXIMO CLIPE FAVORITO ESTÁ ESPERANDO",ctaTitle:"NÃO FIQUE SÓ<br><em>NA HISTÓRIA.</em>",subscribeNow:"INSCREVA-SE NO ZAYRO",footerText:"Jogar é melhor quando compartilhamos o momento.",footerNote:"NÃO AFILIADO À ROCKSTAR GAMES.",backTop:"VOLTAR AO TOPO",play:"VER CLIPE",short:"SHORT",navBlog:"Blog",blogIndex:"O BLOG",blogLabel:"LEIA NA PÁGINA",blogEyebrow:"DO BLOG",blogTitle:"BOAS LEITURAS.<br><em>AQUI MESMO.</em>",blogIntro:"Leituras curtas do canal. Abra uma e leia sem sair da página.",readPost:"LER ARTIGO",allPosts:"TODOS OS ARTIGOS",navComments:"Comentários",commentsIndex:"O LIVRO DE VISITAS",commentsLabel:"SUA VEZ",commentsEyebrow:"COMENTÁRIOS DOS VISITANTES",commentsTitle:"DEIXE SUA <em>MARCA.</em>",commentsIntro:"Diga o que acha do canal, de um clipe ou de uma ideia para o próximo.",commentsNote:"Sem conta. Os comentários vão para uma planilha privada só do dono do canal."},
de:{navFeatured:"Highlight",navClips:"Clips",navGames:"Spiele",navAbout:"Über uns",subscribe:"ABONNIEREN",heroKicker:"DAS NÄCHSTE LEVEL DER GAMING-MOMENTE",heroOverline:"WILLKOMMEN IM ZAYRO-UNIVERSUM",heroTitleTop:"SPIEL LAUT.",heroTitleMain:"LEB WILD.",heroDescription:"Die wildesten Missionen, lustigsten Fails und verrücktesten Clutch-Momente – alles an einem Ort.",explore:"CLIPS ENTDECKEN",watchChannel:"KANAL ANSEHEN",heroMeta:"GTA VI • FORTNITE • MEHR SPIELE",scroll:"SCROLLEN ZUM ENTDECKEN",followUs:"FOLGE DEM CHAOS",featuredIndex:"IM RAMPENLICHT",featuredLabel:"AUSGEWÄHLTER MOMENT",featuredEyebrow:"HIGHLIGHT",featuredTitle:"DIE STADT<br>SCHLÄFT NIE.",featuredText:"Tauch ein ins Chaos. Achte auf die Details. Bleib für die Momente, die jedes Spiel unvergesslich machen.",browseLatest:"NEUESTE CLIPS ANSEHEN",clipsIndex:"DAS ARCHIV",clipsLabel:"FRISCH VOM KANAL",clipsEyebrow:"NEUE UPLOADS",clipsTitle:"NEUESTE <em>CLIPS.</em>",clipsIntro:"Schnelle Treffer, starke Reaktionen und Momente, die man zweimal ansehen will. Such dir deinen nächsten Clip aus.",filterRecent:"KÜRZLICH HINZUGEFÜGT",filterOther:"ANDERE SPIELE",searchPlaceholder:"Clips suchen...",emptyState:"Noch keine passenden Clips gefunden.",clipsCtaLine:"Alle unsere Videos hier ansehen",clipsCtaBtn:"Kanal auf YouTube besuchen",viewYoutube:"ALLES AUF YOUTUBE ANSEHEN",gamesIndex:"DER SPIELPLATZ",gamesLabel:"EIN KANAL / VIELE WELTEN",gamesEyebrow:"WÄHLE DEINE WELT",gamesTitle:"MEHR SPIELE.<br><em>MEHR GESCHICHTEN.</em>",gamesIntro:"Von neonbeleuchteten Straßen bis zum Kampf ums Überleben. Das Spiel wechselt, die Energie bleibt.",gtaSub:"DIE STADT GEHÖRT DIR",fortniteSub:"LANDEN. AUFFALLEN.",moreGames:"MEHR<br>SPIELE",moreSub:"DIE NÄCHSTE ÜBERRASCHUNG",numbersEyebrow:"DIE COMMUNITY",numbersTitle:"GEBAUT AUF<br><em>GROSSEN MOMENTEN.</em>",numbersText:"Jeder Aufruf, jeder Kommentar und jeder neue Abonnent hilft, das Zayro-Universum aufzubauen. Danke, dass du dabei bist.",joinCommunity:"COMMUNITY BEITRETEN",subscribers:"ABONNENTEN",views:"GESAMTAUFRUFE",published:"VERÖFFENTLICHTE CLIPS",communityCard:"GUTE SPIELE.<br>TOLLE LEUTE.<br><b>UNGLAUBLICHE MOMENTE.</b>",ctaEyebrow:"DEIN NÄCHSTER LIEBLINGSCLIP WARTET",ctaTitle:"HÖR NICHT NUR<br><em>DAVON.</em>",subscribeNow:"ZAYRO ABONNIEREN",footerText:"Gaming ist besser, wenn man den Moment teilt.",footerNote:"NICHT MIT ROCKSTAR GAMES VERBUNDEN.",backTop:"NACH OBEN",play:"CLIP ANSEHEN",short:"SHORT",navBlog:"Blog",blogIndex:"DER BLOG",blogLabel:"HIER AUF DER SEITE LESEN",blogEyebrow:"AUS DEM BLOG",blogTitle:"GUTE BEITRÄGE.<br><em>DIREKT HIER.</em>",blogIntro:"Kurze Beiträge vom Kanal. Öffne einen und lies ihn, ohne die Seite zu verlassen.",readPost:"ARTIKEL LESEN",allPosts:"ALLE ARTIKEL",navComments:"Kommentare",commentsIndex:"DAS GÄSTEBUCH",commentsLabel:"DU BIST DRAN",commentsEyebrow:"GÄSTEKOMMENTARE",commentsTitle:"HINTERLASS EINE <em>SPUR.</em>",commentsIntro:"Sag, was du über den Kanal, einen Clip oder eine Idee für den nächsten denkst.",commentsNote:"Kein Konto nötig. Kommentare landen in einer privaten Tabelle, die nur der Kanalinhaber lesen kann."}
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let activeFilter = "recent";
let currentLang = "en";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
function videoId(url=""){const m=url.match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|watch\?v=|embed\/))([\w-]{6,})/);return m?m[1]:"";}
function translate(lang){
  currentLang=translations[lang]?lang:"en";
  document.documentElement.lang=currentLang;
  document.documentElement.dir=currentLang==="ar"?"rtl":"ltr";
  document.body.dir=currentLang==="ar"?"rtl":"ltr";
  $$("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(translations[currentLang][key])el.innerHTML=translations[currentLang][key];});
  $$("[data-i18n-placeholder]").forEach(el=>{const key=el.dataset.i18nPlaceholder;if(translations[currentLang][key])el.placeholder=translations[currentLang][key];});
  localStorage.setItem("zayro-language",currentLang);
  renderAbout();
}
function renderClips(){
  const q=($("#clipSearch").value||"").trim().toLowerCase();
  const recentCount=3;
  let pool=videos;
  if(q){
    pool=videos;
  }else if(activeFilter==="recent"){
    pool=videos.slice(0,recentCount);
  }else{
    pool=videos.filter(v=>{
      const game=(v.game||"Other").toLowerCase();
      return activeFilter==="all"||(activeFilter==="Other"?!["gta vi","fortnite"].includes(game):game===activeFilter.toLowerCase());
    });
  }
  const list=pool.filter(v=>`${v.title} ${v.game} ${v.type}`.toLowerCase().includes(q));
  $("#clipGrid").innerHTML=list.map((v)=>{
    const id=videoId(v.url||"");
    const thumb=v.thumbnail||(id?`https://img.youtube.com/vi/${id}/hqdefault.jpg`:"");
    const safeTitle=(v.title||"Gaming highlight").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    return `<article class="clip-card" tabindex="0" role="button" aria-label="${safeTitle}" data-video="${id}" data-url="${v.url||"#"}">
      <div class="clip-thumb">${thumb?`<img loading="lazy" src="${thumb}" alt="" onerror="this.style.display='none'">`:""}<span class="clip-type">${v.type||"CLIP"}</span><span class="clip-play"><svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="clip-duration">${v.duration||"PLAY"}</span></div>
      <div class="clip-info"><span class="clip-game">${(v.game||"GAMING").toUpperCase()}</span><h3>${safeTitle}</h3><div class="clip-card-bottom"><span>${currentLang==="ar"?"شاهد الآن":translations[currentLang].play}</span><b><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg></b></div></div>
    </article>`;
  }).join("");
  $("#emptyState").hidden=list.length>0;
  $("#clipCount").textContent=`${String(list.length).padStart(2,"0")} ${currentLang==="ar"?"مقاطع": "CLIPS"}`;
}
function openVideo(id,url){
  if(id){$("#modalFrame").innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="Zayro Clips video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;$("#videoModal").classList.add("open");$("#videoModal").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";}
  else if(url&&url!=="#")window.open(url,"_blank","noopener");
}
function closeVideo(){$("#videoModal").classList.remove("open");$("#videoModal").setAttribute("aria-hidden","true");$("#modalFrame").innerHTML="";document.body.style.overflow="";}
const LINK_ICONS={youtube:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7.2s-.2-1.6-.9-2.3c-.9-.9-1.9-.9-2.4-1C16.6 3.5 12 3.5 12 3.5s-4.6 0-7.7.4c-.5.1-1.5.1-2.4 1-.7.7-.9 2.3-.9 2.3S.8 9.1.8 11v1.8c0 1.9.2 3.8.2 3.8s.2 1.6.9 2.3c.9.9 2.1.9 2.7 1 2 .2 7.4.4 7.4.4s4.6 0 7.7-.4c.5-.1 1.5-.1 2.4-1 .7-.7.9-2.3.9-2.3s.2-1.9.2-3.8V11c0-1.9-.2-3.8-.2-3.8zM9.8 15.1V8.4l6.2 3.4-6.2 3.3z"/></svg>',tiktok:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.6 5.8c-1.6-1.2-2.6-3-2.8-4.8h-3.4v13.6c0 1.8-1.5 3.3-3.3 3.3s-3.3-1.5-3.3-3.3 1.5-3.3 3.3-3.3c.3 0 .7 0 1 .1V7.9c-.3 0-.7-.1-1-.1-3.7 0-6.7 3-6.7 6.7s3 6.7 6.7 6.7 6.7-3 6.7-6.7V8.6c1.1.8 2.5 1.3 3.9 1.3v-3.4c-.4 0-.8-.2-1.1-.7z"/></svg>'};
function renderLinks(){
  const links=Array.isArray(config.links)?config.links:[];
  const html=links.filter(l=>l&&l.url&&l.label).map(l=>{
    const icon=LINK_ICONS[l.key]||"";
    const handle=l.handle?`<small>${esc(l.handle)}</small>`:"";
    return `<a class="social-btn ${esc(l.key||"")}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(l.label)}">${icon}<span>${esc(l.label)}</span>${handle}</a>`;
  }).join("");
  const hero=$("#heroLinks");if(hero)hero.innerHTML=html;
  const foot=$("#footerLinks");if(foot)foot.innerHTML=html;
}
function renderAbout(){
  const el=$("#channelAbout");if(!el)return;
  const about=(config.channel&&config.channel.about)||{};
  const text=about[currentLang]||about.en||"";
  el.textContent=text;
  el.setAttribute("dir",currentLang==="ar"?"rtl":"ltr");
}
const posts=Array.isArray(config.posts)?config.posts:[];
function postLang(p){return p.versions&&p.versions[currentLang]?currentLang:"en";}
function renderPosts(){
  const grid=$("#postGrid");if(!grid)return;
  grid.innerHTML=posts.map((p,i)=>{
    const lk=postLang(p);const v=(p.versions||{})[lk];if(!v)return"";
    const rtl=lk==="ar"?' dir="rtl"':'';
    return `<article class="post-card" tabindex="0" role="button" aria-label="${esc(v.title||"")}" data-post="${i}"${rtl}>
      <span class="post-card-tag">${esc(p.tag||"ZAYRO BLOG")}</span>
      <h3>${esc(v.title||"")}</h3>
      <p>${esc(v.excerpt||"")}</p>
      <span class="text-arrow post-read"><span>${translations[currentLang].readPost}</span><b><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg></b></span>
    </article>`;
  }).join("");
}
function openPost(i){
  const p=posts[i];if(!p)return;
  const lk=postLang(p);const v=(p.versions||{})[lk];if(!v)return;
  const panel=$("#readerPanel");
  panel.setAttribute("dir",lk==="ar"?"rtl":"ltr");
  panel.setAttribute("lang",lk);
  $("#readerTag").textContent=p.tag||"ZAYRO BLOG";
  $("#readerTitle").textContent=v.title||"";
  $("#readerBody").innerHTML=(Array.isArray(v.body)?v.body:[]).map(par=>`<p>${esc(par)}</p>`).join("");
  $("#postReader").classList.add("open");
  $("#postReader").setAttribute("aria-hidden","false");
  $("#postReader").scrollTop=0;
  document.body.style.overflow="hidden";
}
function closePost(){const r=$("#postReader");if(!r.classList.contains("open"))return;r.classList.remove("open");r.setAttribute("aria-hidden","true");document.body.style.overflow="";}
function setStats(){
  const stats=config.stats||{};
  $$("[data-stat]").forEach(el=>{const value=stats[el.dataset.stat];el.textContent=value===null||value===undefined||value===""?"—":Number(value).toLocaleString();});
}
function init(){
  $("#year").textContent=new Date().getFullYear();
  const saved=localStorage.getItem("zayro-language")||"en";
  $("#languageSelect").value=translations[saved]?saved:"en";translate($("#languageSelect").value);
  $("#languageSelect").addEventListener("change",e=>{translate(e.target.value);renderClips();renderPosts();});
  $$("#filterList [data-filter]").forEach(btn=>btn.addEventListener("click",()=>{activeFilter=btn.dataset.filter;$$("#filterList button").forEach(b=>b.classList.toggle("active",b===btn));renderClips();}));
  $("#clipSearch").addEventListener("input",renderClips);
  $("#clipGrid").addEventListener("click",e=>{const card=e.target.closest(".clip-card");if(card)openVideo(card.dataset.video,card.dataset.url);});
  $("#clipGrid").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList.contains("clip-card")){e.preventDefault();openVideo(e.target.dataset.video,e.target.dataset.url);}});
  $("#postGrid").addEventListener("click",e=>{const card=e.target.closest(".post-card");if(card)openPost(Number(card.dataset.post));});
  $("#postGrid").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList.contains("post-card")){e.preventDefault();openPost(Number(e.target.dataset.post));}});
  $("#readerClose").addEventListener("click",closePost);
  $("#readerBack").addEventListener("click",closePost);
  $("#postReader").addEventListener("click",e=>{if(e.target.id==="postReader")closePost();});
  $("#modalClose").addEventListener("click",closeVideo);
  $("#videoModal").addEventListener("click",e=>{if(e.target.id==="videoModal")closeVideo();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeVideo();closePost();}});
  $("#menuToggle").addEventListener("click",()=>{const open=$("#mainNav").classList.toggle("open");$("#menuToggle").setAttribute("aria-expanded",String(open));});
  $$("#mainNav a").forEach(a=>a.addEventListener("click",()=>{$("#mainNav").classList.remove("open");$("#menuToggle").setAttribute("aria-expanded","false");}));
  $$("[data-game-filter]").forEach(a=>a.addEventListener("click",()=>{activeFilter=a.dataset.gameFilter;$$("[data-filter]").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeFilter));renderClips();}));
  setStats();renderClips();renderPosts();renderLinks();
}
document.addEventListener("DOMContentLoaded",init);
