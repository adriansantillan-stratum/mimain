// Solo en la portada en español: si el navegador está en otro idioma y nunca elegiste uno,
// lleva a /en/ o /pt/ (igual que la app, que sigue el idioma del teléfono).
(function () {
  try {
    if (localStorage.getItem('mimain.lang')) return;
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    if (!l || l.indexOf('es') === 0) return;
    location.replace(l.indexOf('pt') === 0 ? '/pt/' : '/en/');
  } catch (e) {
    // Sin almacenamiento: se queda en español.
  }
})();
