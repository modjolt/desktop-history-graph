GitHub Desktop 4.0.1 with one patch: [`history-graph/patch.diff`](https://github.com/modjolt/desktop-history-graph/blob/main/history-graph/patch.diff). It draws a commit graph beside the commits in History: a lane for the main line, a lane and colour for each branch, and a line from every commit to its parents. Settings > Appearance > "Show a commit graph in History" turns it off and on.

Built from GitHub Desktop's source at commit `53be01dadf55cbbdd494838c7b3e6492ab86d317` (release-4.0.1) by [the workflow in this repository](https://github.com/modjolt/desktop-history-graph/blob/main/.github/workflows/release.yml). Before the release, the mod's checks and GitHub Desktop's own tests for the same screens ran against that source, and each download was started on a fresh machine, where History was opened on a test repository and the graph checked against git. Check a file with `gh attestation verify <file> -R modjolt/desktop-history-graph`, or with `SHA256SUMS.txt`.

| File | For |
|---|---|
| `desktop-history-graph-macos-arm64.zip` | macOS, Apple silicon |
| `desktop-history-graph-macos-x64.zip` | macOS, Intel |
| `desktop-history-graph-windows-x64.zip` | Windows, x64. Unzip and run `DesktopHistoryGraph.exe` |

It is called Desktop History Graph and installs next to GitHub Desktop: your GitHub Desktop and its settings are not touched, and you sign in to it on its own. It has its own icon instead of GitHub's logos, it never checks for updates, and it never sends usage stats ([what the release build changes](https://github.com/modjolt/desktop-history-graph/blob/main/build/release-only.sh)).

On macOS the app is not signed by a developer. After unzipping, run `xattr -dr com.apple.quarantine "Desktop History Graph.app"` once, or macOS will say it is damaged. On Windows, SmartScreen may ask you to confirm the first start.

Not made or endorsed by GitHub.

Made with [ModJolt](https://github.com/modjolt/modjolt), an open-source tool: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. [More mods like this one](https://github.com/modjolt/modjolt#real-requests-working-solutions).
