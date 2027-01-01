/* BRB Studios: script shared by every page (site settings, settings menu, Christmas snow and newest uploads). */

/* ---------- Site settings, used by more than one page ---------- */
// YouTube Data API key: shows the YouTube numbers on the sponsor page
// and finds the newest uploads for the home page and the Videos page.
const YOUTUBE_API_KEY = "AIzaSyBYs0PzPfaGaTWhGdtZ2HECPbcTz6_G7pg";
const YOUTUBE_CHANNEL_ID = "UCkdfyncbicFx46esHVquq9w";   // @BrettRB main channel
const INSTAGRAM_FEED_URL = "https://feeds.behold.so/jq90YEpsYm4bdqMCu7Df";
// Twitch username: the home page shows a "Live now" banner while this channel is streaming.
const TWITCH_USERNAME = "brettrb";

/* ---------- Language: swaps the text, runs the picker in the settings menu, and counts languages ---------- */
// The languages themselves are set up in js/lang.js.
translatePage();

(function () {
  const pick = document.getElementById("lang-choice");
  pick.options[0].textContent = tr("System");
  let fromLink = null;
  try { fromLink = sessionStorage.getItem("brb-lang-link"); } catch (e) {}
  pick.value = LANGUAGES[fromLink] ? fromLink : LANGUAGES[languageChoice] ? languageChoice : "system";
  pick.addEventListener("change", function () {
    try {
      localStorage.setItem("brb-lang", pick.value);
      sessionStorage.removeItem("brb-lang-link");
      sessionStorage.setItem("brb-lang-picked", "1");
    } catch (e) {}
    location.reload();
  });

  // GoatCounter events: "language-es" once per visit for the language the site is shown in,
  // and "language-picked-es" when someone chooses it in the settings menu.
  const events = [];
  try {
    if (sessionStorage.getItem("brb-lang-counted") !== LANG) events.push(["language-" + LANG, "Site shown in " + LANG]);
    if (sessionStorage.getItem("brb-lang-picked")) events.push(["language-picked-" + LANG, "Language picked: " + LANG]);
  } catch (e) {}
  if (!events.length) return;
  let tries = 0;
  const wait = setInterval(function () {   // GoatCounter's own script loads a little later
    if (window.goatcounter && window.goatcounter.count) {
      clearInterval(wait);
      events.forEach(function (ev) { window.goatcounter.count({ path: ev[0], title: ev[1], event: true }); });
      try {
        sessionStorage.setItem("brb-lang-counted", LANG);
        sessionStorage.removeItem("brb-lang-picked");
      } catch (e) {}
    } else if (++tries > 60) clearInterval(wait);
  }, 500);
})();

/* ---------- Settings menu: light / dark / system ---------- */
(function () {
  const menu = document.getElementById("settings");
  const buttons = menu.querySelectorAll("[data-theme-choice]");
  const system = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  let choice = "system";
  try { choice = localStorage.getItem("brb-theme") || "system"; } catch (e) {}

  function apply() {
    const dark = choice === "dark" || (choice === "system" && system && system.matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.themeChoice === choice ? "true" : "false");
    });
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      choice = b.dataset.themeChoice;
      try { localStorage.setItem("brb-theme", choice); } catch (e) {}
      apply();
    });
  });
  // Follow the device if it switches while the page is open
  if (system && system.addEventListener) system.addEventListener("change", apply);
  // Close the menu on an outside click or Escape
  document.addEventListener("click", function (e) { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu.open = false; });
  apply();
})();

