/* Old-host redirect. The site moved to https://zayroclips.pages.dev/ and
   github.io only forwards to it. Every page carries this snippet inline in the
   head, before anything renders; this file is the durable copy, so a page
   rebuild can never lose it. Keep the two identical. */
(function () {
  if (location.hostname !== "zayroclips.github.io") return;
  var u = "https://zayroclips.pages.dev" + (location.pathname === "/" ? "/" : location.pathname) + location.search + location.hash;
  var m = document.createElement("meta");
  m.name = "robots";
  m.content = "noindex";
  document.head.appendChild(m);
  location.replace(u);
})();
