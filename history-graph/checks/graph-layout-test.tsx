// Run with GitHub Desktop's own test runner: node script/test.mjs <this file>
// Builds a repository with three merged branches, lays out the commit graph for `git log`
// with the app's own code, draws every row with the app's own History row component, and
// measures what was drawn: dots, lines, lanes and colours, against what git says.
import assert from 'node:assert'
import { describe, it } from 'node:test'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const app = process.env.MODJOLT_APP_DIR || process.cwd()
// React from the app itself, where its components find it
const React = createRequire(path.join(app, 'app/package.json'))('react')
const RowHeight = 50

function makeRepository() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'hg-layout-'))
  let tick = 1700000000
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' }
  const git = (...args: string[]) => {
    tick += 60
    const d = `${tick} +0000`
    return execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...env, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d } }).trim()
  }
  const commit = (file: string, message: string) => {
    fs.appendFileSync(path.join(repo, file), message + '\n')
    git('add', '.')
    git('commit', '-q', '-m', message)
  }
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Graph Check')
  git('config', 'user.email', 'graph-check@example.com')
  git('config', 'commit.gpgsign', 'false')
  commit('notes.txt', 'Initial commit')
  commit('notes.txt', 'Add notes')
  git('checkout', '-q', '-b', 'feature-a')
  commit('a.txt', 'Feature A: first step')
  commit('a.txt', 'Feature A: second step')
  git('checkout', '-q', 'main')
  commit('notes.txt', 'Fix a typo on main')
  git('merge', '-q', '--no-ff', '-m', "Merge branch 'feature-a'", 'feature-a')
  git('checkout', '-q', '-b', 'feature-b')
  commit('b.txt', 'Feature B: first step')
  git('checkout', '-q', 'main')
  commit('notes.txt', 'Update the notes')
  git('checkout', '-q', '-b', 'feature-c')
  commit('c.txt', 'Feature C: one change')
  git('checkout', '-q', 'feature-b')
  commit('b.txt', 'Feature B: second step')
  git('checkout', '-q', 'main')
  git('merge', '-q', '--no-ff', '-m', "Merge branch 'feature-b'", 'feature-b')
  git('merge', '-q', '--no-ff', '-m', "Merge branch 'feature-c'", 'feature-c')
  commit('notes.txt', 'Release 1.0')
  const log = git('log', '--format=%H %P%x09%s').split('\n').map(l => {
    const [ids, subject] = l.split('\t')
    const [sha, ...parents] = ids.split(' ').filter(Boolean)
    return { sha, parents, subject }
  })
  const firstParent = new Set(git('log', '--first-parent', '--format=%H').split('\n'))
  fs.rmSync(repo, { recursive: true, force: true })
  return { log, firstParent }
}

/** The start and end of an SVG path made of M, L and C commands. */
function ends(d: string) {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
  return { a: { x: n[0], y: n[1] }, b: { x: n[n.length - 2], y: n[n.length - 1] } }
}

