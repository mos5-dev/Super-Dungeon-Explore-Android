// Reading order matches the supplied Loot and Treasure photographs.
const facets = {
  R: ['Top', '#fa4269', 'M50 1 98 50 50 99 2 50Z'],
  I: ['Bottom', '#258dff', 'M50 3A47 47 0 1 1 49.99 3Z'],
  W: ['Left', '#ff8e21', 'M27 6H73L98 50 73 94H27L2 50Z'],
  A: ['Right', '#23ca74', 'M6 6H94V94H6Z']
}
const slotWord = (k) => slots[k] + ' · ' + facets[k][0]
const jewel = (k) => art('jewel' + k, 'jewel', slotWord(k))
function gems() {
  for (const [k, [, color, d]] of Object.entries(facets)) {
    ART['jewel' + k] = svg(
      100,
      100,
      '<path d="' +
        d +
        '" stroke="#290d2c" stroke-width="7" fill="' +
        color +
        '"/><path d="' +
        d +
        '" stroke="#fff09b" fill="none" stroke-width="4"/><path d="' +
        d +
        '" transform="translate(17 17) scale(.66)" fill="#101336" opacity=".48"/><path d="M14 48 50 9 81 26 44 38 31 60Z" fill="#fff" opacity=".63"/><path d="M53 35 71 63 46 78Z" fill="#fff" opacity=".26"/>'
    )
  }
}
const designs =
  'robe time knife staff sword helm fist boots hood shieldRune fist shield shieldRune fist shieldRune mind armor fist sword mind torq knife paw paw mind charm paw mind boots heart shieldRune staff axe gaunt shield shieldRune hammer charm armor sword axe paw gaunt fist mind mace hand paw'.split(
    ' '
  )
const treasureDesigns =
  'goo feather mind boo sword lance paw armor paw hood fists hammer bow shard fist gold candle shieldRune horn shield shieldRune boo sword scale robe robe boots gem mind heart fist'.split(
    ' '
  )
