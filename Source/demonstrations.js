// A second native dialog leaves the roster, its scrolling containers, the party
// draft, and any suspended match intact. No board setup or simulated game rolls.
let openExample
function closeExample(){
  if(!openExample)return false
  const {dialog,row,scroller,y,raf}=openExample
  openExample=null
  cancelAnimationFrame(raf)
  if ($('guideTip').parentElement===dialog) document.body.append($('guideTip'))
  $('guideTip').hidden=true
  dialog.close()
  dialog.remove()
  row.focus({preventScroll:true})
  scroller.scrollTop=y
  return true
}
const exampleHelp={
  Wave:'Count from the edge of the user’s base in every direction, including diagonals.',
  Aura:'Count in all directions from the user. The effect moves with them until their next activation.',
  Burst:'Choose a square on a target in range. Count outward from that square, including diagonals. Both the user and the center must see each affected square.',
  Cross:'Count straight out from all four edges of the base. Skip the diagonals.',
  Lance:'Pick a side of the base. Trace a straight lane that wide, without turning or aiming diagonally.',
  Sweep:'Choose a side of the base. The number gives the depth in rows. Each row extends one square past both ends of that side.',
  Spray:'Aim straight out from a side. The first row is as wide as the base. Add one square on each side with every row.',
  Push:'Choose a legal landing square farther from the source, up to the distance shown.',
  Pull:'Choose a legal landing square closer to the source, up to the distance shown.',
  Compel:'Move the target up to the indicated distance in a direction you choose.',
  Pounce:'The attacker needs a legal landing spot beside the target.',
  Hookshot:'The shot ignores intervening walls. Its range still applies.',
  Regenerate:'Roll one blue die for each wound on the recipient. Each star removes one wound, up to full health.',
  Heal:'Remove up to the indicated number of wounds. A hero cannot exceed full health.',
  'Vulnerable to Holy':'Discard the highest defense die against a Holy attack.'
}
function describeExample(row,config){
  const k=row.closest('[data-form]').dataset.form,hero=profileFor(k,config)
  const id=row.dataset.explain, a=actions[id], m=mods[id]||{}
  const name=row.querySelector('strong').textContent, detail=row.querySelector('p').textContent
  const potion=id.startsWith('potion-'),trait=id.startsWith('trait-')
  const raw=a?.[4]||detail
  const template=a?aimShape(id):''
  const fallback=id==='halo'?'Aura 3':name==='White Mage'?'Wave 5':name==='Bamf!'?'Wave 2':''
  const parts=(template+' '+raw+' '+detail+' '+fallback).match(/\b(Wave|Cross|Spray|Sweep|Burst|Lance|Aura) (\d+)/i)
  const shape=parts?.[1], radius=Number(parts?.[2]||0)
  const r=a?printedReach({...hero,buff:[]},id):Number(detail.match(/(?:within|Range) (\d+)/i)?.[1]||0)
  const stat=a?.[2]||(id==='curse'?'ATT':name==='Holy Oil'?usesConversions(config)?'DEX':'ATT':name==='Burning Bloom'&&usesConversions(config)?'ATT':null)
  const danger=dangerous(id)||/\bDangerous\b|friend and foe/i.test(raw)
  const friendly=m.friend||['herbal','purify','bam','refreshing','bumper','tune','squid','hightower','halo'].includes(id)||
    ['White Mage','Halo Extract','Benevolence'].includes(name)
  const effect=shape?shape+' '+radius:''
  const n=hero.n||1
  const missile=kingRules(config)&&(m.missile||['missile','sparkle','solar','wibble'].includes(id))
  const examples=[]
  const add=(label,text)=>{if(text&&!examples.some(q=>q[0]===label))examples.push([label,text])}
  if(shape)add(effect,exampleHelp[shape])
  if(missile)add('Missile restriction','You cannot shoot while a visible enemy is adjacent. Move clear first.')
  if(stat){
    const base=name==='Melee'?'Target one enemy, counting diagonals too. ':name==='Missile'?'Shoot one enemy. ':name==='Magic'?'Cast at one enemy. ':''
    const score=({DEX:'Dexterity',ATT:kingRules(config)?'Strength':'Attack',WILL:'Will'})[stat]
    const contest=id==='curse'
    add(score+' vs '+(contest?'Will':'Armor'),base+(shape?'Roll once. Each affected model defends separately. ':'')+
      (contest?'A win lets you pull the defender. No wounds.':('More stars '+(m.massive?'deal two wounds.':id==='dragonslay'?'deal one wound per extra star.':'deal one wound.')+' A tie or lower misses.')))
  } else if(trait){
    if(name==='Tough')add('Example','With 3 of 5 HP left, recover to 4 HP before resolving Fire or other status effects.')
    else if(name==='Luck')add('Chest draw',kingRules(config)?'Draw an extra card and choose one to shuffle back before checking for Boo Booty.':'Choose which of the two Treasure cards to keep.')
    else add('When it applies',name.startsWith('Reach')?'Use this distance for your melee targets. Count from the nearest edge of your base.':
      /^Immune|Vulnerable/.test(name)?'Apply this as soon as the named effect or attack would affect the model.':'This is a passive rule. It costs no action points and applies whenever its condition is met.')
  } else if(potion){
    const timing=brewNote(name,config)?.[2]
    add('Potion', (timing?timing.replace(/\.$/,'')+'. ':'')+'Spend the indicated bottles from '+hero.name+'. The recipient can be another eligible hero. No AP required.')
  } else if(!shape) {
    add('Using this action',m.self?'Use this on yourself during your activation.':(friendly?'Choose a friendly model':'Choose a target')+(r?' within '+r+' squares':'')+'. Spend the listed AP during your activation.')
  }
  if(shape&&id!=='gloom')add(danger?'Dangerous':friendly?'Friendly models':'Enemies',danger?'Everyone in the area can be affected, including allies and the user.':friendly?'The effect helps friendly models in sight, including the user when in the area.':
    name==='Lamplight'?'Only traps and creeps in the area are removed.':'Allies are safe. Each affected enemy counts once, even on a large base.')
  if((stat||shape)&&!m.hook)add('Line of sight','Walls block sight. Other miniatures do not. '+(shape==='Burst'?'Aim at a visible enemy within '+r+' squares.':'Count diagonals when measuring distance.'))
  const all=[name,raw,detail,m.fx,m.hook?'Hookshot':'',hero.burn&&stat?'Fire':''].join(' ')
  for(const term of [...Object.keys(afflict),'Regenerate','Push','Pull','Compel','Heal','Pounce','Hookshot','Stealth','Backlash','Holy','Healer','Vulnerable to Holy','Surefoot']){
    if(term===name||!new RegExp('\\b'+term+'\\b','i').test(all))continue
    const meaning=exampleHelp[term]||how(term)
    if(meaning&&!detail.includes(meaning))add(term,(stat&&afflict[term]?'On a wound. ':'')+meaning)
  }
  if(name==='Troll Heart')add('Three wounds',poolView('BBB')+' A blank, one star and one star heal two wounds. One wound remains.')
  return {name,detail,hero,k,missile,meta:row.querySelector('em').textContent,shape,radius,effect,n,r,id,stat,friendly,danger,examples,
    draw:!!(shape||stat),direct:!!m.hook,classic:kingRules(config)}
}
// The sample board represents clear floor. Basic attacks also show the limit
// of reach and a second line of sight interrupted by a wall.
function exampleBoard(q){
  const {shape,radius:d,n,r}=q
  const burstShape=shape==='Burst',single=!shape
  const shot=burstShape||single
  const origin={x:0,y:0,n}
  const reach=shot?Math.max(1,r):d
  const aim={x:n-1+(shot?reach:1),y:0}
  const lane=['Spray','Sweep','Cross','Lance'].includes(shape)
  const test=lane?lanePattern(origin,{[shape.toLowerCase()]:d},aim,d):null
  const affected=[],legal=[],wall=[],bounds=[{x:0,y:0},{x:n-1,y:n-1}]
  const flank=single&&r>2&&!q.direct
  const blockX=Math.max(1,Math.floor(r/2))+n-1
  // A short wall directly beneath the line of fire. The row behind it is in shadow.
  if(flank)for(let x=blockX;x<=aim.x;x++)wall.push({x,y:2+n-1})
  for(let y=-12;y<=13;y++)for(let x=-12;x<=13;x++){
    const p={x,y},distance=range(origin,p)
    if(shot&&distance>(q.missile?1:0)&&distance<=reach&&x>=-1&&y>=-1&&y<=n+2&&(!flank||x<blockX||y<=n)){
      legal.push(p);bounds.push(p)
    }
    if(test?test(p):range(burstShape||single?aim:origin,p)<=(single?0:d)){
      affected.push(p);bounds.push(p)
    }
  }
  // The center can be in the template even when its occupant is exempt.
  const hits=affected.filter(p=>range(origin,p)>0)
  const first=hits.find(p=>!range(aim,p))||hits[0]
  const figures=first?[first]:[]
  for(const p of hits.slice().reverse()){
    if(figures.length===(single?1:3))break
    if(figures.every(t=>range(t,p)>=(d>1?2:1)))figures.push(p)
  }
  if(single)bounds.push({x:aim.x+1,y:n>1?1:0})
  const blocked=flank?{x:aim.x,y:n+2}:null
  if(blocked)bounds.push(blocked)
  const edges=(axis,delta)=>[Math.min(...bounds.map(p=>p[axis]))-delta,Math.max(...bounds.map(p=>p[axis]))+delta]
  const [x1,x2]=edges('x',single?0:1), [y1,y2]=edges('y',1)
  return {origin,aim,legal,wall,blocked,affected,figures,x1,y1,cols:x2-x1+1,rows:y2-y1+1}
}
function presentExample(row) {
  if(openExample)return
  const config=tutorial.active?g.setup:setup
  const q=describeExample(row,config)
  const scroller=row.closest('#pickDetail,.stack')||modal
  const dialog=document.createElement('dialog')
  dialog.id='example'
  dialog.setAttribute('aria-labelledby','exampleName')
  dialog.innerHTML='<header><div><small>'+q.hero.name+' · '+(q.classic?'Classic':'2011')+'</small><h2 id="exampleName">'+q.name+'</h2></div><button aria-label="Close" data-dismiss>×</button></header>'+
    '<div class="studyScroll">'+(q.draw?'<div class="studyStage"><div class="stageCap"><strong>'+(q.effect||'Range '+q.r)+'</strong><span>'+(q.shape==='Burst'?'Range '+q.r:q.n+'×'+q.n+' base')+'</span><button data-replay>↻ Replay</button></div>'+
    '<canvas role="img" aria-label="'+(q.effect||q.name)+' preview"></canvas><div class="studyLegend"><span>◆ User</span><span>'+(q.shape?'▣ Area':'▣ In range')+'</span><span>◎ '+(q.friendly?'Ally':'Target')+'</span></div><output aria-live="polite"></output></div>':'')+
    '<article><div class="studyNote">'+art('figure-'+q.k)+'<div><small>'+q.meta+'</small><p>'+q.detail+'</p></div></div>'+
    list(q.examples,([title,text])=>'<section><strong>'+title+'</strong><p>'+text+'</p></section>')+
    (usesConversions(config)&&ART['atlas-fk'+q.k+'card']?'<details class="upgradePrint"><summary>Classic card · Front and back</summary>'+art('atlas-fk'+q.k+'card')+art('atlas-fk'+q.k+'back')+'</details>':'')+'</article></div>'
  const state=openExample={dialog,row,scroller,y:scroller.scrollTop,raf:0}
  document.body.append(dialog)
  hydrate(dialog)
  dialog.oncancel=e=>{e.preventDefault();closeExample()}
  dialog.onclick=e=>{
    if(e.target.closest('[data-dismiss]')||e.target===dialog)closeExample()
    else if(e.target.closest('[data-replay]'))playExample(state,q)
  }
  dialog.showModal()
  if(q.draw)playExample(state,q)
}
document.addEventListener('click',e=>{
  const row=e.target.closest('.pickLine[data-explain]')
  if(row)presentExample(row)
})

