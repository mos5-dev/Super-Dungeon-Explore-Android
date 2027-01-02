// Draft selections live outside g. Leaving a new game before accepting a map
// must never edit the last table or its saved release IDs.
let boxDraft = [], shelfScroll = 0
function startGame() {
  size = 3
  stage4 = null
  draftHistory.length = 0
  shelfScroll = 0
  boxDraft = shelfBoxes(g.setup.boxes)
  setup = { ...defaultSetup(), boxes: boxDraft.slice(), team: [], rooms: [], minis: [],
    layout: true, draft: true, react: true, difficulty: 'Medium' }
  defaultForces(setup, size)
  chooseBase()
}
function heroBoxName(key) {
  const id = releaseKeys.find(id => releases[id].heroes?.includes(key === 'bear' ? 'druid' : key==='wilder'?'wilding':key))
  return releases[id]?.name || ''
}
function boxSummary(ids) {
  return '<div class="boxSummary">' + selectedBoxes(ids).map(id => releases[id].name).join(' + ') + '</div>'
}
function byEra(ids, renderGroup) {
  return list(Object.entries(releaseEras), ([era, name]) => {
    const group = ids.filter(id => releases[id].era === era)
    return group.length ? renderGroup(group, name) : ''
  })
}
// These ornaments and the map are from the supplied first edition manual.
for(const k of ['map','dungeon','frame','vellum','shining'])document.documentElement.style.setProperty('--'+k,'url("'+ART['shelf-'+k]+'")')
function courtTitle(title,left='paladin',right='mageart'){
  const half='<path d="M120 32L9 49l31 25-23 41 118-20-3-52Z" fill="#8b1127" stroke="#2a1021" stroke-width="6"/><path d="M111 39L18 53l30 18-21 36 96-18" fill="none" stroke="#f1b04b" stroke-width="3"/><path d="M76 86l56-29v38Z" fill="#3a091c"/>'
  return '<div class="courtTitle"><svg aria-hidden="true" viewBox="0 0 690 126" preserveAspectRatio="none"><defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="courtRed"><stop stop-color="#ff8969"/><stop offset=".11" stop-color="#e6343a"/><stop offset=".58" stop-color="#a90d27"/><stop offset=".9" stop-color="#76091e"/><stop offset="1" stop-color="#d92d32"/></linearGradient></defs>'+half+'<g transform="translate(690) scale(-1 1)">'+half+'</g>'+
    '<path d="M68 26Q345 -9 622 26l-14 69Q345 67 82 95Z" fill="url(#courtRed)" stroke="#32121e" stroke-width="11"/><path d="M68 26Q345 -9 622 26l-14 69Q345 67 82 95Z" fill="none" stroke="#ffda80" stroke-width="5"/><path d="M78 32Q345 0 612 32l-11 54Q345 60 89 86Z" stroke="#ffab64" stroke-width="2" fill="none"/></svg><h2>'+title+'</h2>'+art('shelf-'+left,'courtLeft')+art('shelf-'+right,'courtRight')+'</div>'
}
function shelfBox(key,id,title,year){
  const tag=levelKeys.includes(id)?'data-box="'+id+'"':'data-preset="'+key+'"'
  return '<button type="button" data-do="box '+key+'" '+tag+' class="folio" style="--paint:'+releases[id].color+'">'+
    '<span class="boxCover"><span class="jacket '+id+'">'+art('shelf-'+id)+'</span>'+
    '<i class="bracket"></i><i class="bracket mirror"></i><span class="guildSeal" aria-hidden="true"></span></span>'+
    '<span class="nameplate"><b>'+title+'</b><small>'+year+'</small></span></button>'
}
function chooseBase(){
  const cards=shelfBox('base','S012','Base Set','2011 · v1.5')+shelfBox('king','SKing','Forgotten King','2015 · Classic')
  drawShelf('Choose base set','Choose one','',cards,
    btn('homeMenu','‹ Back','cutGem'),true)
}
function showExpansions() {
  const base=boxDraft[0]
  const options=levelKeys.filter(k=>boxFits(k,base))
  drawShelf('Expansions',releases[base].name,'Optional expansions',
    list(options,k=>shelfBox(k,k,releases[k].name,releases[k].year)),
    btn('bases','‹ Back','cutGem')+btn('boxContents',art('shelf-treasure')+' Contents','cutGem')+btn('chooseTeam','Choose team ›','cutGem ruby'),false)
  paintSelection()
  $('releaseShelf').scrollTop=shelfScroll
}
function drawShelf(title,head,sub,items,foot,base){
  show(title,courtTitle(title)+
    '<div id="releaseShelf" class="singleShelf">'+
    '<section class="ledge"><div class="inlay"><strong>'+head+'</strong>'+(sub?'<span>'+sub+'</span>':'')+'</div><div class="covers">'+items+'</div></section>'+
    (base?'<div class="bookHint">Select a box to see its expansions</div>':'<div id="shelfCount" role="status"></div>')+'</div>'+
    '<div class="guildFoot">'+foot+'</div>',true)
  modal.classList.add('expansionPicker','court',base?'baseShelf':'extraShelf')
  modal.querySelector('.title').remove()
  modal.setAttribute('aria-label',title)
}
function toggleBox(id) {
  if (!$('releaseShelf')) return
  if(modal.classList.contains('baseShelf')){
    if(!['base','king'].includes(id))return
    boxDraft=shelfBoxes(boxDraft,id==='base'?coreBox:'SKing')
    shelfScroll=0
    return showExpansions()
  }
  if(!boxFits(id,boxDraft[0]))return
  boxDraft=shelfBoxes(boxDraft.includes(id)?boxDraft.filter(k=>k!==id):boxDraft.concat(id))
  paintSelection()
}
function paintSelection() {
  const ids=boxDraft
  for(const el of modal.querySelectorAll('.folio')){
    const on=ids.includes(el.dataset.box)
    el.setAttribute('aria-pressed',String(on))
    el.querySelector('.guildSeal').textContent=on?'✓':'+'
  }
  const pool=boxPool(ids)
  const n=Object.entries(pool.groups).reduce((s,[k,c])=>s+c*packPoints[k],0)
  const minis=Object.values(pool.minis).reduce((s,c)=>s+c,0)
  $('shelfCount').innerHTML='<span>'+pool.heroes.length+' heroes</span><i>✦</i><span>'+pool.bosses.length+(pool.bosses.length===1?' boss':' bosses')+'</span><i>✦</i><span>'+minis+' mini-bosses</span><i>✦</i><span>'+n+' spawn points</span>'
}
function acceptBoxes() {
  shelfScroll=$('releaseShelf').scrollTop
  const ids=shelfBoxes(boxDraft)
  if(ids.join()!==setup.boxes.join()){
    setup.boxes=ids
    setup.rooms=[]
    delete setup.modelTreasure
    delete setup.elements
    draftHistory.length=0
    setup.allHeroes=false
    setup.guests=[]
    setup.miniCount=2
    if(!gameSizes(setup).includes(size))size=3
    if(setup.role==='C')setup.team=[]
    defaultForces(setup,size)
  }
  teamScreen()
}
function teamScreen(){
  const card=(side,img,title,desc)=>btn('role '+side,art('shelf-'+img)+'<b>'+title+'</b><span>'+desc+'</span>','teamFlag '+side)
  show('Choose team',courtTitle('Choose team','rogueart','rangerart')+boxSummary(setup.boxes)+
    '<div class="guildTeams">'+card('H','paladin','Heroes','Lead the adventuring party')+card('C','dragon','Consul','Spawn and command monsters')+'</div>'+
    '<div class="guildFoot">'+btn('expansions','‹ Expansions','cutGem')+btn('role both','Play both sides locally','cutGem ruby')+'</div>',true)
  modal.classList.add('sidePicker','court')
  modal.querySelector('.title').remove()
  modal.setAttribute('aria-label','Choose your team')
}
// Keep the origins and physical quantities visible while browsing or after a save.
function showBoxContents(showDecks = false) {
  if ($('releaseShelf')) shelfScroll = $('releaseShelf').scrollTop
  const ids = homeOpen ? selectedBoxes(boxDraft) : selectedBoxes(g.setup.boxes)
  const line = (name, items) => !items.length ? '' :
    '<div class="stockLine"><h4>' + name + '</h4><div>' +
    list(items, ([k, count]) => '<span>' + art('figure-' + k) +
      (count > 1 ? count + ' × ' : '') + profiles[k].name + '</span>') + '</div></div>'
  const contents = id => {
    const box = releases[id]
    const stock = showDecks ? boxCardRows(id) : (
      line('Heroes', (box.heroes || []).map(k => [k, 1])) +
      line('Dungeon boss', (box.bosses || []).map(k => [k, 1])) +
      line('Mini-bosses', Object.entries(box.minis || {})) +
      list(Object.entries(box.groups || {}), ([key, n]) =>
        line(profiles[key].name, [[key, n * packPoints[key]], ...Object.entries(spawnPool(key,{boxes:ids}))
          .map(([type, count]) => [type, count * n])])) +
      line('Other pieces', Object.entries(box.extras || {}).filter(([k])=>k!=='gel'||!usesConversions({boxes:ids}))) +
      (box.markers ? '<p>' + box.markers + '</p>' : ''))
    return '<section class="stockBox"><h3>' + box.name + '<small>' + box.year +
      ' · ' + id + '</small></h3>' + stock + '</section>'
  }
  show('Box contents',
    '<div class="inventoryTabs">' +
    btn('boxPage models', 'Miniatures', !showDecks ? 'active' : '') +
    btn('boxPage cards', 'Loot &amp; Treasure', showDecks ? 'active' : '') +
    '</div>' + (showDecks ? boxCardHeader(ids) : '') +
    byEra(ids, (keys, name) => '<h3 class="stockHeading">' + name + '</h3>' + list(keys, contents)) +
    btn('close', homeOpen ? 'Back to expansions' : 'Back to menu', 'primary'), true)
  modal.classList.add('boxContents')
}

// Show the actual reserve attached to each chosen spawn card at this size.
function spawnPreview(sites) {
  const group = k => {
    const n = sites.filter(site => site === k).length
    const models = Object.entries(spawnPool(k,setup)).map(([type, qty]) =>
      (qty * n / packPoints[k]) + ' × ' + profiles[type].name).join(' · ')
    return '<div><b>' + art('figure-' + k) + n + ' × ' + profiles[k].name + '</b><span>' + models + '</span></div>'
  }
  return '<div class="spawnPreview">' + list([...new Set(sites)], group) + '</div>'
}
