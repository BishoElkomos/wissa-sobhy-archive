(function () {
  var lang = window.ARCH_SEARCH_LANG;
  if (!lang) return;
  var input = document.getElementById('q');
  var list = document.getElementById('results');
  var count = document.getElementById('count');
  var filters = document.getElementById('filters');
  if (!input || !list) return;

  var LABEL = { ar: { all: 'كل شيء', page: 'صفحات', photo: 'صور', rec: 'تسجيلات', doc: 'وثائق' },
                en: { all: 'Everything', page: 'Pages', photo: 'Photos', rec: 'Recordings', doc: 'Documents' } }[lang];
  var T = { ar: { n: 'نتيجة', empty: 'لا نتائج بهذه الكلمة. جرّب كلمة أعم أو اسمًا.' },
            en: { n: 'results', empty: 'No results for that word. Try a broader term or a name.' } }[lang];

  function norm(t) {
    return (t || '').replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  var data = [], kind = 'all';

  function render() {
    var nq = norm(input.value);
    var rows = data.filter(function (x) {
      if (kind !== 'all' && x.k !== kind) return false;
      if (!nq) return true;
      return x.n.indexOf(nq) > -1 || norm(x.x).indexOf(nq) > -1;
    }).slice(0, 60);
    count.textContent = rows.length + ' ' + T.n;
    if (!rows.length) { list.innerHTML = '<li class="search-empty">' + T.empty + '</li>'; return; }
    list.innerHTML = rows.map(function (r) {
      var href = r.p + (r.a ? '#' + r.a : '');
      var snippet = (r.k === 'page' || r.k === 'rec' || r.k === 'photo') && r.x
        ? '<p>' + String(r.x).slice(0, 180).replace(/</g, '&lt;') + '</p>' : '';
      return '<li><span class="kind">' + (LABEL[r.k] || LABEL.page) + '</span><div><h3><a href="' + href + '">' +
        String(r.t).replace(/</g, '&lt;') + '</a></h3>' + snippet + '</div></li>';
    }).join('');
  }

  if (filters) {
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      kind = b.getAttribute('data-kind');
      [].forEach.call(filters.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
      render();
    });
  }
  input.addEventListener('input', render);

  fetch('/search.json').then(function (r) { return r.json(); }).then(function (all) {
    data = all.filter(function (x) {
      var isEn = x.p === '/en' || x.p.indexOf('/en/') === 0;
      return (lang === 'en') === isEn;
    });
    render();
  });
})();