/* ---------- Dark mode orbit after the page title ---------- */
// The moon's position comes from the clock, not from when the page was opened,
// so everyone looking at the site sees it in the same spot.
(function () {
  const ORBIT_HOURS = 6;   // time for one full trip around
  // Add ?orbit to the address to watch it go round once a minute. It stays fast on
  // every page until the tab is closed, so the moon lines up from page to page.
  let fast = new URLSearchParams(location.search).has("orbit");
  try {
    if (fast) sessionStorage.setItem("brb-orbit-fast", "1");
    else fast = sessionStorage.getItem("brb-orbit-fast") === "1";
  } catch (e) {}
  const period = fast ? 60 * 1000 : ORBIT_HOURS * 3600 * 1000;
  const title = document.querySelector("main h1");
  if (!title) return;

  const tilt = 'transform="rotate(-18 60 40)"';
  const orbit = document.createElement("span");
  orbit.className = "orbit";
  orbit.setAttribute("aria-hidden", "true");
  // Back of the ring, moon (when behind), planet, front of the ring, moon (when in front)
  orbit.innerHTML =
    '<svg viewBox="0 0 120 80" fill="none" stroke="currentColor">' +
      '<g ' + tilt + '><ellipse cx="60" cy="40" rx="54" ry="17" stroke-width="2"/>' +
      '<circle class="moon" r="5" stroke="none"/></g>' +
      '<circle class="planet" cx="60" cy="40" r="15" stroke-width="2.5"/>' +
      '<g ' + tilt + '><path d="M6 40A54 17 0 0 0 114 40" stroke-width="2"/>' +
      '<circle class="moon" r="5" stroke="none"/></g>' +
    '</svg>';
  // Sized here as well as in site.css, so a browser still holding an older
  // site.css draws it next to the title too, not as a big picture underneath.
  orbit.style.cssText = "width:0.95em;height:0.64em;margin-inline-start:0.22em;vertical-align:baseline";
  orbit.firstChild.style.cssText = "display:block;width:100%;height:100%;overflow:visible";

  // Keep the orbit on the same line as the title's last word.
  const tail = document.createElement("span");
  tail.style.whiteSpace = "nowrap";
  const last = title.lastChild;
  if (last && last.nodeType === 3) {
    const m = last.textContent.match(/^([\s\S]*?)(\S+\s*)$/);
    if (m) { last.textContent = m[1]; tail.append(m[2].trim()); }
  }
  tail.append(orbit);
  title.append(tail);
  const moons = orbit.querySelectorAll(".moon");   // [behind, in front]

  function place() {
    const turn = (Date.now() % period) / period;
    const a = -turn * 2 * Math.PI;                  // near side moves left to right
    const x = 60 + 54 * Math.cos(a), y = 40 + 17 * Math.sin(a);
    const inFront = Math.sin(a) > 0;               // lower half of the ring is the near side
    moons.forEach(function (m, i) {
      m.setAttribute("cx", x.toFixed(2));
      m.setAttribute("cy", y.toFixed(2));
      m.style.display = (i === 1) === inFront ? "" : "none";
    });
  }
  place();
  setInterval(place, period < 3600 * 1000 ? 100 : 5000);
})();

/* ---------- Christmas snow: falls from December 1 to Christmas Day ---------- */
(function () {
  const today = new Date();
  const inSeason = today.getMonth() === 11 && today.getDate() >= 1 && today.getDate() <= 25;
  // Add ?snow to the address to preview it outside the season.
  const preview = new URLSearchParams(location.search).has("snow");
  if (!inSeason && !preview) return;

  const setting = document.getElementById("snow-setting");
  const buttons = setting.querySelectorAll("[data-snow-choice]");
  setting.hidden = false;
  let on = true;
  try { on = localStorage.getItem("brb-snow") !== "off"; } catch (e) {}

  const canvas = document.createElement("canvas");
  canvas.id = "snow"; canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let flakes = [], w = 0, h = 0, frame = 0;

  function makeFlake(anyHeight) {
    const r = 2 + Math.random() * 4.5;
    return {
      x: Math.random() * w, y: anyHeight ? Math.random() * h : -10,
      r: r, speed: 0.25 + r * 0.09, drift: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI, turn: (Math.random() - 0.5) * 0.01,
      alpha: 0.45 + Math.random() * 0.45
    };
  }
  function size() {
    const dpr = window.devicePixelRatio || 1;
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, Math.max(30, w / 16)));
    while (flakes.length < count) flakes.push(makeFlake(true));
    flakes.length = count;
  }
  // Six-armed flake, drawn like a drafting symbol
  function drawFlake(f, color) {
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.spin);
    ctx.globalAlpha = f.alpha; ctx.strokeStyle = color;
    ctx.lineWidth = f.r > 4 ? 1.2 : 1; ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
      ctx.moveTo(0, 0); ctx.lineTo(c * f.r, s * f.r);
      if (f.r > 3.5) {
        const bx = c * f.r * 0.55, by = s * f.r * 0.55, b = f.r * 0.35;
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.8) * b, by + Math.sin(a + 0.8) * b);
        ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.8) * b, by + Math.sin(a - 0.8) * b);
      }
    }
    ctx.stroke(); ctx.restore();
  }
  function draw() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const color = dark ? "#F4F7FF" : "#7E97B5";
    ctx.clearRect(0, 0, w, h);
    flakes.forEach(function (f) { drawFlake(f, color); });
  }
  function step() {
    flakes.forEach(function (f, i) {
      f.drift += 0.01; f.spin += f.turn;
      f.y += f.speed; f.x += Math.sin(f.drift) * 0.35;
      if (f.y > h + 10) flakes[i] = makeFlake(false);
      if (f.x > w + 10) f.x = -10; else if (f.x < -10) f.x = w + 10;
    });
    draw();
    frame = requestAnimationFrame(step);
  }
  function apply() {
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", (b.dataset.snowChoice === "on") === on ? "true" : "false");
    });
    cancelAnimationFrame(frame);
    canvas.hidden = !on;
    if (!on) return;
    if (still) draw(); else step();
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      on = b.dataset.snowChoice === "on";
      try { localStorage.setItem("brb-snow", on ? "on" : "off"); } catch (e) {}
      apply();
    });
  });
  // Redraw in the right colour when light/dark changes
  new MutationObserver(function () { if (on && still) draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("resize", function () { size(); if (on && still) draw(); });
  size(); apply();
})();

