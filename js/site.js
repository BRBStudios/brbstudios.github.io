/* BRB Studios: script shared by every page (site settings, settings menu and Christmas snow). */

/* ---------- Site settings, used by more than one page ---------- */
// YouTube Data API key: shows the YouTube numbers on the sponsor page
// and finds the newest upload for the home page.
const YOUTUBE_API_KEY = "AIzaSyBYs0PzPfaGaTWhGdtZ2HECPbcTz6_G7pg";
const YOUTUBE_CHANNEL_ID = "UCkdfyncbicFx46esHVquq9w";   // @BrettRB main channel
const INSTAGRAM_FEED_URL = "https://feeds.behold.so/jq90YEpsYm4bdqMCu7Df";
// Twitch username: the home page shows a "Live now" banner while this channel is streaming.
const TWITCH_USERNAME = "brettrb04";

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
