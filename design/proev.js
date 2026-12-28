/* @ds-bundle: __HEAD__ */
/* Gør elementerne i biblioteket trykbare. Appen bruger ikke denne fil. */
(function () {
  var one = function (el, cls) { [].forEach.call(el.parentNode.children, function (x) { x.classList.toggle(cls, x === el) }) }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, .shop-name')
    if (!b) return
    if (b.closest('.segmented, .seg, .week-jump, .picker-grid, .cal-grid, .rating-row')) return one(b, 'on')
    if (b.matches('.nav-item')) return one(b, 'active')
    if (b.closest('.stepper')) {
      var t = b.parentNode.querySelector('span'), n = parseInt(t.textContent, 10) + (b === b.parentNode.firstElementChild ? -1 : 1)
      if (n > 0) t.textContent = t.textContent.replace(/\d+/, n)
      return
    }
    var li = b.closest('.shop-list li')
    if (li && b.matches('.check, .shop-name')) {
      var c = li.querySelector('.check')
      c.innerHTML = li.classList.toggle('checked') ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>' : ''
      return
    }
    if (b.matches('[data-valg]')) b.classList.toggle('on')
  })
  window.Hapzer = {}
})()
