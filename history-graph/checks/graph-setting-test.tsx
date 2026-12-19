// Run with GitHub Desktop's own test runner: node script/test.mjs <this file>
// Settings > Appearance has an option for the History commit graph: on by default, kept
// across restarts, and a History row draws the graph only when it is on.
import assert from 'node:assert'
import { describe, it } from 'node:test'
import * as path from 'node:path'
import { createRequire } from 'node:module'

const app = process.env.MODJOLT_APP_DIR || process.cwd()
// React from the app itself, where its components find it
const React = createRequire(path.join(app, 'app/package.json'))('react')
const src = (p: string) => import(path.join(app, 'app/src', p))

describe('History commit graph setting', () => {
  it('is an option in Settings > Appearance, on by default, kept, and followed by History rows', async () => {
    const { render, screen, fireEvent } = await import(path.join(app, 'app/test/helpers/ui/render.tsx'))
    const { Appearance } = await src('ui/preferences/appearance.tsx')
    const { ApplicationTheme } = await src('ui/lib/application-theme.ts')
    const fmt = await src('models/formatting-preferences.ts')

    const changes: boolean[] = []
    const props: any = {
      selectedTheme: ApplicationTheme.Light, onSelectedThemeChanged: () => {},
      selectedTabSize: 4, onSelectedTabSizeChanged: () => {},
      selectedDateFormat: fmt.getDateFormatPreference(), onSelectedDateFormatChanged: () => {},
      selectedTimeFormat: fmt.getTimeFormatPreference(), onSelectedTimeFormatChanged: () => {},
      selectedNumberFormat: fmt.getNumberFormatPreference(), onSelectedNumberFormatChanged: () => {},
      preferAbsoluteDates: false, onPreferAbsoluteDatesChanged: () => {},
      alwaysShowWorktreeList: false, onAlwaysShowWorktreeListChanged: () => {},
      showCommitGraph: true, onShowCommitGraphChanged: (v: boolean) => changes.push(v),
    }
    const view = render(<Appearance {...props} />)
    const box = screen.queryByRole('checkbox', { name: /commit graph/i })
    assert.ok(box, 'Settings > Appearance has no commit graph option')
    assert.strictEqual((box as HTMLInputElement).checked, true)
    fireEvent.click(box)
    assert.deepStrictEqual(changes, [false], 'turning the option off is not reported')
    view.rerender(<Appearance {...props} showCommitGraph={false} />)
    assert.strictEqual((box as HTMLInputElement).checked, false)
    view.unmount()

    // the saved value: on when never set, then whatever was chosen
    const store = await src('lib/commit-graph.ts')
    localStorage.removeItem('showCommitGraph')
    assert.strictEqual(store.getShowCommitGraph(), true, 'the graph should be on by default')
    store.setShowCommitGraph(false)
    assert.strictEqual(store.getShowCommitGraph(), false)
    store.setShowCommitGraph(true)
    assert.strictEqual(store.getShowCommitGraph(), true)

    // a History row draws the graph when it is given one, and is unchanged otherwise
    const { CommitListItem } = await src('ui/history/commit-list-item.tsx')
    const { Commit } = await src('models/commit.ts')
    const { CommitIdentity } = await src('models/commit-identity.ts')
    const { CommitGraphRow, commitGraphWidth } = await src('ui/history/commit-graph.tsx')
    const who = new CommitIdentity('Graph Check', 'graph-check@example.com', new Date())
    const commit = new Commit('a'.repeat(40), 'aaaaaaa', 'A commit', '', who, who, ['b'.repeat(40)], [], [])
    const item = (extra: any) => (
      <div id="commit-list">
        <CommitListItem gitHubRepository={null} commit={commit} selectedCommits={[]} emoji={new Map()} showUnpushedIndicator={false} accounts={[]} preferAbsoluteDates={false} {...extra} />
      </div>
    )
    const graphRow = { lane: 0, color: 0, isMerge: false, lines: [] }
    const withGraph = render(item({ graph: <CommitGraphRow row={graphRow} laneCount={2} height={50} />, graphWidth: commitGraphWidth(2) }))
    const row = withGraph.container.querySelector('.commit') as HTMLElement
    assert.ok(row.querySelector('svg circle'), 'a History row given a graph does not draw it')
    assert.strictEqual(row.style.paddingLeft, `${commitGraphWidth(2)}px`, 'the text is not moved aside for the graph')
    withGraph.unmount()
    const plain = render(item({}))
    const plainRow = plain.container.querySelector('.commit') as HTMLElement
    assert.strictEqual(plainRow.querySelector('svg circle'), null, 'a History row without a graph draws one')
    assert.strictEqual(plainRow.style.paddingLeft, '', 'a row without a graph is laid out differently')
    plain.unmount()
    console.log('OK: Settings > Appearance has "Show a commit graph in History", on by default and saved; a History row draws the graph only when it is on')
  })
})