function equipmentImage(c, idx, key) {
  const steel = 'url(#steel)',
    gold = 'url(#gold)',
    magic = 'url(#gem)',
    leather = '#742b3b',
    ink = '#26152f',
    white = '#fffee3'
  const hue = [
    205, 48, 257, 295, 187, 16, 8, 184, 264, 178, 8, 199, 205, 28, 205, 264, 31, 343, 13, 188, 223, 84, 288,
    184, 188, 336, 45, 321, 134, 0, 150, 283, 340, 9, 22, 150, 189, 336, 133, 137, 216, 288, 197, 28, 264, 35,
    112, 184
  ][idx % 48]
  const tint =
    c.slot === 'R'
      ? [
          29, 193, 263, 22, 192, 7, 163, 21, 163, 284, 24, 14, 347, 203, 12, 43, 32, 201, 9, 304, 201, 22, 174,
          6, 221, 272, 22, 93, 263, 356, 12
        ][idx]
      : hue
  const col = 'hsl(' + tint + ',80%,55%)',
    dark = 'hsl(' + tint + ',62%,23%)',
    lit = 'hsl(' + tint + ',94%,82%)'
  const grad = (id, a, b, z) =>
    '<linearGradient id="' +
    id +
    '" x1="0" y1="0" x2="1" y2=".27"><stop stop-color="' +
    a +
    '"/><stop offset=".32" stop-color="' +
    b +
    '"/><stop offset=".52" stop-color="' +
    z +
    '"/><stop offset=".76" stop-color="' +
    a +
    '"/><stop offset="1" stop-color="' +
    b +
    '"/></linearGradient>'
  let s =
    '<defs>' +
    grad('steel', '#6976ad', '#d1f4ff', '#ffffff') +
    grad('gold', '#975224', '#ffd05f', '#fffaca') +
    grad('gem', dark, col, lit) +
    '<radialGradient id="halo"><stop stop-color="' +
    col +
    '" stop-opacity=".78"/><stop offset="1" stop-color="' +
    dark +
    '" stop-opacity="0"/></radialGradient></defs>'
  const path = (d, f = steel, w = 4, b = ink) =>
    '<path d="' +
    d +
    '" fill="' +
    f +
    '" stroke="' +
    b +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round" stroke-linejoin="round"/>'
  const dot = (x, y, r, f = gold, b = ink, w = 3) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    f +
    '" stroke="' +
    b +
    '" stroke-width="' +
    w +
    '"/>'
  const group = (p, t) => '<g transform="' + t + '">' + p + '</g>'
  const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const twins = (x) => x + group(x, 'translate(240 0) scale(-1 1)')
  const gem = (x, y, z = 1) =>
    group(
      path('M0 -25 18 -8 14 13 0 25 -14 13 -18 -8Z', magic, 3, '#ffdb81') +
        path('M-13 -8 0 -19 -4 0Z', white, 0) +
        path('M0 19 13 -6 -2 2Z', dark, 0),
      'translate(' + x + ' ' + y + ') scale(' + z + ')'
    )
  const spark = path('M0 -12 3 -3 10 0 3 3 0 12 -3 3 -10 0 -3 -3Z', white, 0)
  s +=
    dot(120, 122, 116, 'url(#halo)', 'none') +
    rep(16, (i) =>
      group(
        path('M115 116 117 9 126 17Z', lit, 0).replace('<path', '<path opacity=".105"'),
        'rotate(' + i * 22.5 + ' 120 120)'
      )
    ) +
    rep(4, (i) =>
      group(
        spark,
        'translate(' +
          [33, 192, 59, 205][i] +
          ' ' +
          [96, 57, 181, 164][i] +
          ') scale(' +
          (i % 2 ? 0.65 : 0.96) +
          ')'
      )
    )
  const shaft =
    path('M111 82H129L126 220 114 222Z', leather) +
    rep(6, (j) => path('M111 ' + (141 + j * 12) + 'l17 -6', 'none', 3, '#ef9853')) +
    dot(120, 220, 10)
  const guard =
    path('M64 137 83 146 112 137H128L157 146 176 137 158 162 120 156 82 162Z', gold) + gem(120, 148, 0.7)
  const armor =
    twins(
      path('M119 69 82 33 45 49 29 94 63 106 76 174 120 203Z', steel) +
        path('M85 34Q35 31 25 90L71 101 85 66Z', magic) +
        path('M25 90L74 100 71 111 21 98Z', gold) +
        path('M70 94Q96 77 120 115V170L80 153Z', magic) +
        path('M78 162 120 183V195L76 176Z', gold)
    ) + gem(120, 113, 1.15)
  let obj = ''
  switch (key) {
    case 'sword':
    case 'knife':
    case 'lance':
      obj =
        shaft +
        path(
          key === 'knife'
            ? 'M105 146Q127 119 82 49Q164 71 135 147Z'
            : key === 'lance'
              ? 'M90 140 120 4 150 140 120 149Z'
              : 'M100 145 102 58 120 7 138 58 140 145Z',
          steel
        ) +
        path(
          key === 'knife' ? 'M120 143Q138 100 99 66Q154 109 130 143Z' : 'M120 18 133 61 131 145 120 143Z',
          magic,
          1
        ) +
        guard
      if (tint === 13) obj += twins(path('M98 124 Q72 104 84 58L92 79 94 34 104 83Z', magic, 2, '#ffbf34'))
      if (tint === 137) obj += path('M109 136Q156 125 117 101T128 65', 'none', 7, col)
      break
    case 'bow':
      obj =
        path(
          'M72 20Q154 32 144 70Q143 99 179 120Q143 141 144 170Q154 208 72 220L107 187 119 159 112 120 119 81 107 53Z',
          gold
        ) +
        path('M72 20 51 120 72 220M55 120H206', 'none', 3, white) +
        path('M188 105L224 120 188 135Z', steel) +
        path('M118 58 174 72 142 88 163 103 131 96Z', magic) +
        gem(148, 120, 0.85)
      break
    case 'staff':
    case 'candle':
      obj =
        shaft + path('M82 42Q61 108 120 132Q179 108 158 42L144 90 120 104 96 90Z', gold) + gem(120, 63, 1.62)
      if (key === 'candle')
        obj =
          path('M96 85H144V183H96Z', '#fff2b1') +
          path('M69 167Q120 183 171 167L138 194 120 221 103 194Z', gold) +
          path('M121 82Q79 71 127 10Q122 43 143 50Q159 85 121 82Z', magic) +
          gem(120, 66, 0.58)
      break
    case 'hammer':
    case 'axe':
    case 'mace':
      obj =
        shaft +
        twins(
          path(
            key === 'hammer'
              ? 'M120 56 48 44 28 59V111L48 126 120 115Z'
              : key === 'axe'
                ? 'M120 68Q46 81 47 22Q-2 72 45 149Q60 94 120 110Z'
                : 'M120 48 89 20 84 54 38 31 62 79 28 99 80 119 120 112Z',
            tint === 189 ? magic : steel
          ) + path('M54 55V112L68 111V56Z', gold)
        ) +
        dot(120, 85, 29) +
        gem(120, 85)
      break
    case 'armor':
      obj = armor
      break
    case 'helm':
    case 'hood':
      obj =
        path('M40 176Q36 33 120 21Q204 33 200 176L158 214 145 165H95L82 214Z', key === 'hood' ? magic : steel) +
        path('M67 154Q119 43 175 154L143 176H94Z', ink) +
        twins(path('M49 139Q82 129 120 79V111L60 168Z', gold)) +
        gem(120, 94)
      if (key === 'helm') obj += twins(path('M65 88Q20 76 28 15Q-2 80 35 124Z', '#f2ce92'))
      break
    case 'robe':
      obj =
        twins(
          path('M119 60 80 28 43 51 13 132 59 149 83 92 57 198 120 222Z', magic) +
            path('M79 28 119 77V106L72 42Z', gold) +
            path('M59 184 120 204V220L54 201Z', gold)
        ) +
        path('M79 111H161V133H79Z', leather) +
        gem(120, 120)
      break
    case 'shield':
    case 'scale':
      obj =
        path('M120 16Q157 46 205 38Q213 182 120 223Q27 182 35 38Q83 46 120 16Z', gold) +
        path('M120 39 183 61Q183 164 120 199Q57 164 57 61Z', magic) +
        twins(path('M119 56 106 95 65 86 92 120 72 133 120 174Z', steel)) +
        gem(120, 113, 1.31)
      break
    case 'boots':
      obj = twins(
        path('M62 41 128 52 99 164 114 192Q39 222 11 183L54 146Z', magic) +
          path('M57 31 129 44 125 70 51 59Z', gold) +
          path('M29 168 75 132 103 170 69 179Z', steel) +
          gem(81, 134, 0.7)
      )
      break
    case 'gaunt':
    case 'fists':
    case 'hand':
    case 'fist':
      obj =
        path('M73 131 66 61 157 44 175 118 151 156 165 207 72 214Z', magic) +
        rep(4, (i) =>
          group(
            path('M0 75V19L14 4 30 22 31 73 14 84Z', key === 'hand' ? magic : steel) +
              path('M2 47H29', 'none', 3, ink),
            'translate(' + (56 + i * 32) + ' ' + (27 + Math.abs(i - 1) * 10) + ')'
          )
        ) +
        path('M78 152 40 124 36 74 68 78 80 104 106 110Z', steel) +
        path('M62 156 169 151 174 193 63 203Z', gold) +
        gem(119, 176, 0.85)
      break
    case 'torq':
    case 'charm':
      obj =
        path('M69 31C-34 193 269 245 172 31C304 230 -68 230 69 31Z', steel) +
        twins(dot(69, 35, 16)) +
        gem(120, 171, 1.52)
      break
    case 'gold':
      obj = rep(10, (i) =>
        group(
          dot(0, 0, 33) + dot(0, 0, 24, '#e09832') + inkText(0, 10, 31, '★', '#ffe594'),
          'translate(' + (69 + ((i * 47) % 110)) + ' ' + (172 - 12 * i) + ')'
        )
      )
      break
    case 'goo':
      obj =
        path('M93 23H147V91Q235 190 155 208H83Q5 190 93 91Z', steel) +
        path('M66 139Q128 108 172 139L179 179Q134 222 61 181Z', magic) +
        path('M84 23H156V53H84Z', gold) +
        dot(118, 146, 10, white)
      break
    case 'horn':
    case 'feather':
    case 'shard':
      obj =
        path(
          key === 'feather'
            ? 'M61 207Q7 130 120 28L193 10 182 62 139 85 171 86 150 132 100 150 130 155Z'
            : key === 'horn'
              ? 'M20 192Q134 183 107 31L212 78Q164 216 20 192Z'
              : 'M44 78 112 22 179 58 139 145 118 229Z',
          key === 'horn' ? gold : steel
        ) + path('M37 230 135 60 127 112Z', magic, 2)
      break
    case 'heart':
      obj =
        group(
          path(heartPath, magic, 2) + path('M18 28 34 17 49 32 35 27Z', white, 0),
          'translate(-3 -2) scale(2.44)'
        ) + gem(120, 106)
      break
    case 'gem':
      obj = gem(120, 122, 4)
      break
    default: {
      const mark = { mind: '✦', shieldRune: '⬟', time: 'ϟ', paw: '♣' }[key] || '✦'
      obj =
        path('M119 11 208 61 203 180 120 226 35 183 24 63Z', gold) +
        dot(119, 119, 78, magic) +
        dot(119, 119, 60, dark, '#efe8ab') +
        inkText(119, 153, 99, mark, lit, ink)
    }
  }
  const tilt = ['axe', 'mace', 'hammer', 'sword', 'knife', 'lance', 'staff', 'torq', 'bow', 'candle'].includes(
    key
  )
    ? 32
    : -9
  if (c.name.startsWith('Rune of'))
    obj =
      dot(120, 120, 108, gold) +
      dot(120, 120, 96, dark) +
      rep(12, (i) => group(path('M114 38 120 26 126 38Z', gold, 0), 'rotate(' + i * 30 + ' 120 120)')) +
      group(obj, 'translate(38 38) scale(.68)')
  return svg(240, 240, s + group(obj, 'rotate(' + tilt + ' 120 120)'))
}
gems()
for (const [items, keys] of [
  [loot, designs],
  [relics, treasureDesigns]
])
  items.forEach((c, i) => (ART[c.img] = c.scan?ART['atlas-'+c.scan]:c.set==='Vandella'?ART['manor-perfume-f']:c.set==='Von Drakk'?ART['manor-'+(18+i-31)+'f']:c.fx === 'boo' ? ART['figure-boo'] : equipmentImage(c, i, keys[i])))

