const assert = require('node:assert/strict')
const { phoneTest } = require('./phone.cjs')

phoneTest('tutorial', async ({ page, run, ensure, tap: press, command, shot }) => {
  const click = (key) => press('[data-lesson="' + key + '"]')
  const snap = (label) => (process.env.SNAPS ? shot(label, 280) : undefined)
  const tapSquare = async (x, y) => {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
    )
    const [cx, cy] = await run(
      '(()=>{const [x,y]=center({x:' +
        x +
        ',y:' +
        y +
        '});const box=canvas.getBoundingClientRect();return [box.left+offX+x*scale,box.top+offY+y*scale]})()'
    )
    await page.touchscreen.tap(cx, cy)
  }
  await snap('title')
  await command('tutorial')
  await command('course both')
  await ensure("tutorial.active&&!liveSave&&g.phase==='layout'")
  await click('exit')
  await ensure('!tutorial.active&&!liveSave&&!localStorage.getItem(saveKey)')
  await run(
    "modal.close();homeOpen=false;liveSave=true;newGame({...defaultSetup(),role:'both',human:true,layout:true});g.round=7;g.phase='play';g.points=4;render();goTitle()"
  )
  const save = await run('localStorage.getItem(saveKey)')
  assert.ok(save)
  await command('tutorial')
  await snap('tutorial-roles')
  await run('window.dungeonBack()')
  await ensure('!tutorial.active&&homeOpen&&modal.classList.contains("home")')
  for (const role of ['C', 'H', 'both']) {
    await command('tutorial')
    await command('course ' + role)
    await snap('welcome')
    await click(role === 'C' ? 'iron' : 'pal')
    await ensure(
      role === 'C'
        ? "modal.open&&modal.textContent.includes('Skulls')"
        : "modal.open&&!!modal.querySelector('.pickCard')"
    )
    await run('window.dungeonBack()')
    await click('tracker')
    await ensure("modal.open&&!!modal.querySelector('.adventureMat')")
    await snap('courseTracker')
    await run('window.dungeonBack()')
    await click('guide')
    await click('book')
    await ensure("modal.open&&modal.classList.contains('rulebook')")
    await press('[data-book="close"]')
    await ensure('tutorial.active&&!modal.open')
    const count = await run('practiceMatch(tutorial.role).lessons.length')
    for (let i = 0; i < count; i++) {
      await ensure("document.querySelector('#lessonHead small').textContent.includes('" + (i + 1) + " / ')")
      await ensure(
        "!modal.open&&practiceFace===null&&$('lessonDesk').scrollWidth<=$('lessonDesk').clientWidth+1&&$('lessonHead').scrollWidth<=$('lessonHead').clientWidth+1"
      )
      const step = await run(
        '(()=>{const l=practiceMatch(tutorial.role).lessons[' +
          i +
          '],q=l.target?.();return {title:l.title,point:q&&[q.x,q.y],action:l.action,alt:l.alternative,read:l.display==="cards",hasAction:!!l.run}})()'
      )
      if (i === 0) {
        await click('lessons')
        await ensure('modal.querySelectorAll(".chapterLink:disabled").length===5')
        await click('close')
      }
      if (step.read) {
        await ensure('document.querySelector("#lessonDesk [data-lesson=next]").disabled')
        await click(role === 'C' ? 'knuckle' : 'ranger')
        await run('window.dungeonBack()')
      }
      if (role === 'C' && ['Move the large base', 'Dungeon defended!'].includes(step.title))
        await snap(role + '-' + step.title)
      if (
        [
          'Spend the last three',
          'Roll for initiative',
          'Step beside the chest',
          'Choose a push',
          'Read the blast area',
          'Victory!'
        ].includes(step.title)
      )
        await snap(role + '-' + step.title)
      if (step.point) {
        await ensure(
          '!document.querySelector("#lessonDesk [data-lesson=next],#lessonDesk [data-lesson=act]")'
        )
        if (step.title === 'Choose the entrance') {
          await tapSquare(2, 5)
          await ensure("g.place==='start'&&$('learnHint').classList.contains('retry')")
          await click('locate')
          await ensure("g.place==='start'")
          await tapSquare(1, 5)
          await ensure("g.place==='heroes'")
          await click('prev')
          await ensure("g.place==='start'")
        }
        if (step.title === 'Target a large model') await tapSquare(18, 2)
        else if (step.alt) await click('alt')
        else await tapSquare(...step.point)
      } else await click(step.alt ? 'alt' : step.hasAction ? 'act' : 'next')
    }
    await ensure('!tutorial.active&&homeOpen&&liveSave&&g.round===7&&!g.winner')
    assert.equal(await run('localStorage.getItem(saveKey)'), save)
    console.log('Android', role, count, 'tutorial steps passed')
  }
  await command('tutorial')
  await command('course both')
  await run('window.dungeonBack()')
  await click('jump ' + (await run('practiceMatch().chapters.at(-1).index')))
  await ensure("actor().type==='pal'&&g.round===4")
  await click('lessons')
  await press('#popup [data-lesson="exit"]')
  await command('resume')
  await ensure('g.round===7&&liveSave&&!homeOpen&&!modal.open')
  console.log(
    'Android' +
      ' tutorial · ' +
      'all three paths · ' +
      'board taps, chapters, Back, rulebook and save restoration passed'
  )
})
