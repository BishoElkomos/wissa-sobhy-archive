(function () {
  var lang = window.ARCH_SEARCH_LANG;
  if (!lang) return;
  var input = document.getElementById('q');
  var list = document.getElementById('results');
  var count = document.getElementById('count');
  var filters = document.getElementById('filters');
  var facets = document.getElementById('facets');
  if (!input || !list) return;

  var LABEL = { ar: { all: 'كل شيء', page: 'صفحات', photo: 'صور', rec: 'تسجيلات', doc: 'وثائق' },
                en: { all: 'Everything', page: 'Pages', photo: 'Photos', rec: 'Recordings', doc: 'Documents' } }[lang];
  var T = { ar: { n: 'نتيجة', empty: 'لا نتائج بهذه الكلمة. جرّب كلمة أعم أو اسمًا أو سنة.', y: 'السنة', p: 'المكان', all: 'الكل',
                  near: 'مفيش نتيجة فيها كل الكلمات معًا — دي أقرب النتائج.' },
            en: { n: 'results', empty: 'No results. Try a broader word, a name or a year.', y: 'Year', p: 'Place', all: 'All',
                  near: 'No result has all the words — these are the closest.' } }[lang];
  var PLACE = { 'tanta': { ar: 'طنطا', en: 'Tanta' }, 'deir-mawas': { ar: 'ديرمواس', en: 'Deir Mawas' },
                'dalga': { ar: 'دلجا', en: 'Dalga' }, 'muharraq': { ar: 'دير المحرق', en: 'Al-Muharraq' } };

  function norm(t) {
    return (t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  var note = document.createElement('p');
  note.className = 'src-note';
  note.id = 'search-note';
  note.hidden = true;
  if (list.parentNode) list.parentNode.insertBefore(note, list);

  var data = [], kind = 'all', year = '', place = '';
  var q = new URLSearchParams(location.search);
  if (q.get('k')) kind = q.get('k');
  if (q.get('y')) year = q.get('y');
  if (q.get('pl')) place = q.get('pl');
  if (q.get('q')) input.value = q.get('q');

  function score(x, toks) {
    var s = 0, t = norm(x.t);
    for (var i = 0; i < toks.length; i++) {
      if (t.indexOf(toks[i]) > -1) s += 6;
      else if (x.n.indexOf(toks[i]) > -1) s += 1;
      else return -1;
    }
    if (x.k === 'rec') s += 1;
    return s;
  }

  // درجة أخف: تكفي كلمة واحدة من كلمات البحث (تُستخدم فقط لما مفيش نتيجة كاملة)
  function scoreAny(x, toks) {
    var s = 0, t = norm(x.t);
    for (var i = 0; i < toks.length; i++) {
      if (t.indexOf(toks[i]) > -1) s += 6;
      else if (x.n.indexOf(toks[i]) > -1) s += 1;
    }
    return s;
  }

  function render() {
    var toks = norm(input.value).split(' ').filter(function (t) { return t.length > 1 || /^[0-9]$/.test(t); });
    var rows = [], i, x, sc;
    for (i = 0; i < data.length; i++) {
      x = data[i];
      if (kind !== 'all' && x.k !== kind) continue;
      if (year && x.y !== year) continue;
      if (place && x.pl !== place) continue;
      sc = toks.length ? score(x, toks) : 0;
      if (sc < 0) continue;
      rows.push([sc, x]);
    }
    var near = false;
    if (!rows.length && toks.length > 1) {
      for (i = 0; i < data.length; i++) {
        x = data[i];
        if (kind !== 'all' && x.k !== kind) continue;
        if (year && x.y !== year) continue;
        if (place && x.pl !== place) continue;
        sc = scoreAny(x, toks);
        if (sc > 0) rows.push([sc, x]);
      }
      near = rows.length > 0;
    }
    if (note) { note.textContent = near ? T.near : ''; note.hidden = !near; }
    rows.sort(function (a, b) {
      if (b[0] !== a[0]) return b[0] - a[0];
      var ya = parseInt(a[1].y, 10) || 0, yb = parseInt(b[1].y, 10) || 0;
      return yb - ya;
    });
    var out = rows.slice(0, 80);
    count.textContent = out.length + ' ' + T.n;
    if (!out.length) { list.innerHTML = '<li class="search-empty">' + T.empty + '</li>'; return; }
    list.innerHTML = out.map(function (r) {
      var x = r[1];
      var href = x.p + (x.a ? '#' + x.a : '');
      var bits = [LABEL[x.k] || LABEL.page];
      if (x.y) bits.push(x.y);
      if (x.pl && PLACE[x.pl]) bits.push(PLACE[x.pl][lang] || x.pl);
      var snippet = x.x ? '<p>' + String(x.x).slice(0, 170).replace(/</g, '&lt;') + '</p>' : '';
      return '<li><span class="kind">' + bits.join(' · ') + '</span><div><h3><a href="' + href + '">' +
        String(x.t).replace(/</g, '&lt;') + '</a></h3>' + snippet + '</div></li>';
    }).join('');
  }

  function chips() {
    if (!facets) return;
    var ys = {}, ps = {};
    data.forEach(function (x) { if (x.y) ys[x.y] = 1; if (x.pl) ps[x.pl] = 1; });
    var years = Object.keys(ys).sort().reverse();
    var places = Object.keys(ps);
    var html = '';
    if (years.length) html += '<div class="hall-filter"><span class="hall-label">' + T.y + '</span>' +
      '<button class="hall-chip' + (year === '' ? ' on' : '') + '" data-f="year" data-v="">' + T.all + '</button>' +
      years.map(function (y) { return '<button class="hall-chip' + (year === y ? ' on' : '') + '" data-f="year" data-v="' + y + '">' + y + '</button>'; }).join('') + '</div>';
    if (places.length) html += '<div class="hall-filter"><span class="hall-label">' + T.p + '</span>' +
      '<button class="hall-chip' + (place === '' ? ' on' : '') + '" data-f="place" data-v="">' + T.all + '</button>' +
      places.map(function (p) { return '<button class="hall-chip' + (place === p ? ' on' : '') + '" data-f="place" data-v="' + p + '">' + ((PLACE[p] && PLACE[p][lang]) || p) + '</button>'; }).join('') + '</div>';
    facets.innerHTML = html;
    facets.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.getAttribute('data-f') === 'year') year = b.getAttribute('data-v'); else place = b.getAttribute('data-v');
      [].forEach.call(facets.querySelectorAll('button'), function (x) {
        if (x.getAttribute('data-f') === b.getAttribute('data-f')) x.classList.toggle('on', x === b);
      });
      render();
    });
  }

  if (filters) {
    [].forEach.call(filters.querySelectorAll('button'), function (x) { x.classList.toggle('on', x.getAttribute('data-kind') === kind); });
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
      if (x.l) return x.l === lang;
      var isEn = x.p === '/en' || x.p.indexOf('/en/') === 0;
      return (lang === 'en') === isEn;
    });
    chips(); render();
  });
})();
