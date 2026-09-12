(function () {
  try {
    var langKey = "fotility-language";
    var lang = localStorage.getItem(langKey);

    if (lang !== "en" && lang !== "fa") lang = "en";

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  } catch (_) {}
})();

(function () {
  try {
    var key = "fotility-theme";
    var legacy = "futbol-theme";

    var mode = localStorage.getItem(key);

    if (mode !== "light" && mode !== "dark" && mode !== "system") {
      mode = localStorage.getItem(legacy);

      if (mode !== "light" && mode !== "dark" && mode !== "system") {
        mode = "system";
      } else {
        localStorage.setItem(key, mode);
        localStorage.removeItem(legacy);
      }
    }

    var theme =
      mode === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : mode;

    document.documentElement.classList.toggle("light", theme === "light");
    document.documentElement.classList.toggle("dark", theme === "dark");

    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themeMode = mode;
    document.documentElement.style.colorScheme = theme;

    document.querySelector('meta[name="theme-color"]').content =
      theme === "light" ? "#f3f5f8" : "#06070A";
  } catch (_) {}
})();
