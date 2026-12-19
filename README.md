# GitHub Desktop, with a commit graph in History

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by GitHub or the GitHub Desktop project.

![GitHub Desktop's History tab on Bitcoin Core's repository, with a commit graph beside the commits: the main line in one lane at the left and each merged pull request's branch in a lane and colour of its own](images/history-graph.png)

Adds a commit graph to History in [GitHub Desktop](https://github.com/desktop/desktop) **4.0.1**: beside each commit, a lane for the main line, a lane and colour for each branch, and a line from every commit to its parents, so you see where a branch started and where it was merged.

[207 people asked for this](https://github.com/desktop/desktop/issues/9452), and the request has been open since April 2020 (counted on 2026-12-19).

**Get it.** GitHub Desktop 4.0.1 with this mod, for macOS (Apple silicon or Intel) and Windows x64: [download](https://github.com/modjolt/desktop-history-graph/releases/latest). It installs next to your GitHub Desktop as Desktop History Graph, so your GitHub Desktop and its settings are not touched; you sign in to it on its own. It has its own icon instead of GitHub's logos, never updates itself and never sends usage stats. On macOS, after unzipping, run `xattr -dr com.apple.quarantine "Desktop History Graph.app"` once (the app is not signed by a developer).

**Asked for in** [desktop #9452](https://github.com/desktop/desktop/issues/9452).

## Install

**Runs on macOS.** On Linux there is a known issue: GitHub Desktop is made for macOS and Windows, and Linux builds come from the community fork shiftkey/desktop, which this mod has not been tried on.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me desktop/desktop with this exact mod: https://github.com/modjolt/desktop-history-graph/tree/dbe215d9cd594ef6e96245679ef8f85b155a0e52/history-graph and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the GitHub Desktop version the mod names. Before the install, run git submodule update --init --depth 1 in the copy. With npm 11.19 or newer, install scripts are blocked: set the install command with modjolt config install 'npm install-scripts approve --all && (cd app && npm install-scripts approve --all) && npm ci --no-audit --no-fund; s=$?; git checkout -- package.json app/package.json; exit $s'. GitHub Desktop's build copies files ModJolt's isolation refuses, and the build command in mod.json loads a small helper for that: before the import, copy the two files in build/isolated-build/ of this repository into .apex/tools/ of the copy. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `dbe215d9cd594ef6e96245679ef8f85b155a0e52`.

## What it does and does not do

A graph beside the History list, drawn from the commits' parents. Shown here on Bitcoin Core's history, where each merged pull request has its own lane.

**Lanes.** The main line stays in one lane at the left. Each branch gets a lane of its own and a colour, and the lines curve where a branch starts and where it is merged.

**Fast.** The graph is worked out once for the commits loaded, and again only when they change.

**A setting.** Settings > Appearance > "Show a commit graph in History", on by default. Turn it off and History is as before, at once.

**Limits.** It draws in History, for the branch you are on. When you compare branches (Behind / Ahead), the list has no graph. At most 8 lanes are drawn; with more branches open at once, the rest are left out of the drawing. It is a change to the source, so it works in a GitHub Desktop built from it, not in the one installed from GitHub.

**Without ModJolt.** It is an ordinary patch. With Node.js 24 and Python 3:

```bash
git clone --depth 1 -b release-4.0.1 https://github.com/desktop/desktop.git desktop-history-graph-app
cd desktop-history-graph-app
git submodule update --init --depth 1
curl -fsSL https://raw.githubusercontent.com/modjolt/desktop-history-graph/main/history-graph/patch.diff | git apply
npm ci
npm run build:dev
npm start
```

With npm 11.19 or newer, run `npm install-scripts approve --all` in the folder and in `app/` before `npm ci`.

**Until now** the answers in the request were other apps: Fork, Sourcetree, GitKraken, or `git log --graph` in a terminal.

**Tests.** The checks build the graph of a repository with three merged branches and compare it with git: one dot per commit, the main line in one lane at the left, each branch in a lane and colour of its own, every line joined from row to row, and every line from a commit reaching one of its parents. Another check renders Appearance: the setting is on by default, a click turns it off and it is saved, and a History row has the graph only when it is on. A guard runs GitHub Desktop's own tests for Appearance and for commit history and details. A whole-app check opened the built app on a Mac, on the same repository: History draws the graph as git has it, the setting turns it off and on at once, and History lists the same commits as `git log`. GitHub Desktop's type check, ESLint and Prettier pass.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. | 2026-12-19, on a Mac, with ModJolt 0.4.0-rc.6. Code: GitHub Desktop release-4.0.1, mod tree `dbe215d9cd594ef6e96245679ef8f85b155a0e52`. Evidence: `history-graph/images/history-graph.png` in that tree. Checks: `graph`, `setting` and `history-unchanged`. |
| Linux | Known issue: GitHub Desktop is made for macOS and Windows, and Linux builds come from the community fork shiftkey/desktop, which this mod has not been tried on. | Not recorded. |

Checked with Node.js 24. Node.js 24 and Python 3. GitHub Desktop needs its git submodules (git submodule update --init) and about 3 GB on disk; installing and building took about 6 minutes on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by GitHub or the GitHub Desktop project; the code change follows GitHub Desktop's MIT licence ([UPSTREAM-LICENSE](history-graph/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
