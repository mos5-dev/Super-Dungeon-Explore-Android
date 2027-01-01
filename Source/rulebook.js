// Offline reader. Page numbers, art and the quick reference all follow the
// supplied first edition v1.5 PDF. Nothing in this view mutates the game or its save.
const rulebook = (() => {
  const titles = [
    '',
    'Front cover',
    'Map of Crystalia',
    'The realms of Crystalia',
    'Credits & introduction',
    'Game components',
    'Counters, cards & game size',
    'Choosing your models',
    'Preparing the adventure',
    'Setup diagram',
    'Overview & initiative',
    'Turns & opening chests',
    'Spawning & winning the game',
    'Dungeon tiles',
    'Adventure tracker',
    'Power gauge & treasure',
    'Dice, hearts & potions',
    'Reading a stat card',
    'Model types & Shapeshift',
    'Special abilities & actions',
    'Potions & timing',
    'Equipment, skulls & platforms',
    'Combat',
    'Distance effects & line of sight',
    'Area attacks & Burst',
    'Cross, Lance & Spray',
    'Sweep, Wave, Aura & Compel',
    'Pull, Push & status effects',
    'Boss fight',
    'Timeout & victory',
    'Status effects',
    'Quick reference',
    'Back cover',
    'FAQ · Actions, areas & combat',
    'FAQ · Equipment & potions',
    'FAQ · Shapeshift & status effects',
    'FAQ · Abilities & terrain',
    'Von Drakk Manor · Adventure effects',
    'Succubus Vandella · Companion pack',
    'Vandella · Demon mini-boss',
    'Temptress Perfume · Treasure'
  ]
  titles.push(...folioTitles)
  const lastPage = rulePages.length - 1
  const chapters = {
    1: 'Crystalia',
    5: 'Game setup',
    10: 'Quick play',
    13: 'Expanded rules',
    30: 'Quick reference', 33: 'FAQ · November 2013', 37: 'Von Drakk Manor',41:'Caverns of Roxor',45:'Forgotten King',51:'Classic',87:'Arcade',131:'Explorer’s Handbook',155:'King errata',158:'Super Ninja Ambush!'
  }
  const section = (n) =>
    chapters[
      Object.keys(chapters)
        .filter((x) => +x <= n)
        .pop()
    ]
  const quick = [8, 10, 22, 23, 28, 30, 31, 33, 37, 38,41,45,51,87,158]
  const icons = {
    book: 'M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15',
    index: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
    search: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    close: 'M5 5l14 14M5 19 19 5',
    prev: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    page: 'M5 2h10l4 4v16H5ZM8 17l3-5 2 3 2-2 2 4H8ZM10 8h.3',
    zoom: 'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M6 10h8m-4-4v8',
    add: 'M4 12h16M12 4v16',
    subtract: 'M4 12h16'
  }
  const icon = (k) =>
    '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="' +
    icons[k] +
    '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  const button = () => btn('rulebook', icon('book') + 'Rulebook', 'readBook')
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const control = (id, label, content) =>
    '<button type="button" data-book="' +
    id +
    '" aria-label="' +
    esc(label) +
    '" title="' +
    esc(label) +
    '">' +
    content +
    '</button>'
  const ref = (page, label) => control('go ' + page, 'Page ' + page + ' · ' + titles[page], label)
  // Insets use the very same page textures as Original. Coordinates are in a
  // 260-unit square, anchored before the corresponding line of printed text.
  const artBoxes = {
    2: {0: ["World map of Crystalia", "map"]},
    4: {1: ["Super Dungeon Explore", "side", 23, 3, 117, 58], 11: ["Publishers", "side", 17, 220, 127, 245], 13: ["Candy & Cola", "side", 156, 5, 240, 88]},
    5: {38: ["Rulebook", "token", 130, 15, 168, 53], 40: ["Dice", "token", 127, 54, 170, 94], 42: ["Dungeon tile", "token", 130, 99, 167, 135], 44: ["Adventure tracker", "token", 130, 136, 167, 171], 46: ["Wound counter", "token", 130, 183, 167, 221]},
    6: {0: ["Potion counter", "token", 17, 10, 48, 43], 2: ["Status counters", "token", 16, 44, 53, 98], 4: ["Hero and Consul counters", "token", 15, 99, 51, 143], 6: ["Loot deck", "token", 17, 145, 47, 183], 8: ["Treasure deck", "token", 17, 184, 47, 224], 10: ["Hero and Monster cards", "side", 136, 10, 240, 62]},
    7: {2: ["The adventuring party", "side", 4, 61, 134, 200]},
    8: {4: ["Adventure tracker", "side", 15, 130, 124, 239]},
    9: {0: ["Example setup with five heroes", "wide", 12, 12, 249, 241]},
    10: {11: ["Consul", "token", 188, 7, 241, 72]},
    11: {8: ["Treasure chest", "token", 45, 162, 95, 207], 10: ["Candy & Cola", "side", 140, 5, 239, 67]},
    12: {13: ["Starfire in the dungeon", "wide", 56, 137, 205, 260]},
    13: {2: ["Six dungeon tile examples", "side", 14, 71, 126, 240], 9: ["Difficult terrain", "side", 183, 73, 245, 135]},
    14: {1: ["Adventure tracker", "side", 15, 17, 125, 127], 9: ["Loot deck", "token", 209, 13, 259, 66], 17: ["Cola", "token", 185, 182, 245, 249]},
    15: {0: ["Power gauge levels", "side", 11, 14, 124, 54], 18: ["Treasure cards", "side", 129, 157, 249, 228]},
    16: {1: ["Dragon Priest", "side", 129, 1, 249, 159], 12: ["Die side key", "wide", 133, 160, 246, 227]},
    17: {20: ["Annotated Hero and Monster cards", "wide", 15, 162, 245, 241]},
    18: {19: ["Deeproot Druid and Angry Bear", "side", 166, 178, 248, 241]},
    20: {1: ["Ember Mage", "token", 28, 1, 118, 90], 15: ["Claw Tribe Barbarian and Hearthsworn Fighter", "side", 134, 148, 245, 246]},
    21: {1: ["Equipment slots on a Hero card", "side", 70, 18, 133, 105], 4: ["Four equipment symbols", "wide", 15, 114, 125, 145]},
    23: {4: ["Counting missile range", "wide", 15, 105, 126, 131], 5: ["Line of sight through the dungeon", "side", 133, 59, 244, 134], 9: ["Hookshot path", "side", 144, 170, 235, 242], 10: ["Glimmerdusk Ranger", "side", 15, 154, 126, 241]},
    24: {15: ["Burst examples", "side", 135, 118, 244, 237]},
    25: {1: ["Cross examples", "side", 24, 51, 117, 241], 3: ["Lance examples", "side", 142, 52, 237, 136], 5: ["Spray examples", "side", 135, 166, 245, 241]},
    26: {1: ["Sweep examples", "side", 15, 51, 125, 117], 3: ["Wave", "side", 65, 119, 125, 179], 5: ["Aura", "side", 65, 181, 125, 241], 11: ["Compel", "side", 142, 103, 237, 219]},
    27: {1: ["Pull", "side", 37, 56, 105, 113], 4: ["Push", "side", 21, 158, 120, 225], 6: ["Cola", "token", 189, 6, 245, 74]},
    28: {1: ["Starfire", "side", 133, 14, 245, 110], 8: ["Cola", "token", 59, 162, 125, 246]},
    29: {12: ["Candy", "token", 131, 19, 249, 116], 13: ["Gold hoard", "side", 127, 149, 248, 233]},
    38: {1: ['Succubus Vandella, front and rear', 'wide', 12.6, 62, 247.4, 160.7]},
    39: {1: ['Vandella’s mini-boss card', 'wide', 12.6, 49.2, 247.4, 208.7]},
    40: {1: ['Temptress Perfume card', 'wide', 12.6, 49.2, 247.4, 208.7]}
  }
  const ribbons = {
    7: [3],
    10: [11],
    11: [10],
    14: [17],
    21: [19],
    27: [6],
    28: [8],
    29: [12],
    30: [37],
    31: [23]
  }
  const notes = { 8: [9], 10: [10], 11: [9], 22: [12,21] }
  const storage = 'sde.firstEdition.reader'
  const narrow = window.matchMedia('(max-width: 820px)')
  let page = 1,
    font = 1,
    original = false,
    focusArt = null,
    zoom = 1,
    match = '',
    returnFocus = null
  const root = () => $('bookReader')
  const active = () => !!root() && modal.open
  const get = (key) => root().querySelector('[data-book="' + key + '"]')
  const memory = () => {
    try {
      localStorage.setItem(storage, JSON.stringify({ page, font }))
    } catch {}
  }
  const tidy = (line) => line.replace(/^#+\s+|^ *- /, '').replace(/^!\[(.+)\]\(.+\)$/, '$1')
  function highlight(line) {
    if (!match) return esc(line)
    const escaped = match.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
    return line
      .split(new RegExp('(' + escaped + ')', 'ig'))
      .map((v, i) => (i % 2 ? '<mark>' + esc(v) + '</mark>' : esc(v)))
      .join('')
  }
  // Preserve the transcript for search and screen readers. Draw the examples
  // with the same die faces that players see on the table.
  function token(label) {
    const tag = label.slice(1, -1)
    if (match && label.toLowerCase().includes(match.toLowerCase())) return highlight(label)
    const badge = /^([12]) (blue AP|red AP|AP|action point)$/.exec(tag)
    const symbols = { speed: 'SPD', AP: 'AP', skull: '☠', 'blue action icon': '', 'red attack icon': '' }
    const name = esc(tag)
    if (badge || Object.hasOwn(symbols, tag)) {
      const color = tag.includes('blue') ? 'blue' : tag.includes('red') ? 'red' : 'silver'
      const value = badge ? badge[1] + (color === 'silver' ? ' AP' : '') : symbols[tag]
      return (
        '<span class="bookCost ' +
        color +
        '" role="img" aria-label="' +
        name +
        '" title="' +
        name +
        '">' +
        value +
        '</span>'
      )
    }
    let result = ''
    for (const item of tag.split(', ')) {
      const count = /^(\+?)(\d) (blue|red|green|white)(?: die)?$/.exec(item)
      const face = /^(blue|red|green) (?:blank|(\d) stars?)$/.exec(item)
      if (count) {
        const [, plus, num, color] = count
        result +=
          plus +
          (color === 'white'
            ? '<i class="bookStatic">' + num + '★</i>'
            : ('<img alt="" src="' + dieFace(color[0].toUpperCase(), 0) + '">').repeat(+num))
      } else if (face)
        result += '<img alt="" src="' + dieFace(face[1][0].toUpperCase(), Number(face[2] || 0)) + '">'
      else return highlight(label)
    }
    return (
      '<span class="bookDice" role="img" aria-label="' + name + '" title="' + name + '">' + result + '</span>'
    )
  }
  function ink(line) {
    const parts = line.replace(/pg 10, 15\b/g, 'pg 10, pg 15').split(/(\[[^\]]+\]|\bpg\.? \d+\b)/gi)
    return parts
      .map((s, i) =>
        i % 2 === 0 ? highlight(s) : s[0] === '[' ? token(s) : ref(Number(s.split(' ')[1]), highlight(s))
      )
      .join('')
  }
  function frame(n, spec) {
    const [title, kind, x = 0, y = 0, r = 260, b = n > 32 ? 336.47 : 260] = spec
    if (kind === 'map') return '<span class="bookMap">' + art('book-2', '', title) + art('book-3') + '</span>'
    return (
      '<span class="bookWindow" style="aspect-ratio:' +
      (r - x) +
      ' / ' +
      (b - y) +
      '"><img data-art="book-' +
      n +
      '" alt="' +
      esc(title) +
      '" style="width:' +
      26000 / (r - x) +
      '%;left:' +
      (-100 * x) / (r - x) +
      '%;top:' +
      (-100 * y) / (b - y) +
      '%"></span>'
    )
  }
  function illustration(n, i) {
    const spec = artBoxes[n]?.[i]
    if (!spec) return ''
    return (
      '<button data-book="detail ' +
      i +
      '" aria-label="Enlarge ' +
      esc(spec[0]) +
      '" class="bookPlate ' +
      spec[1] +
      '">' +
      frame(n, spec) +
      '<i>' +
      icon('zoom') +
      '</i></button>'
    )
  }
  function format(n) {
    const lines = rulePages[n]
    if(n>40)return '<div class="bookCover">'+control('detail cover','Enlarge '+titles[n],frame(n,[titles[n],'full']))+'</div>'
    if (n === 1 || n === 32)
      return (
        '<div class="bookCover">' +
        control('detail cover', 'Enlarge ' + titles[n], frame(n, [titles[n], 'full'])) +
        (n === 1
          ? '<div class="bookJumps"><h3>Quick links</h3>' +
            quick.map((p) => ref(p, '<em>' + p + '</em>' + titles[p] + icon('next'))).join('') +
            '</div>'
          : '') +
        '</div>'
      )
    let out =
      '<article class="bookPaper page' +
      n +
      '"><div class="bookChapter">' +
      section(n) +
      '<i></i>' +
      String(n).padStart(2, '0') +
      '</div>'
    const headline = lines[0].startsWith('## ') && ![3, 6, 12, 15, 18, 19, 21, 23, 25, 26, 27, 29].includes(n)
    out += '<h1>' + ink(headline ? tidy(lines[0]) : titles[n]) + '</h1>'
    if (n === 30) out += '<div class="bookStatuses">'
    for (let i = headline ? 1 : 0; i < lines.length; i++) {
      const line = lines[i],
        s = tidy(line)
      const ill = illustration(n, i)
      if (n === 2 || (n === 9 && i === 0)) {
        out += ill
        continue
      }
      if (n === 17 && (i === 20 || i === 22)) {
        out += ill + '<h3>' + ink(s.split('. ')[1].slice(0, -1)) + '</h3>'
        continue
      }
      if (n === 30 && line.startsWith('### ')) {
        const id = tidy(lines[i + 1])
        out +=
          '<section>' +
          art('status-' + id, '', id) +
          '<div><h3>' +
          ink(s) +
          '</h3><p>' +
          ink(lines[i + 2]) +
          '</p></div></section>'
        i += 2
        continue
      }
      if (n === 30 && i === 37) out += '</div>'
      if (line.startsWith('## ')) {
        out += '<h3>' + ink(s) + '</h3>' + ill
      } else if (ribbons[n]?.includes(i)) {
        out += '<div class="bookRibbon">' + ill + '<p>' + ink(s) + '</p></div>'
      } else if (notes[n]?.includes(i) || /^\[\d (red|blue) AP\]/.test(s)) {
        out += '<div class="bookNote">' + ill + '<p>' + ink(s) + '</p></div>'
      } else if (/^\s*- /.test(line)) {
        out += ill + '<div class="bookBullet' + (line.startsWith(' ') ? ' sub' : '') + '">' + ink(s) + '</div>'
      } else {
        out += ill + '<p' + (/^Example/.test(s) ? ' class="bookExample"' : '') + '>' + ink(s) + '</p>'
      }
    }
    out += illustration(n, lines.length)
    if (n === 2) out += ref(3, 'Explore the ten realms ' + icon('next'))
    return out + '<div class="bookFolio"><i></i>' + n + '<i></i></div></article>'
  }

  const pageList = rulePages.map((lines, n) => (n ? [titles[n], ...lines.map(tidy)].join(' ') : ''))
  const pageQuery = (s) => Number(/^(?:page\s*|#\s*)?0*([1-9]\d*)$/i.exec(s)?.[1]) || 0
  function contents() {
    const term = $('bookFind').value.trim().toLowerCase()
    const shelf = $('bookIndex'),
      number = pageQuery(term)
    let html = ''
    for (let n = 1; n <= lastPage; n++) {
      const text = pageList[n],
        pos = text.toLowerCase().indexOf(term)
      if (number ? n !== number : term && pos < 0) continue
      if (!term && chapters[n]) html += '<h3>' + chapters[n] + '</h3>'
      const start = Math.max(0, pos - 28)
      const snippet =
        !number && term && pos >= 0
          ? '<small>' +
            (start ? '…' : '') +
            esc(text.slice(start, pos)) +
            '<mark>' +
            esc(text.slice(pos, pos + term.length)) +
            '</mark>' +
            esc(text.slice(pos + term.length, pos + term.length + 54)) +
            '…</small>'
          : ''
      html +=
        '<button data-book="go ' +
        n +
        '"' +
        (n === page ? ' aria-current="page"' : '') +
        '><em>' +
        String(n).padStart(2, '0') +
        '</em><span>' +
        titles[n] +
        snippet +
        '</span></button>'
    }
    shelf.innerHTML = html || '<p>No pages found. Try a different word or a page number.</p>'
    shelf.scrollTop = 0
    const chosen = shelf.querySelector('[aria-current]')
    if (chosen && !term) shelf.scrollTop = Math.max(0, chosen.offsetTop - shelf.clientHeight / 2)
  }
  function drawer(on) {
    root().classList.toggle('showIndex', on)
    get('index').setAttribute('aria-expanded', String(on))
    $('bookBody').inert = on && narrow.matches
    if (on) contents()
  }
  function showPage(n) {
    page = Math.max(1, Math.min(lastPage, n))
    const area = $('bookPage')
    area.style.setProperty('--fontStep', font)
    area.classList.toggle('bookScan', original)
    area.innerHTML = original
      ? control(
          'detail cover',
          'Enlarge original page ' + n,
          frame(page, [titles[page], 'full']) + '<i>' + icon('zoom') + '</i>'
        )
      : format(page)
    hydrate(area)
    area.scrollTop = 0
    const hit = area.querySelector('mark')
    if (hit && !original)
      area.scrollTop = Math.max(0, hit.getBoundingClientRect().top - area.getBoundingClientRect().top - 72)
    get('prev').disabled = page === 1
    get('next').disabled = page === lastPage
    get('text').disabled = original || [1, 2, 32].includes(page)
    get('text').title = 'Text size · ' + ['Small', 'Medium', 'Large', 'Extra large'][font]
    get('mode').innerHTML = original ? icon('book') + 'Read' : icon('page') + 'Original'
    get('mode').setAttribute('aria-pressed', String(original))
    get('mode').setAttribute('aria-label', original ? 'Read text' : 'Show original page')
    get('mode').title = original ? 'Read text' : 'Show original page'
    $('bookNumber').textContent = page + ' / ' + lastPage
    $('bookPage').setAttribute('aria-label', titles[page] + ' · Page ' + page)
    contents()
    memory()
  }
  function resizeView(z, anchor, destination) {
    const surface = $('bookPan'),
      image = $('bookZoomImage')
    if (!image) return
    const w = surface.clientWidth,
      h = surface.clientHeight,
      ratio = focusArt.ratio
    const c = anchor || [w / 2, h / 2],
      before = image.getBoundingClientRect(),
      box = surface.getBoundingClientRect()
    const fx = (c[0] + box.left - before.left) / before.width,
      fy = (c[1] + box.top - before.top) / before.height
    zoom = Math.min(5, Math.max(1, z))
    const width = Math.round(Math.min(w, h * ratio) * zoom)
    image.style.width = width + 'px'
    image.style.height = Math.round(width / ratio) + 'px'
    const [x, y] = destination || c
    surface.scrollTo(Math.max(0, width * fx - x), Math.max(0, (width / ratio) * fy - y))
    get('minus').disabled = zoom === 1
    get('plus').disabled = zoom === 5
    get('fit').textContent = Math.round(zoom * 100) + '%'
  }
  function enlarge(key) {
    const spec = key === 'cover' ? [titles[page], 'full', 0, 0, 260, page > 32 ? 336.47 : 260] : artBoxes[page][key]
    focusArt = { key, ratio: spec[1] === 'map' ? 1.49 : (spec[4] - spec[2]) / (spec[5] - spec[3]) }
    $('bookBase').inert = true
    const win = $('bookDetail')
    win.innerHTML =
      '<div class="bookBar"><b>' +
      esc(spec[0]) +
      '</b>' +
      control('done', 'Return to page', icon('close')) +
      '</div>' +
      '<div id="bookPan" tabindex="0"><div id="bookZoomImage">' +
      frame(page, spec) +
      '</div></div>' +
      '<div class="bookFoot">' +
      control('minus', 'Zoom out', icon('subtract')) +
      control('fit', 'Fit to screen', '100%') +
      control('plus', 'Zoom in', icon('add')) +
      '</div>'
    win.hidden = false
    hydrate(win)
    resizeView(1)
    get('done').focus({ preventScroll: true })
    const surface = $('bookPan')
    surface.ondblclick = (e) => {
      const b = surface.getBoundingClientRect()
      resizeView(zoom > 1 ? 1 : 2.5, [e.clientX - b.left, e.clientY - b.top])
    }
    surface.onpointerdown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      surface.setPointerCapture(e.pointerId)
      const sx = e.clientX + surface.scrollLeft,
        sy = e.clientY + surface.scrollTop
      surface.onpointermove = (ev) => surface.scrollTo(sx - ev.clientX, sy - ev.clientY)
      surface.onlostpointercapture = () => {
        surface.onpointermove = null
      }
    }
  }
  function closeArt() {
    const key = focusArt.key
    focusArt = null
    $('bookDetail').hidden = true
    $('bookDetail').replaceChildren()
    $('bookBase').inert = false
    get('detail ' + key)?.focus({ preventScroll: true })
  }
  function exit() {
    focusArt = null
    match = ''
    original = false
    modal.removeAttribute('aria-labelledby')
    const source = returnFocus
    returnFocus = null
    const outcome = closeLayer()
    if (source?.isConnected) source.focus({ preventScroll: true })
    return outcome
  }
  function back() {
    if (focusArt) {
      closeArt()
      return 'illustration'
    }
    if (narrow.matches && root().classList.contains('showIndex')) {
      drawer(false)
      get('index').focus()
      return 'contents'
    }
    if (original) {
      original = false
      showPage(page)
      return 'reading'
    }
    return exit()
  }
  function change(delta) {
    if (page + delta < 1 || page + delta > lastPage) return
    match = ''
    $('bookFind').value = ''
    showPage(page + delta)
  }
  function select(n) {
    const term = $('bookFind').value.trim()
    match = pageQuery(term) ? '' : term
    if (match) original = false
    drawer(false)
    showPage(n)
    $('bookPage').focus({ preventScroll: true })
  }
  function handle(e) {
    const el = e.target.closest('[data-book]')
    if (!el || el.disabled) return
    const [cmd, id] = el.dataset.book.split(' ')
    switch (cmd) {
      case 'index':
        return drawer(!root().classList.contains('showIndex'))
      case 'close':
        return exit()
      case 'go':
        if (!el.closest('#bookIndex')) $('bookFind').value = ''
        return select(+id)
      case 'prev':
        return change(-1)
      case 'next':
        return change(1)
      case 'mode':
        original = !original
        return showPage(page)
      case 'text': {
        const pane = $('bookPage'),
          fraction = pane.scrollTop / pane.scrollHeight
        font = (font + 1) % 4
        showPage(page)
        pane.scrollTop = fraction * pane.scrollHeight
        return
      }
      case 'detail':
        return enlarge(id)
      case 'done':
        return closeArt()
      case 'plus':
        return resizeView(zoom + 0.5)
      case 'minus':
        return resizeView(zoom - 0.5)
      case 'fit':
        return resizeView(1)
    }
  }
  function open() {
    try {
      const saved = JSON.parse(localStorage.getItem(storage))
      if (Number.isInteger(saved?.page) && saved.page >= 1 && saved.page <= lastPage) page = saved.page
      if ([0, 1, 2, 3].includes(saved?.font)) font = saved.font
    } catch {}
    returnFocus = document.activeElement
    show('Rulebook', '')
    modal.className = 'rulebook'
    modal.setAttribute('aria-labelledby', 'bookTitle')
    modal.innerHTML =
      '<div id="bookReader"><div id="bookBase"><div class="bookBar">' +
      '<b id="bookTitle">' +
      icon('book') +
      'Rulebook <small>First edition</small></b>' +
      control('index', 'Contents and search', icon('search') + 'Contents') +
      control('close', 'Close rulebook', icon('close')) +
      '</div>' +
      '<div id="bookShelf"><label>' +
      icon('search') +
      '<input id="bookFind" type="search" autocomplete="off" placeholder="Search rules or page #" aria-label="Search rules or page number"></label>' +
      '<div id="bookIndex" role="navigation" aria-label="Table of contents"></div></div>' +
      '<div id="bookBody"><div id="bookPage" role="region" tabindex="0"></div><div class="bookFoot">' +
      control('prev', 'Previous page', icon('prev')) +
      '<b id="bookNumber" aria-live="polite"></b>' +
      control('next', 'Next page', icon('next')) +
      '<i></i>' +
      control('text', 'Change text size', 'Aa') +
      control('mode', 'Show original page', icon('page') + 'Original') +
      '</div></div></div><div id="bookDetail" hidden></div></div>'
    root().onclick = handle
    bindMagnifier(
      root(),
      () => $('bookPan'),
      () => zoom,
      resizeView,
      (target) => {
        const entry = target.closest('[data-book^="detail "]')
        if (focusArt || !entry) return false
        enlarge(entry.dataset.book.split(' ')[1])
        return true
      }
    )
    $('bookFind').oninput = contents
    $('bookFind').onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        $('bookIndex').querySelector('button')?.click()
      }
    }
    root().onkeydown = (e) => {
      if (e.target.tagName === 'INPUT' || e.altKey || e.metaKey || e.ctrlKey || focusArt) return
      if (['ArrowLeft', 'ArrowRight'].includes(e.key) && !$('bookBody').inert) {
        e.preventDefault()
        change(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    drawer(false)
    showPage(page)
    $('bookPage').focus({ preventScroll: true })
  }
  window.addEventListener('resize', () => {
    if (!active()) return
    if (!narrow.matches) drawer(false)
    if (focusArt) resizeView(zoom)
  })
  return { open, back, button }
})()
