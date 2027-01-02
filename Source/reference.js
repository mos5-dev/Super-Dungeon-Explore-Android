// Read-only reference. Resolve the closest meaningful part at the time of the
// gesture so the same die, miniature or button can appear in different views.
const ruleHit = [
  '[data-help]', '.die', '.cubeBox', '.rolls>strong', '.rolls>.static',
  '.dice>img','.dice>b','.pickStats>div','.pickValues>span','.counter',
  '.sheetTop>span','.aimName','.aimFocus','#initTitle','.startOrder',
  '.matchTop .roundLine','.heroVitals>span','.tag','.hp','.socket.set',
  '.winnerArt','.pickModel','.pickName','.pickCount','#pickCount','.skillMeta',
  '.counterIcon','.supplyHead','.pickParty i','.cardName','.aimNote strong',
  '.skullBudget','.unitChoice em','button','[data-do]','[data-explain]',
  '[role="button"]','a[href]','summary','progress','input','select','label','[title]:not([title=""])'
].join(',')
function ruleTarget(node) {
  return node?.closest?.(ruleHit) || node?.closest?.('img[alt]:not([alt=""]),[aria-label]:not(canvas,dialog,main,nav,section,body,aside,header)')
}
const dieNames = {B:'Blue',R:'Red',G:'Green'}
function diceNote(col, result, context='') {
  if (!faces[col]) return
  const words = {h:'Heart',p:'Potion',hp:'Heart + potion'}
  const value=faces[col][result?.face]
  const name = dieNames[col]+' die'
  const mean = faces[col].reduce((s,x)=>s+(Number(x)||0),0)/6
  const odds = 'Faces · '+faces[col].map(x=>words[x]||x).join(' / ')+'\n'+Number(mean.toFixed(2))+' stars per roll on average.'
  if(!result) return name+'\n'+odds
  const label=words[value]||(value===0?'Blank':value+(value===1?' star':' stars'))
  const head=name+' · '+label
  if(result.discard)return head+'\nDiscarded. This die contributes no stars or symbols.\n'+odds
  const effect = context==='initiative' ?
    (typeof value==='string' ? 'Only stars count for initiative. This symbol gives no healing or potions.' :
      'Compare total WILL stars. The winner decides who goes first. Heroes win ties.') :
    typeof value==='string' ?
      (context==='defense'?'No stars. This defense roll earns no heart or potion reward.':
        'No stars. On an eligible wounding attack, '+({h:'a heart can heal a wound.',p:'a potion can refill a bottle.',hp:'you gain a heart and a potion.'}[value])) :
    value===0 ? 'No stars or resources.' :
      context==='defense'?'Defense stops an attack on a tie or better.':
      context==='attack'?'The attack must beat the defense total.':'Stars add to the roll total.'
  return head+'\n'+effect+'\n'+odds
}
function initiativeNote() {
  const roll=g.lastRoll
  const rules='Compare WILL stars. The winner chooses who goes first. Heroes win ties.'
  if(g.phase!=='order'||!roll)return 'Initiative\n'+rules
  const h=roll.h.total,c=roll.c.total
  return 'Heroes '+h+' ★ · Consul '+c+' ★\n'+
    (h===c?'Heroes win tied rolls.':(h>c?'Heroes':'Consul')+' rolled more stars.')+
    ' '+(h>=c?'Heroes':'The Consul')+' choose'+(h>=c?'':'s')+' who goes first.'
}
const pieceNote=u=>u.name+'\n'+u.hp+'/'+u.max+' HP'+
  (u.side==='H'?' · '+u.pot+'/'+u.cap+' potions':'')+' · '+turnText(u)+
  (u.bad?.length?'\n'+u.bad.join(', '):'')