/* ---------- Newest uploads, used by the home page and the Videos page ---------- */
// Uploads this short or shorter are skipped, so Shorts don't show up.
const MIN_VIDEO_SECONDS = 180;

// "PT1H2M3S" -> 3723
function seconds(iso) {
  const m = (iso || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}

// 3723 -> "1:02:03"
function clock(s) {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, "0");
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + sec : m + ":" + sec;
}

function shortDate(iso) {
  return new Date(iso).toLocaleDateString(pageLocale(), { month: "short", day: "numeric", year: "numeric" });
}

// The newest full-length uploads on the main channel, newest first (Shorts skipped).
// Each one: { id, title, published, seconds, thumb }. An empty list if YouTube can't be reached.
function recentUploads() {
  if (!YOUTUBE_API_KEY) return Promise.resolve([]);
  const api = "https://www.googleapis.com/youtube/v3/";
  const uploads = "UU" + YOUTUBE_CHANNEL_ID.slice(2);   // the channel's uploads playlist
  return fetch(api + "playlistItems?part=contentDetails&maxResults=25&playlistId=" + uploads + "&key=" + YOUTUBE_API_KEY)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      const ids = (data.items || []).map(function (i) { return i.contentDetails.videoId; });
      if (!ids.length) return [];
      return fetch(api + "videos?part=snippet,contentDetails,status&id=" + ids.join(",") + "&key=" + YOUTUBE_API_KEY)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (vids) {
          const byId = {};
          (vids.items || []).forEach(function (v) {
            const s = seconds(v.contentDetails.duration);
            if (!v.status.embeddable || s <= MIN_VIDEO_SECONDS) return;
            const t = v.snippet.thumbnails || {};
            byId[v.id] = {
              id: v.id, title: v.snippet.title, published: v.snippet.publishedAt, seconds: s,
              thumb: (t.high || t.medium || t.default || {}).url
            };
          });
          return ids.map(function (id) { return byId[id]; }).filter(Boolean);
        });
    })
    .catch(function () { return []; });
}

// Video cards. Titles come from YouTube, so they're set as text, never as HTML.
function showCards(videos) {
  if (!videos.length) return;
  const list = document.getElementById("video-list");
  videos.forEach(function (v) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id);
    a.target = "_blank"; a.rel = "noopener";

    const thumb = document.createElement("div"); thumb.className = "thumb";
    const img = document.createElement("img");
    img.src = v.thumb || ""; img.alt = ""; img.loading = "lazy"; img.width = 480; img.height = 270;
    const len = document.createElement("span"); len.className = "len"; len.textContent = clock(v.seconds);
    thumb.append(img, len);

    const meta = document.createElement("div"); meta.className = "meta";
    const time = document.createElement("time");
    time.dateTime = v.published; time.textContent = shortDate(v.published);
    const title = document.createElement("p"); title.className = "title"; title.textContent = v.title; title.dir = "auto";
    meta.append(time, title);

    a.append(thumb, meta); li.append(a); list.append(li);
  });
  document.getElementById("videos").hidden = false;
}
