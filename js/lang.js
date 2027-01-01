/* BRB Studios: languages. Loaded in the <head> of every page, before anything shows.

   The English text lives in the pages themselves. Each other language has a file in js/lang/
   that pairs the English sentence with its translation. If an English sentence is changed
   in a page, it shows in English everywhere until the same sentence is updated in those files. */

// Language code -> its own name, as listed in the settings menu
const LANGUAGES = { en: "English", es: "Español", zh: "中文", hi: "हिन्दी", ar: "العربية", hy: "Հայերեն" };
const LANG_VERSION = 1;   // raise this after changing a file in js/lang/, so browsers fetch the new one
var TRANSLATIONS = null;  // filled in by js/lang/<code>.js

// The visitor's pick from the settings menu, or "system"
let languageChoice = "system";
try { languageChoice = localStorage.getItem("brb-lang") || "system"; } catch (e) {}

// The language this page is shown in
let LANG = (function () {
  // ?lang=hy in the address shows the site in that language until the tab is closed, handy for
  // sharing a link. It's then removed from the address so GoatCounter doesn't count a separate page.
  let fromLink = null;
  try {
    const url = new URL(location.href);
    fromLink = url.searchParams.get("lang");
    if (fromLink !== null) {
      url.searchParams.delete("lang");
      history.replaceState(null, "", url.href);
      if (LANGUAGES[fromLink]) sessionStorage.setItem("brb-lang-link", fromLink);
    }
    fromLink = sessionStorage.getItem("brb-lang-link");
  } catch (e) {}
  if (LANGUAGES[fromLink]) return fromLink;
  if (LANGUAGES[languageChoice]) return languageChoice;
  // Otherwise the first language set on the device that the site has
  const wanted = navigator.languages || [navigator.language || "en"];
  for (let i = 0; i < wanted.length; i++) {
    const code = String(wanted[i]).toLowerCase().split("-")[0];
    if (LANGUAGES[code]) return code;
  }
  return "en";
})();

function setPageLanguage() {
  document.documentElement.lang = LANG === "zh" ? "zh-Hans" : LANG;
  document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
}
setPageLanguage();

if (LANG !== "en") {
  // Keep the page hidden for the moment it takes to swap the text, so English doesn't flash first.
  document.documentElement.style.visibility = "hidden";
  setTimeout(function () { document.documentElement.style.visibility = ""; }, 3000);
  const here = document.currentScript.src.replace(/lang\.js.*$/, "");
  document.write('<script src="' + here + "lang/" + LANG + ".js?v=" + LANG_VERSION + '"><\/script>');
  // The site's own fonts don't have these alphabets
  const font = { hi: "IBM+Plex+Sans+Devanagari:wght@400;500;600;700", ar: "IBM+Plex+Sans+Arabic:wght@400;500;600;700",
    hy: "Noto+Sans+Armenian:wght@400;500;600;800" }[LANG];
  if (font) document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=' + font + '&display=swap">');
}

// Translates one English sentence. tr("Playing {game}", { game: "Minecraft" }) fills in the blanks.
function tr(text, values) {
  let out = (TRANSLATIONS && TRANSLATIONS[text]) || text;
  if (values) out = out.replace(/\{(\w+)\}/g, function (all, name) { return name in values ? values[name] : all; });
  return out;
}

// For dates and numbers. Digits stay 0-9 in every language.
function pageLocale() { return { en: "en-US", zh: "zh-CN", ar: "ar-u-nu-latn", hi: "hi-u-nu-latn" }[LANG] || LANG; }

// Swaps the text already in the page. js/site.js calls this once, before it does anything else.
function translatePage() {
  // The language file couldn't be loaded: stay in English
  if (LANG !== "en" && !TRANSLATIONS) { LANG = "en"; setPageLanguage(); }
  if (LANG !== "en") {
    const squash = function (s) { return s.replace(/\s+/g, " "); };

    document.querySelectorAll("body *").forEach(function (el) {
      if (el.closest("script, style, svg, select")) return;
      ["title", "aria-label"].forEach(function (name) {
        if (el.hasAttribute(name)) el.setAttribute(name, tr(el.getAttribute(name)));
      });
      const nodes = Array.from(el.childNodes);
      if (!nodes.some(function (n) { return n.nodeType === 3 && n.textContent.trim(); })) return;

      // A link inside a sentence is written <1>like this</1> in the language files
      const parts = [], links = [];
      nodes.forEach(function (n) {
        if (n.nodeType === 3) parts.push(n.textContent);
        else if (n.nodeType === 1 && n.textContent.trim()) {
          links.push(n);
          parts.push("<" + links.length + ">" + n.textContent + "</" + links.length + ">");
        }
      });
      const english = squash(parts.join("")).trim(), translated = tr(english);
      if (translated === english) return;

      nodes.forEach(function (n) { if (n.nodeType === 3 || links.indexOf(n) !== -1) n.remove(); });
      translated.split(/(<\d>.*?<\/\d>)/).forEach(function (piece) {
        const m = piece.match(/^<(\d)>(.*)<\/\d>$/);
        if (m && links[m[1] - 1]) { links[m[1] - 1].textContent = m[2]; el.append(links[m[1] - 1]); }
        else if (piece) el.append(piece);
      });
    });

    // GoatCounter keeps getting the English page title, so its page list stays in one language
    window.goatcounter = Object.assign(window.goatcounter || {}, { title: document.title });

    // "Recent videos | BRB Studios": the part before the line
    document.title = document.title.split(" | ").map(function (s) { return tr(s); }).join(" | ");
  }
  document.documentElement.style.visibility = "";
}
