/* Starts the page. Current browsers get the app as it is written, older ones (most of all TVs) the converted copy in old/.
   Every browser has to be able to read this file, so it is written the old way. */
(function () {
  var name = document.currentScript.getAttribute("data-app"), css = window.CSS && CSS.supports, script = document.createElement("script"), links, i;
  function reads(code) { try { new Function(code); return true; } catch (e) { return false; } }
  if (css && CSS.supports("container-type", "size") && CSS.supports("selector(:has(a))") && window.Intl && Intl.Segmenter && document.body.replaceChildren && reads("a ??= b?.c")) {
    script.type = "module"; script.src = name + ".js";
  } else if (reads("class A { b({ c }, ...d) { for (const e of d) `${e}`; } }") && css && CSS.supports("--a", "0") && window.fetch) {
    document.documentElement.className += " old";
    links = document.querySelectorAll("link[rel=stylesheet]");
    for (i = 0; i < links.length; i++) links[i].href = "old/" + links[i].getAttribute("href");
    script.src = "old/" + name + ".js";
  } else {
    document.getElementById("add-error").textContent = "This browser is too old for the karaoke app. Please use another device.";
    return;
  }
  document.body.appendChild(script);
})();
