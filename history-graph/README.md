<!-- modjolt:generated start -->

# desktop/desktop: A commit graph next to the History list in GitHub Desktop: lanes for…

**Author not named**

A community mod. Not reviewed by ModJolt. Not endorsed by desktop.

A commit graph next to the History list in GitHub Desktop: lanes for branches, merges and branch points, drawn from the commits' parents, with a setting in Appearance to turn it off (desktop/desktop#9452)

![GitHub Desktop's History tab on Bitcoin Core's repository, with a commit graph beside the commits: the main line in one lane at the left and each merged pull request's branch in a lane and colour of i](evidence/history-graph.png)

_GitHub Desktop's History tab on Bitcoin Core's repository, with a commit graph beside the commits: the main line in one lane at the left and each merged pull request's branch in a lane and colour of i (mod content `a85c91a1b100`, date not recorded)._

## Use

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** There is no link to paste. The request appears when the mod is published. Until then this copy is the mod.

To run it yourself: approve it in your own terminal, then `modjolt use`.

Nothing from the mod runs until you approve it in your own terminal. ModJolt is tested with Node.js 20, 22 and 24.

## Share

Nothing is sent until you approve a publish plan in your own terminal. The repository would be under your GitHub account. The description would not call it an official ModJolt mod.

## Where it runs, and what was checked

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. The checks ran the app on the host. | Code: commit `53be01dadf55` (from tag `release-4.0.1`), mod content `a85c91a1b100`. Environment: macOS 27.3 (Apple silicon), on the host. Checks: graph passed, setting passed, history-unchanged passed. Date: 2026-12-19. ModJolt 0.4.0-rc.6. |
| Linux | Not recorded. | Not recorded. |

ModJolt has not reviewed this mod. The author's own verification is not assumed: ModJolt runs every check again on your machine when you import it. The checks ran with Node 24.22.3.

## What it does and does not do

It changes these files of desktop/desktop at commit `53be01dadf55` (from tag `release-4.0.1`):

- `app/src/lib/app-state.ts`
- `app/src/lib/commit-graph.ts`
- `app/src/lib/stores/app-store.ts`
- `app/src/ui/app.tsx`
- `app/src/ui/dispatcher/dispatcher.ts`
- `app/src/ui/history/commit-graph.tsx`
- `app/src/ui/history/commit-list-item.tsx`
- `app/src/ui/history/commit-list.tsx`
- `app/src/ui/history/compare.tsx`
- `app/src/ui/preferences/appearance.tsx`
- `app/src/ui/preferences/preferences.tsx`
- `app/src/ui/repository.tsx`
- `app/styles/ui/history/_commit-list.scss`
- `app/test/unit/ui/appearance-test.tsx`
- `app/test/unit/ui/assisted-commit-details-test.tsx`
- `app/test/unit/ui/assisted-commit-history-test.tsx`

| Check | What it shows | Command |
|---|---|---|
| `graph` | proof: failed without the mod, passed with it | `node script/test.mjs "$MODJOLT_CHECKS/graph-layout-test.tsx"` |
| `setting` | proof: failed without the mod, passed with it | `node script/test.mjs "$MODJOLT_CHECKS/graph-setting-test.tsx"` |
| `history-unchanged` | guard: passed with and without the mod | `node script/test.mjs app/test/unit/ui/appearance-test.tsx app/test/unit/ui/assisted-commit-history-test.tsx app/test/uni…` |

It does not touch your existing copies of desktop or their data: your agent fetches a fresh copy. Undo restores code, not data the app stored while the mod ran. A check proves the behaviour it tests, not that the code is safe.

**Safety.** Someone else's code. Its checks, dependency install and build then run in the operating system's sandbox and with no network (the dependency download alone reaches package registries, and runs no scripts; the dependencies' install scripts, the app's own lifecycle scripts such as `prepare`, and builds then run sandboxed without network). The app then runs with your own rights.

## Licence

- Upstream: [desktop/desktop](https://github.com/desktop/desktop), MIT; its licence file: [UPSTREAM-LICENSE](UPSTREAM-LICENSE) (`LICENSE`). The change follows the upstream licence.
- This repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)), unless their creator says otherwise.
- Independent of the desktop/desktop project. Licence notices stay if the credit below is removed.

<!-- modjolt:generated end -->

Made with [ModJolt](https://github.com/modjolt/modjolt). This line may be removed. The licence notice stays.
