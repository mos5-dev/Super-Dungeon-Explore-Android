const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest(
  'aim',
  async ({ page, run, ensure, shot, tap: bySelector }) => {
    await page.waitForTimeout(380)
    const prepare =
      "liveSave=true;homeOpen=false;skill=planned=null;modal.close();newGame({...defaultSetup(),role:'both',human:true,layout:true,rooms:[{id:3325,r:0},{id:3313,r:0},{id:3357,r:1}]});g.round=2;g.units=[];g.seq=0;g.phase='play';g.side='H';g.points=4;field=Array.from({length:12},()=>Array(36).fill('.'));viewCache.clear();"
    const press = (x, y) => page.touchscreen.tap(x, y)
    const choose = (k) => bySelector('#side [data-do="action ' + k + '"]')
    const review = () => bySelector('.aimButtons [data-do="reviewAim"]')
    const tile = async (x, y) => {
      const xy = await run(
        '(()=>{const r=canvas.getBoundingClientRect();return [r.x+offX+worldX(' +
          x +
          ')*scale,r.y+offY+worldY(' +
          y +
          ')*scale]})()'
      )
      await ensure('document.elementFromPoint(' + xy + ')===canvas')
      await press(...xy)
      await page.waitForTimeout(125)
    }
    const start = async (key, units, origin = '5,5') => {
      await run(
        prepare +
          "add('rogue'," +
          origin +
          ');' +
          units +
          "add('tower',11,11);equip($id(1),relics.find(c=>c.skill==='" +
          key +
          "'));beginUnit($id(1));roomView(0)"
      )
      await page.waitForTimeout(300)
      await choose(key)
      await page.waitForTimeout(250)
    }
    const visible = async (selector) =>
      await ensure(
        "(()=>{const e=document.querySelector('" +
          selector +
          "'),r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0&&r.right<=innerWidth&&r.left>=0&&r.height>32&&e.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))})()"
      )
    // Check the two basic attacks at rest and while each is selected.
    await run(prepare + "add('ruby',5,5);add('knuckle',5,6);beginUnit($id(1));roomView(0)")
    const basicButtons = '#side button[data-do="action strike"], #side button[data-do="action rubyMagic"]'
    const checkLabels = async () => {
      const labels = await page.locator(basicButtons).evaluateAll((els) =>
        els.map((e) => ({
          title: e.querySelector('b').innerText.trim(),
          subtitle: !!e.querySelector('small.granted')
        }))
      )
      assert.deepEqual(labels, [
        { title: 'Melee', subtitle: false },
        { title: 'Magic', subtitle: false }
      ])
    }
    await checkLabels()
    for (const action of ['strike', 'rubyMagic']) {
      await choose(action)
      await ensure("skill==='" + action + "'")
      await checkLabels()
      if (action === 'rubyMagic') await shot('Ruby-actions')
    }
    // Hit-test the board itself, including the full 2×2 base. A single legal
    // corner is enough, but a wall that hides every square still wins.
    for (const [k, units, x, y] of [
      ['strike', "add('pal',5,5);add('rex',6,6)", 6, 6],
      ['missile', "add('ranger',2,5);add('rex',8,5);field[5][6]='#'", 8, 5]
    ]) {
      for (const tx of [x, x + 1])
        for (const ty of [y, y + 1]) {
          await run(prepare + units + ';beginUnit($id(1));roomView(0)')
          await choose(k)
          await page.waitForTimeout(150)
          await tile(tx, ty)
          const validTap = k === 'missile' && ty === 6
          const expectedX = validTap ? tx : x
          await ensure(
            'modal.open&&staged.b===$id(2)&&staged.hit.x===' +
              expectedX +
              '&&staged.hit.y===6&&canFocusSquare(actor(),skill,staged.hit)'
          )
          await run('dungeonBack()')
        }
    }
    await run(
      prepare + "add('ranger',2,5);add('rex',8,5);field[5][6]=field[6][6]='#';beginUnit($id(1));roomView(0)"
    )
    await choose('missile')
    await page.waitForTimeout(150)
    await ensure("rangeView?.selected==='missile' && !rangeView.targets.size && !targets(actor(),'missile').length")
    for (const x of [8, 9])
      for (const y of [5, 6]) {
        await tile(x, y)
        await ensure('!modal.open&&!aims.includes($id(2))&&actor().left===3')
      }
    await bySelector('#rangePanel [data-do="hideRange"]')
    await ensure('!rangeView&&!skill&&!staged&&actor().left===3')
    console.log(
      'Android',
      'Melee and Missile board taps on all four squares, partial cover and full wall passed'
    )
    await start('blast', "add('pal',5,6);add('ruby',4,6);add('herald',6,5);")
    const saved = await run('JSON.stringify(g)')
    await ensure(
      "!modal.open&&skill==='blast'&&planned.cells.length===9&&planned.units.length===4&&planned.danger.length===3"
    )
    await ensure("document.querySelector('.aimButtons .primary').disabled")
    await tile(6, 5)
    await ensure('planned.target===$id(4)&&!modal.open&&planned.units.includes(actor())&&actor().left===3')
    await shot('backblast')
    await visible('.aimButtons .primary')
    await review()
    await ensure(
      "modal.open&&staged.k==='blast'&&modal.querySelectorAll('.previewPack>div').length===4&&modal.querySelectorAll('.allyWarn').length===3"
    )
    await shot('review')
    await visible('.reviewStrike .buttons .primary')
    await bySelector('.reviewStrike .buttons [data-do="close"]')
    await ensure('!staged&&!modal.open&&planned.target===$id(4)&&actor().left===3')
    await tile(4, 4)
    await ensure(
      "planned.cells.length===9&&!planned.target&&document.querySelector('.aimButtons .primary').disabled"
    )
    await run('dungeonBack()')
    await ensure('!skill&&!planned&&!modal.open')
    assert.equal(await run('JSON.stringify(g)'), saved)
    await choose('blast')
    await page.waitForTimeout(180)
    await tile(6, 5)
    await review()
    await bySelector('#popup [data-do="confirmHit"]')
    await ensure('actor().left===2&&!planned&&!skill&&!staged')
    await run('executeStrike()')
    await ensure('actor().left===2')
    console.log(
      'Android',
      'Backblast, 3 friendly hits, on-screen controls, cancel, re-aim and spend once passed'
    )
    await start(
      'breath',
      "add('pal',6,3);add('ruby',6,7);add('herald',5,2);add('gouger',8,5);add('whelp',3,1);add('knuckle',8,4);field[5][3]='#';viewCache.clear();"
    )
    await tile(5, 2)
    await ensure(
      'planned.target===$id(4)&&planned.cells.length===25&&planned.units.length===3&&planned.danger.length===1&&planned.danger[0]===$id(2)&&!modal.open'
    )
    await ensure("/Dangerous/.test($('side').innerText)")
    // Flat arena for precise mask counts. The screenshot below uses a real board.
    await tile(1, 5)
    await ensure("!planned.target&&!planned.cells.length&&planned.note==='Sight blocked'")
    await tile(7, 5)
    await ensure(
      "!planned.target&&planned.cells.length===25&&planned.units.includes($id(5))&&document.querySelector('.aimButtons .primary').disabled"
    )
    await tile(8, 5)
    await ensure(
      'planned.target===$id(5)&&planned.units.length===2&&!planned.danger.length&&!modal.open&&actor().left===3'
    )
    await ensure("!/Dangerous|Allies are safe|No allies in the area/i.test($('side').innerText)")
    await review()
    await ensure('!/Dangerous|Allies are safe|No allies in the area/i.test(modal.innerText)')
    await ensure(
      "modal.querySelectorAll('.previewPack>div').length===planned.units.length&&staged.hit.x===8&&staged.hit.y===5"
    )
    await page.keyboard.press('Escape')
    await ensure('!modal.open&&!staged&&planned.target===$id(5)')
    await bySelector('.aimButtons [data-do="move"]')
    await ensure('!planned&&actor().left===3')
    console.log('Android', 'Spray, changed direction, neutral floor, wall, allied risk and Adjust aim passed')

    await start('splash', "add('rex',8,5);add('knuckle',7,5);add('gouger',10,5);add('pal',9,4);")
    await tile(8, 5)
    await ensure(
      'planned.target===$id(2)&&planned.units.length===2&&planned.units.includes($id(3))&&!planned.danger.length'
    )
    await tile(9, 5)
    await ensure(
      'planned.point.x===9&&planned.units.includes($id(4))&&!planned.units.includes($id(3))&&planned.units.length===2&&planned.cells.length===9'
    )
    await review()
    await ensure("staged.hit.x===9&&modal.querySelectorAll('.previewPack>div').length===2")
    await run('dungeonBack();dungeonBack()')
    await start('splash', "add('rex',11,5);")
    await tile(11, 5)
    await ensure('planned.target===$id(2)')
    await run('selectAim({x:12,y:5})')
    await ensure('planned.target===$id(2)&&planned.point.x===11&&planned.point.y===5')
    // Only the front corner of this 2×2 is within six, even diagonally.
    await start('splash', "add('rex',8,8);", '2,2')
    for (const x of [8, 9])
      for (const y of [8, 9]) {
        await run('selectAim({x:' + x + ',y:' + y + '})')
        await ensure(
          'planned.target===$id(2)&&planned.point.x===8&&planned.point.y===8&&planned.units.filter(u=>u===$id(2)).length===1'
        )
      }
    await review()
    await ensure('staged.hit.x===8&&staged.hit.y===8')
    await run('dungeonBack();dungeonBack()')
    await start('splash', "add('rex',9,5);", '2,2')
    await run('selectAim({x:9,y:5})')
    await ensure("!planned.target&&planned.note==='Out of range'")
    await run('dungeonBack()')
    console.log(
      'Android',
      'Burst selects exact tile on 2×2 base, no double hits, legal fallback on all four squares, no invalid targets'
    )
    await run(
      prepare +
        "add('rogue',4,5);add('pal',6,5);add('knuckle',4,4);add('tower',9,8);add('mage',4,6);field[5][5]='#';beginUnit($id(1));roomView(0)"
    )
    await choose('bam')
    await ensure(
      '!planned.cells.some(p=>p.x===6&&p.y===5)&&!planned.units.includes($id(3))&&planned.units.includes($id(5))'
    )
    await review()
    await bySelector('#popup [data-do="confirmHit"]')
    await ensure('!hidden($id(2))&&!hidden($id(3))&&hidden($id(5))&&actor().left===2&&!actor().cloud')
    console.log('Android', 'Smoke respects walls in preview and play')
    const masks = await run(
      '(()=>{' +
        prepare +
        `
 const a=add('rogue',5,5),t=add('knuckle',6,5),u=add('pal',6,6)
 const result={}
 for(const k of ['blast','hammer','cleave','bite','breath','sparkle','wibble','storm','bam','curse','vent','tail','volcano','tremor','spray','wave','quake','thorn','solar','acorn','splash','splish','cannon']){
  const plan=aimPlan(a,k,{x:6,y:5},[a,t])
  if(!plan.target||!plan.units.includes(k==='bam'?u:t))throw Error('aim '+k)
  if(!['wibble','bam'].includes(k)){
   for(let x=0;x<12;x++)for(let y=0;y<12;y++){
    const actual=!!attackSquare(a,k,{x,y},plan.point)
    if(actual!==plan.cells.some(p=>p.x===x&&p.y===y))throw Error(k+' '+x+' '+y)
   }
  }
  result[k]=plan.cells.length
 }
 return result
})()`
    )
    assert.equal(masks.hammer, 9)
    assert.equal(masks.cleave, 3)
    assert.equal(masks.tail, 6)
    assert.equal(masks.bite, 6)
    assert.equal(masks.wibble, 1)
    console.log('Android', Object.keys(masks).length, 'templates checked, attack geometry matches combat')
    await run(
      prepare.replace('id:3325,r:0},{id:3313', 'id:3313,r:0},{id:3325').split(';field=')[0] +
        ";add('rogue',5,8);add('pal',6,6);add('ruby',6,10);add('herald',5,5);add('gouger',8,8);add('whelp',3,4);add('knuckle',8,7);add('tower',7,1);equip($id(1),relics.find(c=>c.skill==='breath'));beginUnit($id(1));roomView(0)"
    )
    await page.waitForTimeout(300)
    await choose('breath')
    await page.waitForTimeout(200)
    await tile(5, 5)
    await ensure('planned.target&&planned.cells.length===25&&planned.danger.length===1&&!modal.open')
    await shot('spray')
    for (const [width, height] of [
      [360, 640],
      [844, 390],
      [384, 738]
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(300)
      await visible('.aimButtons .primary')
      await review()
      await page.waitForTimeout(180)
      await visible('.reviewStrike .buttons .primary')
      await bySelector('.reviewStrike .buttons [data-do="close"]')
      await ensure('planned.target&&!modal.open')
    }
    console.log('Small phone and landscape controls visible')
  },
  { width: 412, height: 850, timeout: 5000 }
)