async function playExample(state,q){
  cancelAnimationFrame(state.raf)
  const runId=state.runId=(state.runId||0)+1
  const grid=exampleBoard(q), {origin,aim,cols,rows,x1,y1,figures,affected,blocked}=grid
  const cv=state.dialog.querySelector('canvas'),out=state.dialog.querySelector('output')
  const dialog=state.dialog
  const deck=Object.keys(profiles).filter(k=>profiles[k].side==='H'&&profiles[k].n===q.n&&ART['figure-'+k])
  const sample=deck[crypto.getRandomValues(new Uint32Array(1))[0]%deck.length]||q.k
  const models=[sample,...(q.friendly?['mage','pal','ranger']:['knuckle','gouger','iron']),'knuckle']
  const artSet=await Promise.all(models.map(async k=>{
    const img=new Image()
    img.src=ART['figure-'+k]||ART['figure-knuckle']
    await img.decode().catch(()=>{})
    return img
  }))
  if(state!==openExample||runId!==state.runId)return
  const width=Math.max(cols,rows*1.27,5), height=Math.max(rows,cols*.52)
  const cell=900/width
  cv.width=900;cv.height=Math.ceil(height*cell)
  cv.style.aspectRatio=width+'/'+height
  cv.dataset.squares=affected.length
  cv.dataset.source=sample
  const ctx=cv.getContext('2d')
  const px=({x,n=1})=>(x-x1+n/2+(width-cols)/2)*cell
  const py=({y,n=1})=>(y-y1+n/2+(height-rows)/2)*cell
  const xy=(list,p)=>list.some(t=>t.x===p.x&&t.y===p.y)
  function rect(p,c,stroke,margin=.04){
    const n=(p.n||1)-2*margin,x=px(p)-cell*n/2,y=py(p)-cell*n/2
    ctx.fillStyle=c;ctx.fillRect(x,y,n*cell,n*cell)
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=cell*.032;ctx.strokeRect(x,y,n*cell,n*cell)}
  }
  function ring(p,c,r){
    ctx.beginPath();ctx.arc(px(p),py(p),r*cell,0,Math.PI*2)
    ctx.strokeStyle=c;ctx.lineWidth=.061*cell;ctx.stroke()
  }
  function mini(p,i,border,offset=0,impact=0){
    const img=artSet[i],sz=cell*(p.n||1)
    ctx.save()
    ctx.translate(px(p)+offset*cell,py(p)-impact*cell*.1)
    ctx.fillStyle='#060b19aa'
    ctx.beginPath();ctx.ellipse(0,.26*sz,.48*sz,.19*sz,0,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle=border;ctx.lineWidth=.055*cell;ctx.stroke()
    if(img.naturalWidth){
      const s=Math.min(sz*1.3/img.naturalWidth,sz*1.4/img.naturalHeight)
      ctx.drawImage(img,-img.naturalWidth*s/2,.4*sz-img.naturalHeight*s,img.naturalWidth*s,img.naturalHeight*s)
    }
    ctx.restore()
  }
  // Bake beveled floor tiles once per demonstration, independent of the match map.
  const floor=document.createElement('canvas')
  floor.width=cv.width;floor.height=cv.height
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const p={x:x1+j,y:y1+i}, wall=xy(grid.wall,p)
    const rangeTile=xy(grid.legal,p)
    const grad=ctx.createLinearGradient(0,py(p)-cell*.5,0,py(p)+cell*.5)
    grad.addColorStop(0,wall?'#b8a797':rangeTile?'#28769d':(i+j)%2?'#3d4760':'#465068')
    grad.addColorStop(1,wall?'#443344':rangeTile?'#164469':'#222b44')
    rect(p,grad,wall?'#c9b198':rangeTile?'#68bae6aa':'#6b749144',.019)
    if(wall)rect(p,'#786765','#e2c589',.145)
  }
  floor.getContext('2d').drawImage(cv,0,0)
  const start=performance.now(),pacing=q.stat?4800:3100
  const clamp=t=>Math.max(0,Math.min(1,t))
  const line=(!q.shape||['Burst','Spray','Lance'].includes(q.shape))
  const draw=now=>{
    if(state!==openExample||runId!==state.runId)return
    const elapsed=Math.min(pacing,now-start), miss=q.stat&&elapsed>2450
    const local=miss?elapsed-2450:elapsed
    const motion=clamp((local-360)/600),t=clamp((local-960)/470)
    const kick=Math.sin(motion*Math.PI),pulse=Math.sin(t*Math.PI)
    ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(floor,0,0)
    if(q.shape)for(const p of affected){
      const dist=range(q.shape==='Burst'?aim:origin,p)
      ctx.globalAlpha=.34+.65*clamp((motion+t-dist/Math.max(q.radius,1)) *3)
      rect(p,q.friendly?'#23866f':'#c46627',q.friendly?'#8dffe1':'#ffda75')
    }
    ctx.globalAlpha=1
    rect(origin,'#206694','#88eaff')
    for(const p of figures)ring(p,'#ffe084',.43)
    if(blocked) {
      mini(blocked,4,'#6b6374')
      ctx.beginPath()
      for(const side of [-1,1]){
        ctx.moveTo(px(blocked)-.25*cell,py(blocked)+side*.25*cell)
        ctx.lineTo(px(blocked)+.25*cell,py(blocked)-side*.25*cell)
      }
      ctx.strokeStyle='#ff7976';ctx.lineWidth=.085*cell;ctx.stroke()
    }
    mini(origin,0,'#69dcff',kick*.16)
    figures.forEach((p,i)=>mini(p,i+1,q.friendly?'#83ffe3':'#ff9278',pulse*(miss?.24:.08),pulse))
    if(line){
      const target=q.shape==='Lance'||q.shape==='Spray'?{x:origin.n-1+q.radius,y:0}:aim
      ctx.beginPath();ctx.moveTo(px(origin),py(origin));ctx.lineTo(px(target),py(target))
      ctx.setLineDash([.09*cell,.1*cell]);ctx.lineWidth=.04*cell;ctx.strokeStyle='#fff4b5ad';ctx.stroke();ctx.setLineDash([])
      if(kick>0){
        const x=px(origin)+(px(target)-px(origin))*motion,y=py(origin)+(py(target)-py(origin))*motion
        ctx.save();ctx.translate(x,y);ctx.shadowColor=q.stat==='WILL'?'#ea60ff':'#ffb33d'
        ctx.shadowBlur=cell*.3;ctx.fillStyle='#fff9ac'
        ctx.beginPath()
        if(q.stat==='DEX'){ctx.moveTo(.26*cell,0);ctx.lineTo(-.15*cell,.1*cell);ctx.lineTo(-.08*cell,0);ctx.lineTo(-.15*cell,-.1*cell)}
        else ctx.arc(0,0,.14*cell,0,Math.PI*2)
        ctx.fill();ctx.restore()
      }
    }
    if(t>0&&t<1)for(const p of figures){
      ctx.globalAlpha=pulse; ring(p,miss?'#8cdfff':q.friendly?'#75ffcf':'#fffba8',.27+.5*t)
      ctx.globalAlpha=1
    }
    const label=local<940?(q.effect||q.name)+' · '+(miss?'Second try':q.shape?'Watch the highlighted squares':'Aim at the gold ring'):
      !q.stat?(q.friendly?'Allies receive the effect.':q.danger?'Everyone in the area is affected.':'Enemies in the area are affected.'):
      miss?'Miss · 2 stars vs 2. The defender wins ties.':
      q.id==='curse'?'Success · 3 stars vs 2. Pull the target.':'Hit · 3 stars vs 2. '+(mods[q.id]?.massive?'Two wounds.':'The attack beats defense.')
    if(out.textContent!==label)out.textContent=label
    if(elapsed<pacing)state.raf=requestAnimationFrame(draw)
  }
  draw(start)
}
