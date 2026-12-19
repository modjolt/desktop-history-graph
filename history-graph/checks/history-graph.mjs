// The whole app: builds a small repository with three merged branches, starts GitHub Desktop
// on it with a throwaway profile (the production build in out/main.js, or a packaged app
// named by DESKTOP_APP_EXE), opens History and measures what is drawn in each row of the
// commit list. Where the lines and dots are is compared with the repository's real history,
// read with git. The window is made invisible and click-through while it runs.
//
// It needs a desktop session: Electron cannot open a window inside the sandbox ModJolt runs
// its own checks in, so those (graph-layout-test.tsx, graph-setting-test.tsx) test the same
// code without the app, and this one runs on the computer itself and in the release builds.
//
//   node history-graph.mjs stock    History lists the same commits as git log, in the same order, and a click shows a commit  (guard)
//   node history-graph.mjs graph    a commit graph is drawn beside the list: one lane for the main line, others for branches, lines joined from row to row  (proof)
//   node history-graph.mjs setting  Settings > Appearance turns the graph off and on again, at once  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const mode = process.argv[2];
if (!["stock", "graph", "setting"].includes(mode)) {
  console.error("usage: node history-graph.mjs stock|graph|setting");
  process.exit(2);
}
const app = process.env.MODJOLT_APP_DIR || process.cwd();
// DESKTOP_APP_EXE: a packaged app (a release download) instead of the build in out/
const packaged = process.env.DESKTOP_APP_EXE;
const main = path.join(app, "out/main.js");
if (!packaged && !fs.existsSync(main)) {
  console.error("no built GitHub Desktop in " + app + " (run the build first)");
  process.exit(2);
}
const require = createRequire(path.join(app, "package.json"));
const { _electron } = require("@playwright/test");
const electronPath = packaged || require("electron");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hg-"));
const home = path.join(dir, "home");
const repo = path.join(dir, "graph-demo");
fs.mkdirSync(home);
fs.mkdirSync(repo);
const env = {
  ...process.env, HOME: home, GIT_CONFIG_GLOBAL: path.join(home, ".gitconfig"), GIT_CONFIG_SYSTEM: path.join(home, ".gitconfig-system"),
  XDG_CONFIG_HOME: path.join(home, ".config"), SSH_AUTH_SOCK: "", GIT_SSH_COMMAND: "false",
};
let tick = 1700000000;
const git = (...args) => {
  tick += 60; // one commit a minute: git log lists them in a fixed order
  const d = `${tick} +0000`;
  return execFileSync("git", args, { cwd: repo, encoding: "utf8", env: { ...env, GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d } }).trim();
};
const commit = (message) => { fs.appendFileSync(path.join(repo, "notes.txt"), message + "\n"); git("add", "."); git("commit", "-q", "-m", message); };
git("init", "-q", "-b", "main");
git("config", "user.name", "Graph Check");
git("config", "user.email", "graph-check@example.com");
git("config", "commit.gpgsign", "false");
commit("Initial commit");
commit("Add notes");
git("checkout", "-q", "-b", "feature-a");
fs.writeFileSync(path.join(repo, "a.txt"), "a\n"); git("add", "."); git("commit", "-q", "-m", "Feature A: first step");
fs.appendFileSync(path.join(repo, "a.txt"), "a2\n"); git("add", "."); git("commit", "-q", "-m", "Feature A: second step");
git("checkout", "-q", "main");
commit("Fix a typo on main");
git("merge", "-q", "--no-ff", "-m", "Merge branch 'feature-a'", "feature-a");
git("checkout", "-q", "-b", "feature-b");
fs.writeFileSync(path.join(repo, "b.txt"), "b\n"); git("add", "."); git("commit", "-q", "-m", "Feature B: first step");
git("checkout", "-q", "main");
commit("Update the notes");
git("checkout", "-q", "-b", "feature-c");
fs.writeFileSync(path.join(repo, "c.txt"), "c\n"); git("add", "."); git("commit", "-q", "-m", "Feature C: one change");
git("checkout", "-q", "feature-b");
fs.appendFileSync(path.join(repo, "b.txt"), "b2\n"); git("add", "."); git("commit", "-q", "-m", "Feature B: second step");
git("checkout", "-q", "main");
git("merge", "-q", "--no-ff", "-m", "Merge branch 'feature-b'", "feature-b");
git("merge", "-q", "--no-ff", "-m", "Merge branch 'feature-c'", "feature-c");
commit("Release 1.0");