function controlNote(t) {
  const [cmd,v]= (t.dataset.do||'').split(' ')
  const text=t.innerText?.replace(/\s+/g,' ').trim()||''
  const label=t.title||t.getAttribute('aria-label')||t.alt||text||t.querySelector('img[alt]')?.alt
  const isInit=!!t.closest('#initiative')
  if(t.matches('.die'))return diceNote([...t.classList].find(k=>faces[k]))
  if(t.matches('.cubeBox,.dice>img')){
    const id=t.dataset.art||t.querySelector('img')?.dataset.art
    if(/^d\d+$/.test(id)){
      const i=Number(id.slice(1)), col='BRG'[Math.floor(i/6)]
      return diceNote(col,{face:i%6,discard:t.classList.contains('discard')},isInit?'initiative':t.dataset.roll)
    }
  }
  if(t.matches('.rolls>.static'))return 'Fixed stars\nAdded to the total without rolling dice.'
  if(t.matches('#initTitle,.startOrder')||isInit&&t.matches('.rolls>strong,.dice>b'))return initiativeNote()
  if(t.matches('.rolls>strong,.dice>b'))return text+' · Total\nSum of kept stars and fixed bonuses. Defense wins ties.'
  if(t.matches('.pickStats>div'))return t.querySelector('b').innerText+'\n'+
    ({Attack:'Melee attacks and other ATT actions.',Armor:'Default defense against attacks.',Will:'Magic and WILL tests.',Dexterity:'Missile attacks and Dodge.'}[t.querySelector('b').innerText]||'Printed dice pool.')
  if(t.matches('.pickValues>span'))return ['Health\nWounds reduce this total.','Speed\nMovement available each activation.','Action points\nSpend AP to use actions during an activation.','Potions\nStarting bottles and maximum capacity.'][[...t.parentElement.children].indexOf(t)]
  if(t.matches('.counter')) {
    const title=t.querySelector('b')?.textContent
    return text+'\n'+(title==='Power'?nextMilestone():title==='Mighty'?'Mighty Monster progress in Classic.':kingRules(g.setup)?'Progress toward Loot in the next Power-Up.':'Loot progress this round. Open the tracker for the next reward.')
  }
  if(t.matches('.hp'))return 'Hit points\nRemaining health and maximum health.'
  if(t.matches('.sheetTop>span'))return text+'\n'+(turnPiece()?'AP · Action points\nSPD · Remaining movement\nHP · Remaining health':'Current phase and acting side.')
  if(t.matches('.unitChoice em,.skullBudget'))return 'Activation skulls\n'+g.points+' remaining. Each monster shows its activation cost.'+
    (kingRules(g.setup)?' Classic discounts are included.':' Host activations can be free.')
  if(t.matches('.aimName,.aimFocus,.aimNote strong')&&planned)return actions[planned.k][0]+' · '+aimShape(planned.k)+'\n'+describe(planned.k)+(planned.units.length?'\nAffected · '+planned.units.map(u=>u.name).join(', '):'')
  if(t.matches('.pickLine'))return t.querySelector('strong').textContent+'\n'+t.querySelector('p').textContent
  if(t.matches('.winnerArt'))return t.closest('.rolled').querySelector('b').textContent+'\n'+initiativeNote()
  if(t.matches('.pickModel,.pickName'))return t.closest('.pickCard').querySelector('h3').textContent+'\n'+t.closest('.pickCard').querySelector('.pickName small').textContent
  if(t.matches('#pickCount,.pickParty i'))return 'Party\n'+setup.team.length+' of '+size+' slots filled.'
  if(t.matches('.socket.set'))return 'Dungeon tile\n'+text+' · Already placed.'
  if(t.matches('input,select,label'))return (t.labels?.[0]?.innerText||label||'Option')+'\n'+(t.type==='checkbox'?(t.checked?'On':'Off'):t.selectedOptions?.[0]?.textContent||'Select an option.')
  if(cmd==='rail' || cmd==='activate' || cmd==='contender' || cmd==='info'){
    const u=$id(v)
    if(u?.side && u.side!=='N')return pieceNote(u)
  }
  if(cmd==='action'&&actions[v])return actions[v][0]+' · '+abilityCost(v)+'\n'+(t.title||describe(v))
  if(cmd==='team' && profiles[v])return profiles[v].name+'\n'+(setup.team.includes(v)?'Remove from party.':t.disabled?'No open slot for this hero.':'Add to the party.')
  if(cmd==='cycleHero')return label+'\nSwipe the roster to browse the other miniatures.'
  if(cmd==='first')return (v==='H'?'Heroes':'Consul')+' first\n'+initiativeNote()
  if(cmd==='condition')return v+'\n'+(afflict[v]||'')
  if(cmd==='rangeFilter')return v==='all'?'All attacks\nCombined reach of the available attacks.':actions[v]?.[0]+'\n'+describe(v)
  if(cmd==='difficulty')return v+' AI\n'+strategies[v]
  if(cmd==='role')return v==='H'?'Heroes\nControl the party against the computer Consul.':v==='C'?'Consul\nPlace spawning points and command the monsters against computer heroes.':'Local play\nTake turns controlling both sides on this phone.'
  if(cmd==='size6')return v+' heroes · '+v+' tiles\n'+text
  if(cmd==='box' && releases[v])return releases[v].name+'\n'+(t.hasAttribute('aria-pressed')?(t.getAttribute('aria-pressed')==='true'?'Selected. Tap to remove this expansion.':'Optional expansion. Tap to include its contents.'):'Select this base game and its rules.')
  if(cmd==='edge')return 'Placement square\nPreview the selected tile here before placing it.'
  if(cmd==='tile')return tileName(+v)+'\nChoose this side of the tile. Placing it removes both sides from the supply.'
  if(cmd==='previewHero'&&profiles[v])return profiles[v].name+'\n'+(setup.team.includes(v)?'In the party. ':'')+(heroGuide[v]?.[1]||'View this hero’s card.')
  if(cmd==='put')return cards[g.queue[+v]].name+'\n'+(g.put===+v?'Selected. ':'')+placementText()
  if(cmd==='spawn'&&cards[v])return cards[v].name+'\n'+cards[v].cost+' skulls · '+supplyLeft(v)+' left. '+(t.disabled?'No legal spawn available.':'Select to show legal placements.')
  if(cmd==='muster')return label+'\nChoose a monster from this spawning group.'
  if(cmd==='roll')return initiativeNote()
  if(cmd==='new'&&t.disabled)return 'Party incomplete\nFill all '+size+' slots to continue.'
  const notes={
    phoneMenu:'Table menu\nOpen game options, the rulebook and the battle log.',
    reviewAim:label+'\n'+(t.disabled?'A legal target is required.':'Check effects and costs before spending the action.'),
    move:'Cancel targeting\nClear the current selection without spending the action.',
    hideRange:'Hide range\nReturn to the previous view and selection.',
    tracker:'Adventure tracker\nView the party’s progress and decks.',
    log:'Battle log\nReview recent rolls and actions.',
    supply:'Monster supply\nSee the remaining models available to spawn.',
    undo:'Undo movement\nRestore the last position and movement allowance.',
    unpick:'Undo activation\nReturn to model selection before moving or acting.',
    follow:'Follow AI\nCenter the camera on computer-controlled models.',
    viewMap:'View map\nInspect the board without changing the initiative roll.',
    fit:'Full map\nShow the dungeon and adventure tracker.',
    findStart:'Center on START\nZoom to the party entrance and mark its square.',
    expandHand:'Action panel\nExpand or collapse the current panel.',
    range:'Attack range\nCompare reach and line of sight without spending an action.',
    finish:'End activation\nForfeit remaining movement and AP for this model.',
    turnTile:'Rotate\nTurn this tile a quarter turn before placing it.',
    startGame:'Start game\nChoose a base set and compatible expansions.',
    resume:'Resume\nContinue the saved game on this phone.',
    bases:'Base sets\nChange between the 2011 and Forgotten King rules.',
    expansions:'Expansions\nChange the optional boxes for this adventure.',
    boxContents:'Box contents\nView heroes, monsters and cards in the selected boxes.',
    changeTeam:'Change side\nChoose Heroes, Consul or both sides.',
    backParty:'Adventure size\nReturn to the previous setup step.',
    draftBack:'Back to models\nReview the party and forces.',
    commit:'Place tile\nLock in this side, position and rotation.',
    begin:'Dungeon map complete\nContinue to model placement.',
    new:label+'\nContinue with the selected models.',
    heroLibrary:setup?.allHeroes?'Selected sets\nLimit the roster to heroes from the chosen boxes.':'Choose from all\nBrowse every hero without changing the Consul, tiles or decks.', chooseTeam:'Choose team\nContinue with your selected boxes.',
    setupUndo:'Undo placement\nRestore the previous placement including any automatic responses.',
    init:'Initiative\nFinish spawning and compare WILL rolls.',
    fill:'Auto-fill\nUse the available skulls to place monsters.',
    pass:'End Consul turn\nLeave remaining activation skulls unspent.',
    deploy:'Begin play\n'+(kingRules(g.setup)?'Heroes take the first activation.':'Spawn monsters, then roll for initiative.')
  }
  return notes[cmd] || (label ? label.slice(0,170)+(t.disabled?'\nUnavailable now.':'') : '')
}
function paintReference(box,t) {
  if(t.dataset.help) return displayHelp(box,t)
  const s=controlNote(t)
  if(!s){box.hidden=true;return}
  const [heading,...lines]=s.split('\n')
  cardHelp(box,heading,lines.filter(Boolean),t.closest('#consulRail,.enemyCard,.challenger.C')?'enemy':'hero')
}
function tapReference(e) {
  const t=ruleTarget(e.target)
  if(!t||t.closest('[data-do]:not([aria-disabled=true]),[data-inspect],[data-explain],button:not([aria-disabled=true]),#reviewCard'))return
  if(!t.matches('.die,.dice>img,.dice>b,.cubeBox,.rolls>strong,.rolls>.static,#initTitle,.startOrder,.pickStats>div,.pickValues>span,.ability[aria-disabled=true],.skullBudget,.aimName,.aimFocus'))return
  e.preventDefault()
  e.stopImmediatePropagation()
  hoverRule(e)
}
document.addEventListener('click',tapReference,true)
window.addEventListener('blur',()=>{$('guideTip').hidden=$('tip').hidden=true})
