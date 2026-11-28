// Recuerda el idioma que eliges en el selector (solo en tu navegador).
document.addEventListener('click', function (e) {
  var link = e.target && e.target.closest ? e.target.closest('a[data-lang]') : null;
  if (!link) return;
  try {
    localStorage.setItem('mimain.lang', link.getAttribute('data-lang'));
  } catch (err) {
    // Sin almacenamiento: no pasa nada, el enlace igual lleva al idioma elegido.
  }
});