describe('History commit graph', () => {
  it('lays out and draws the graph of a repository with merged branches', async () => {
    let layout: any, row: any, render: any
    try {
      layout = await import(path.join(app, 'app/src/lib/commit-graph.ts'))
      row = await import(path.join(app, 'app/src/ui/history/commit-graph.tsx'))
    } catch (e) {
      assert.fail('this GitHub Desktop has no commit graph for History (' + String(e).split('\n')[0] + ')')
    }
    render = (await import(path.join(app, 'app/test/helpers/ui/render.tsx'))).render

    const { log, firstParent } = makeRepository()
    const byParents = new Map(log.map(c => [c.sha, c.parents]))
    const graph = layout.computeCommitGraph(log.map(c => c.sha), (sha: string) => byParents.get(sha))

    // draw every row with the app's component, as the History list does
    const drawn = log.map(c => {
      const r = graph.rows.get(c.sha)
      assert.ok(r, `no graph row for "${c.subject}"`)
      const { container, unmount } = render(<row.CommitGraphRow row={r} laneCount={graph.laneCount} height={RowHeight} />)
      const svg = container.querySelector('svg')
      assert.ok(svg, `no graph drawn for "${c.subject}"`)
      const dots = [...svg.querySelectorAll('circle')].map((d: any) => ({ x: Number(d.getAttribute('cx')), y: Number(d.getAttribute('cy')), cls: d.getAttribute('class') }))
      const lines = [...svg.querySelectorAll('path')].map((p: any) => ({ ...ends(p.getAttribute('d')), cls: p.getAttribute('class') }))
      const width = Number(svg.getAttribute('width'))
      unmount()
      return { c, dots, lines, width }
    })

    for (const r of drawn) {
      assert.strictEqual(r.dots.length, 1, `"${r.c.subject}" should have one dot`)
      assert.ok(r.dots[0].x < r.width, `the dot of "${r.c.subject}" is outside the graph`)
      assert.strictEqual(r.dots[0].y, RowHeight / 2)
    }
    // the main line is one lane at the left; branch commits are to its right
    const mainX = drawn.filter(r => firstParent.has(r.c.sha)).map(r => r.dots[0].x)
    assert.strictEqual(new Set(mainX).size, 1, `the main line is not one lane: ${mainX}`)
    for (const r of drawn.filter(r => !firstParent.has(r.c.sha))) {
      assert.ok(r.dots[0].x > mainX[0], `"${r.c.subject}" is drawn on the main line`)
    }
    const at = (s: string) => drawn.find(r => r.c.subject === s)!
    assert.strictEqual(at('Feature B: first step').dots[0].x, at('Feature B: second step').dots[0].x, "Feature B's commits are in different lanes")
    assert.notStrictEqual(at('Feature C: one change').dots[0].x, at('Feature B: second step').dots[0].x, 'Feature B and C, open at the same time, share a lane')
    const colour = (cls: string) => cls.match(/lane-color-\d+/)![0]
    assert.notStrictEqual(colour(at('Feature B: first step').dots[0].cls), colour(at('Release 1.0').dots[0].cls), 'a branch has the main line colour')

    // lines join up from row to row
    const edge = (r: (typeof drawn)[0], y: number) =>
      [...new Set(r.lines.flatMap(l => [l.a, l.b]).filter(p => p.y === y).map(p => p.x))].sort((a, b) => a - b)
    for (let i = 0; i + 1 < drawn.length; i++) {
      assert.deepStrictEqual(edge(drawn[i + 1], 0), edge(drawn[i], RowHeight), `lines do not join between "${drawn[i].c.subject}" and "${drawn[i + 1].c.subject}"`)
    }
    assert.deepStrictEqual(edge(drawn[drawn.length - 1], RowHeight), [], 'a line runs on below the first commit')

    // every commit has a line down for each parent, and the lines reach those parents
    for (const r of drawn) {
      const d = r.dots[0]
      const down = r.lines.filter(l => l.a.x === d.x && l.a.y === d.y && l.b.y === RowHeight)
      assert.strictEqual(new Set(down.map(l => l.b.x)).size, r.c.parents.length, `"${r.c.subject}" has ${r.c.parents.length} parent(s), ${down.length} line(s) go down`)
    }
    // follow each line down to the commit it reaches
    for (let i = 0; i < drawn.length; i++) {
      const d = drawn[i].dots[0]
      for (const start of drawn[i].lines.filter(l => l.a.x === d.x && l.a.y === d.y)) {
        let x = start.b.x
        let j = i + 1
        for (; j < drawn.length; j++) {
          const into = drawn[j].lines.find(l => l.a.y === 0 && l.a.x === x)!
          assert.ok(into, `a line from "${drawn[i].c.subject}" stops at "${drawn[j].c.subject}"`)
          if (into.b.y !== RowHeight) break // it reached this row's dot
          x = into.b.x
        }
        assert.ok(drawn[i].c.parents.includes(drawn[j].c.sha), `a line from "${drawn[i].c.subject}" reaches "${drawn[j]?.c.subject}", which is not its parent`)
      }
    }
    console.log(`OK: the commit graph puts the main line in one lane, three merged branches in ${graph.laneCount - 1} more lanes, in colours of their own, joins every line from row to row, and every line from a commit reaches one of its parents`)
  })
})
