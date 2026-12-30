// Motyw (ciemny albo jasny) ustawiony, zanim narysuje się ekran: inaczej przy starcie mignęłyby nie te kolory.
// Zasady są te same co w src/lib/theme.ts, pilnuje tego src/lib/theme.test.ts. To osobny plik, bo zasady bezpieczeństwa
// strony (Content Security Policy w vite.config.ts) nie pozwalają na skrypt wpisany w index.html.
(function () {
  var choice = null;
  try {
    choice = localStorage.getItem('pf:motyw');
  } catch (e) {
    // Bez pamięci przeglądarki zostaje motyw telefonu.
  }
  var dark = choice === 'ciemny' || (choice !== 'jasny' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  var bar = document.querySelector('meta[name="theme-color"]');
  if (bar) bar.setAttribute('content', dark ? '#141614' : '#f3f2ee');
})();