// what git itself says
const log = git("log", "--format=%H %P%x09%s").split("\n").map((l) => { const [ids, subject] = l.split("\t"); const [sha, ...parents] = ids.split(" ").filter(Boolean); return { sha, parents, subject }; });
const firstParent = new Set(git("log", "--first-parent", "--format=%H").split("\n"));
const subjects = log.map((c) => c.subject);

let electronApp;
const end = async (code) => {
  try { await electronApp?.close(); } catch {}
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch {}
  process.exit(code);
};
const fail = async (message) => { console.error("FAIL: " + message); await end(1); };

try {
  const launchArgs = ["--no-sandbox", ...(packaged ? [] : [main]), `--user-data-dir=${path.join(dir, "profile")}`, `--cli-open=${repo}`];
  electronApp = await _electron.launch({
    executablePath: electronPath,
    // --no-sandbox: Chromium cannot start its own sandbox inside the operating-system sandbox the check runs in
    args: launchArgs,
    env, timeout: 60000,
  }).catch((e) => {
    // say why: start the app once more on its own and show what it printed
    const { spawnSync } = require("node:child_process");
    const r = spawnSync(electronPath, launchArgs, { env, encoding: "utf8", timeout: 8000 });
    throw new Error(`the app did not start (${e.message})\n${String(r.stderr || "").slice(-1500)}${String(r.stdout || "").slice(-500)}`);
  });
  const page = await electronApp.firstWindow();
  // keep the test window out of the way of whoever is at the computer: invisible, click-through,
  // not focused. The page still renders, and Playwright drives it without the mouse.
  const hide = () => electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().forEach((w) => { w.setOpacity(0); w.setIgnoreMouseEvents(true); w.setSize(1280, 900); w.blur(); })).catch(() => {});
  await hide();
  const notNow = async () => {
    const b = page.locator('button:has-text("Not Now"), button:has-text("Not now")');
    if (await b.isVisible({ timeout: 2000 }).catch(() => false)) { await b.click(); await b.waitFor({ state: "hidden", timeout: 10000 }).catch(() => {}); }
  };
  await page.waitForFunction(() => (document.getElementById("desktop-app-container")?.innerHTML.length ?? 0) > 100, null, { timeout: 60000 });
  await page.setViewportSize?.({ width: 1280, height: 900 }).catch(() => {});

  // first start: skip sign-in, keep the git identity
  const skip = page.locator("a.skip-button");
  if (await skip.waitFor({ timeout: 20000 }).then(() => true, () => false)) {
    await skip.click();
    const name = page.locator('input[placeholder="Your Name"]');
    await name.waitFor({ timeout: 15000 });
    if ((await name.inputValue()) === "") await name.fill("Graph Check");
    const email = page.locator('input[placeholder="your-email@example.com"]');
    if ((await email.inputValue()) === "") await email.fill("graph-check@example.com");
    await page.locator('button:has-text("Finish")').click();
    await page.waitForSelector("#welcome", { state: "hidden", timeout: 15000 });
  }
  await notNow();
  // the repository from --cli-open, or the Add dialog it opens
  const addDialog = page.locator("dialog#add-existing-repository");
  const historyTab = page.locator('.tab-bar-item:has-text("History")');
  await Promise.race([addDialog.waitFor({ timeout: 30000 }).catch(() => {}), historyTab.waitFor({ timeout: 30000 }).catch(() => {})]);
  if (await addDialog.isVisible().catch(() => false)) {
    const input = addDialog.locator('input[placeholder="repository path"]');
    if ((await input.inputValue()) !== repo) await input.fill(repo);
    await addDialog.locator('button:has-text("Add repository"), button:has-text("Add Repository")').click();
  }
  await historyTab.waitFor({ timeout: 30000 });
  await notNow();
  await hide();
  await historyTab.click();
  await page.locator("#commit-list .commit").first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);

  // every row on screen: its summary, and the graph drawn in it (dots and the ends of each line, relative to the row)
  const rows = () => page.evaluate(() => [...document.querySelectorAll("#commit-list .list-item")].map((item) => {
    const row = item.querySelector(".commit"); if (!row) return null;
    const r = row.getBoundingClientRect();
    const svg = row.querySelector("svg");
    const info = row.querySelector(".info").getBoundingClientRect();
    const out = { top: r.top, summary: row.querySelector(".summary")?.textContent?.trim(), infoLeft: Math.round(info.left - r.left), height: r.height, svg: null };
    if (svg) {
      const s = svg.getBoundingClientRect();
      const pt = (el, at) => { const p = el.getPointAtLength(at).matrixTransform(el.getScreenCTM()); return { x: Math.round(p.x - r.left), y: Math.round(p.y - r.top) }; };
      out.svg = {
        right: Math.round(s.right - r.left), visible: s.width > 4 && s.height > 20,
        dots: [...svg.querySelectorAll("circle")].map((c) => { const b = c.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2 - r.left), y: Math.round(b.top + b.height / 2 - r.top), color: getComputedStyle(c).fill }; }),
        lines: [...svg.querySelectorAll("path, line")].map((l) => ({ a: pt(l, 0), b: pt(l, l.getTotalLength()), color: getComputedStyle(l).stroke, width: parseFloat(getComputedStyle(l).strokeWidth) })),
      };
    }
    return out;
  }).filter(Boolean).sort((a, b) => a.top - b.top));

  const list = await rows();
  const shown = list.map((r) => r.summary);
  if (list.length < 8) await fail("History shows only " + list.length + " commits: " + JSON.stringify(shown));
  const want = subjects.slice(0, list.length);
  if (JSON.stringify(shown) !== JSON.stringify(want)) await fail("History lists other commits than git log, or in another order:\n  shown " + JSON.stringify(shown) + "\n  git   " + JSON.stringify(want));

  if (mode === "stock") {
    const pick = page.locator('#commit-list .commit:has-text("Feature A: first step")');
    await pick.click();
    await page.locator('#expandable-commit-summary').filter({ hasText: "Feature A: first step" }).first().waitFor({ timeout: 15000 }).catch(async () => fail("clicking a commit did not show it"));
    console.log(`OK: History lists the same ${list.length} commits as git log, in the same order, and clicking one shows it`);
    await end(0);
  }

  const graphOf = (r) => r.svg;
  const checkGraph = async (rs, label) => {
    const byRow = rs.map((r, i) => ({ ...r, c: log[i] }));
    for (const r of byRow) {
      const g = graphOf(r);
      if (!g || !g.visible) await fail(`${label}: no commit graph in the row "${r.summary}"`);
      if (g.dots.length !== 1) await fail(`${label}: the row "${r.summary}" should have one dot, it has ${g.dots.length}`);
      if (r.infoLeft < g.right - 1) await fail(`${label}: the graph covers the text of "${r.summary}" (graph ends at ${g.right}px, text starts at ${r.infoLeft}px)`);
    }
    // the main line (first parents of HEAD) is one straight lane, at the left; branch commits are to its right
    const mainX = byRow.filter((r) => firstParent.has(r.c.sha)).map((r) => r.svg.dots[0].x);
    if (new Set(mainX).size !== 1) await fail(`${label}: the main line is not one lane: ${JSON.stringify(mainX)}`);
    for (const r of byRow.filter((r) => !firstParent.has(r.c.sha))) {
      if (r.svg.dots[0].x <= mainX[0] + 4) await fail(`${label}: the branch commit "${r.summary}" is drawn on the main line`);
    }
    // two commits of one branch share a lane; merged branches that run at the same time get different lanes
    const xOf = (s) => byRow.find((r) => r.summary === s)?.svg.dots[0].x;
    if (xOf("Feature B: second step") !== xOf("Feature B: first step")) await fail(`${label}: Feature B's two commits are in different lanes`);
    if (xOf("Feature C: one change") === xOf("Feature B: second step")) await fail(`${label}: Feature B and Feature C, open at the same time, share a lane`);
    // a branch lane has its own colour
    const mainColor = byRow.find((r) => firstParent.has(r.c.sha)).svg.dots[0].color;
    if (xOf("Feature B: first step") && byRow.find((r) => r.summary === "Feature B: first step").svg.dots[0].color === mainColor) await fail(`${label}: the branch has the main line's colour`);
    // lines join up: wherever a line leaves the bottom of a row, one enters the top of the next row at the same place
    const at = (g, y, h) => [...new Set(g.lines.flatMap((l) => [l.a, l.b]).filter((p) => (y === 0 ? p.y <= 1 : p.y >= h - 2)).map((p) => p.x))].sort((a, b) => a - b);
    for (let i = 0; i + 1 < byRow.length; i++) {
      const bottom = at(byRow[i].svg, 1, byRow[i].height), top = at(byRow[i + 1].svg, 0);
      const near = (xs, ys) => xs.every((x) => ys.some((y) => Math.abs(x - y) <= 1));
      if (!near(bottom, top) || !near(top, bottom)) await fail(`${label}: lines do not join between "${byRow[i].summary}" (${bottom}) and "${byRow[i + 1].summary}" (${top})`);
    }
    // each commit is joined to each of its parents: a merge has a line down for every parent
    for (const r of byRow) {
      const g = r.svg, d = g.dots[0];
      const down = g.lines.filter((l) => [l.a, l.b].some((p) => Math.abs(p.x - d.x) <= 1 && Math.abs(p.y - d.y) <= 1) && [l.a, l.b].some((p) => p.y >= r.height - 2));
      const parentsShown = r.c.parents.filter((p) => log.slice(0, byRow.length).some((c) => c.sha === p)).length;
      const xs = new Set(down.map((l) => (l.a.y > l.b.y ? l.a.x : l.b.x)));
      if (xs.size < Math.min(parentsShown, r.c.parents.length)) await fail(`${label}: "${r.summary}" has ${r.c.parents.length} parent(s) but ${xs.size} line(s) go down from it`);
    }
    return mainX[0];
  };

  if (mode === "graph") {
    await checkGraph(list, "graph");
    const lanes = new Set(list.map((r) => r.svg.dots[0].x)).size;
    // a click still selects a commit and shows it
    await page.locator('#commit-list .commit:has-text("Feature C: one change")').click();
    await page.locator('#expandable-commit-summary').filter({ hasText: "Feature C: one change" }).first().waitFor({ timeout: 15000 }).catch(async () => fail("clicking a commit did not show it"));
    console.log(`OK: History draws a commit graph: the main line in one lane at the left, the merged branches in ${lanes - 1} other lanes with their own colours, a line from every commit to each parent, joined from row to row, beside the text; a click still shows the commit`);
    await end(0);
  }

  // setting: Settings > Appearance, off, then on again
  const openAppearance = async () => {
    await electronApp.evaluate(({ Menu }) => Menu.getApplicationMenu().getMenuItemById("preferences").click());
    const dialog = page.locator("dialog#preferences");
    await dialog.waitFor({ timeout: 15000 });
    await dialog.locator('.tab-bar-item:has-text("Appearance"), [role="tab"]:has-text("Appearance")').first().click();
    return dialog;
  };
  const toggle = async (on) => {
    const dialog = await openAppearance();
    const named = dialog.getByLabel(/commit graph/i);
    if (!(await named.count())) await fail("Settings > Appearance has no commit graph option");
    if (on) await named.check(); else await named.uncheck();
    await dialog.locator('button[type="submit"]:has-text("Save"), button:has-text("Save")').first().click();
    await dialog.waitFor({ state: "hidden", timeout: 15000 });
    await page.waitForTimeout(800);
  };
  await checkGraph(list, "with the default");
  await toggle(false);
  const off = await rows();
  if (off.some((r) => r.svg)) await fail("with the option off, rows still draw a graph");
  if (JSON.stringify(off.map((r) => r.summary)) !== JSON.stringify(shown)) await fail("with the option off, History lists other commits");
  await toggle(true);
  const on = await rows();
  await checkGraph(on, "on again");
  console.log("OK: Settings > Appearance turns the commit graph off (plain rows) and on again, at once, without a restart");
  await end(0);
} catch (e) {
  await fail(e.stack || String(e));
}