function equipmentFrame(a, card) {
  const link = a.id > 0,
    part = Object.keys(facets)
      .map((k) => {
        const item = a.gear[k],
          name = slotWord(k) + ' · ' + (item?.name || 'Empty')
        return link
          ? btn('rack ' + a.id, jewel(k), 'mount mount' + k + (item ? ' filled' : ''), false, name)
          : '<span title="' + name + '" class="mount mount' + k + '">' + jewel(k) + '</span>'
      })
      .join('')
  return '<div class="framed">' + card + part + '</div>'
}
function gearBadge(c) {
  const set = originByCard.get(c.img)
  return (
    '<section class="paper equipmentCard equip' +
    c.slot +
    '"><div class="equipmentTitle"><span>' +
    (c.img.startsWith('relic') ? 'Treasure' : 'Loot') +
    '</span><b>' +
    c.name +
    '</b></div><div class="gearPicture">' +
    art(c.img, 'miniArt', c.name) +
    '</div><div class="slotLine">' +
    (c.fx === 'boo' ? 'Trap' : jewel(c.slot) + slotWord(c.slot)) +
    '</div><p>' +
    gearLine(c) +
    '</p>' + (set ? '<div class="gearSource">' + setTitle(set) + '</div>' : '') +
    '</section>'
  )
}
function rack(a) {
  const stack = (k) =>
    '<div class="mountBox box' +
    k +
    '">' +
    [k, ...(k !== 'R' && hasFx(a, 'greed') ? [k + '2'] : [])]
      .map((s) => {
        const c = a.gear[s],
          title = '<div class="slotLine">' + jewel(k) + slots[k] + (s.length > 1 ? ' 2' : '') + '</div>'
        return c
          ? btn(
              gearCommand(a, s),
              art(c.img, 'rackArt') + '<div>' + title + '<b>' + c.name + '</b><p>' + gearLine(c) + '</p></div>',
              'itemFace'
            )
          : title + '<small>Empty</small>'
      })
      .join('') +
    '</div>'
  show(
    a.name + ' · Equipment',
    '<div class="rack">' +
      stack('R') +
      stack('W') +
      '<div class="rackHero">' +
      cardBody(a) +
      '</div>' +
      stack('A') +
      stack('I') +
      '</div>',
    true
  )
  modal.classList.add('fullRack')
}
