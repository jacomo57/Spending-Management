// Smoke tests for Spend, sorted. Run with: npm test
// Starts its own static server (PORT, default 8770) and, if they are not already running, the Firebase emulators.
// Uses the Edge or Chrome already installed on the PC (no browser download). All accounts are throwaway emulator accounts.
// ONLY=smoke, ONLY=local or ONLY=pwa runs one group. HEADED=1 shows the browser.
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = +process.env.PORT || 8770;
const URL = `http://localhost:${PORT}/`;
const ONLY = process.env.ONLY || "";
const XLSX = createRequire(import.meta.url)("xlsx");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "spend-test-"));
// The import card is a list of cards with "New card…", which shows the name box.
const pickCard = async (p, v) => { await p.selectOption("#cardpick", "__new"); await p.fill("#card", v) };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };

// site.down: the server drops every connection (the site is unreachable). site.over: files served with other content (a "deploy").
const site = { down: false, over: {} };
const server = http.createServer((q, r) => {
  if (site.down) return q.socket.destroy();
  let rel = decodeURIComponent(q.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
  const p = path.resolve(ROOT, rel);
  if (!p.startsWith(ROOT + path.sep) || /(^|[\\/])\./.test(rel) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end() }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-store" });
  if (rel in site.over) return r.end(site.over[rel]);
  fs.createReadStream(p).pipe(r);
});
// Pretend a new version was published: sw.js and index.html carry a new version name, and the page a mark we can read.
function deploy(tag) {
  const f = n => fs.readFileSync(path.join(ROOT, n), "utf8");
  site.over["sw.js"] = f("sw.js").replace(/const VERSION="[^"]*"/, `const VERSION="${tag}"`);
  site.over["index.html"] = f("index.html").replace(/\?v=[\w-]*/g, "?v=" + tag).replace("<title>", `<meta name="deploy" content="${tag}"><title>`);
}
const mark = p => p.evaluate(() => (document.querySelector('meta[name="deploy"]') || {}).content || "");
const controlled = p => p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
const cached = (p, name) => p.evaluate(async n => (await (await caches.open(n)).keys()).map(r => r.url), name);

const up = async u => { try { await fetch(u); return true } catch (e) { return false } };
const emuUp = async () => (await up("http://127.0.0.1:8080/")) && (await up("http://127.0.0.1:9099/"));
let emu = null;
async function startEmu() {
  if (await emuUp()) return;
  console.log("Starting the Firebase emulators…");
  emu = spawn("firebase emulators:start --only auth,firestore --project demo-spend", { cwd: ROOT, shell: true, stdio: "ignore" });
  for (let i = 0; i < 120; i++) { if (await emuUp()) return; await new Promise(r => setTimeout(r, 1000)) }
  throw new Error("The emulators did not start. Try: firebase emulators:start --only auth,firestore --project demo-spend");
}
function stopEmu() {
  if (!emu) return;
  try { if (process.platform == "win32") execSync(`taskkill /pid ${emu.pid} /T /F`, { stdio: "ignore" }); else emu.kill() } catch (e) {}
}

const CODE = "DEMO-INVITE-1", PASS = "test-pass-1";
const run = Date.now().toString(36);
const mail = n => `t${run}${n}@example.invalid`;
let browser, fails = 0, count = 0;
const ctxs = [];
// A script error on the page, or anything the Content Security Policy in index.html blocks, fails the run.
function watch(p) {
  p.on("pageerror", e => { console.log("   page error: " + e.message); fails++ });
  p.on("console", m => { if (/Content Security Policy/.test(m.text())) { console.log("   blocked by the page's policy: " + m.text().slice(0, 300)); fails++ } });
}
// The tool buttons live in the More menu: a click on one of them opens the menu first when it is closed.
const MENU = /data-p|#repb|#wipe|#accbtn|#themeb/;
function menuClicks(p) {
  const click = p.click.bind(p);
  p.click = async (sel, ...a) => { if (typeof sel == "string" && MENU.test(sel) && !(await p.locator("#menu").isVisible())) await click("#more"); return click(sel, ...a) };
}
async function open(q = "") {
  const c = await browser.newContext({ locale: "en-US", acceptDownloads: true });
  ctxs.push(c);
  const p = await c.newPage();
  watch(p); menuClicks(p);
  await p.route("https://www.wikidata.org/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ search: [] }) }));
  await p.goto(URL + q);
  return p;
}
async function test(name, fn) {
  if (process.env.TEST && !name.includes(process.env.TEST)) return; // TEST=part of a name runs only the matching tests
  count++;
  try { await fn(); console.log("ok   " + name) }
  catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e.message || e).split("\n").slice(0, process.env.FULL ? 30 : 1).join("\n     ")) }
}
const eq = (a, b, what) => { if (a !== b) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`) };
async function total(p, want) {
  try { await p.waitForFunction(w => { const e = document.querySelector("#big .n"); return e && e.textContent == w }, want, { timeout: 15000 }) }
  catch (e) { throw new Error(`total: expected ${want}, got ${await p.locator("#big .n").first().textContent().catch(() => "nothing")}`) }
}
const saved = p => p.waitForFunction(() => document.getElementById("sync").textContent == "Saved", null, { timeout: 15000 });
// The list shows the latest 5 until Show all is pressed; this counts every row.
// The Recurring form is hidden until + Add recurring is pressed.
const recOpen = async p => { if (!(await p.locator("#rdesc").isVisible())) await p.click("#recnew") };
const rows = async p => { const b = p.locator("#showall"); if (await b.isVisible() && /Show all/.test(await b.textContent())) await b.click(); return p.locator("#rows tr:has([data-del])").count() };
// Income and left over are not on the main screen any more: they are the 2nd and 3rd big numbers of the report.
const repIn = async (p, inc, left) => { await p.click("#repb"); await text(p, "#report .rbig div:nth-child(2) b", inc); if (left != null) await text(p, "#report .rbig div:nth-child(3) b", left); await p.click("#pgback") };
const repBigCount = async p => { await p.click("#repb"); await text(p, "#report .rbig b", "₪"); const n = await p.locator("#report .rbig div").count(); await p.click("#pgback"); return n };
// Tests that add a purchase (dated today) next to other rows date those rows in this month, so the list shows both.
const today = (d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"))(new Date());
const text = async (p, sel, want) => {
  try { await p.waitForFunction(([s, w]) => { const e = document.querySelector(s); return e && e.textContent.includes(w) }, [sel, want], { timeout: 15000 }) }
  catch (e) { throw new Error(`${sel}: expected to contain ${want}, got ${await p.locator(sel).first().textContent({ timeout: 1000 }).catch(() => "nothing")}`) }
};
// A purchase's date and time fields are hidden behind one button, so those are set directly (as the picker does).
async function setField(loc, val) {
  if (await loc.evaluate(e => e.classList.contains("vh"))) return loc.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })) }, val);
  await loc.fill(val); await loc.press("Tab") }
async function signUp(p, email) {
  await p.locator("#auth").waitFor();
  await p.click("#aswap");
  await p.fill("#aemail", email); await p.fill("#apass", PASS); await p.fill("#acode", CODE);
  await p.click("#ago");
  await p.locator("#app").waitFor();
}
async function signIn(p, email) {
  await p.locator("#auth").waitFor();
  await p.fill("#aemail", email); await p.fill("#apass", PASS);
  await p.click("#ago");
}
async function delAccount(p) {
  if (!(await p.locator("#p-acc").isVisible())) await p.click("#accbtn");
  await p.fill("#delpass", PASS);
  await p.click("#delacc"); await p.click("#delacc");
  await p.locator("#auth").waitFor({ timeout: 20000 });
}
async function paste(p, card, text) {
  if (!(await p.locator("#p-imp").isVisible())) await p.click('[data-p="imp"]');
  if (card != null) await pickCard(p, card);
  await p.fill("#paste", text);
  await p.click("#go");
  return p.locator("#msg").textContent();
}
async function upload(p, file) {
  if (!(await p.locator("#p-imp").isVisible())) await p.click('[data-p="imp"]');
  await p.setInputFiles("#file", file);
  try { await p.waitForFunction(() => /File read/.test(document.getElementById("msg").textContent), null, { timeout: 15000 }) }
  catch (e) { throw new Error("file not read, message: " + await p.locator("#msg").textContent()) }
}
function xlsx(name, sheets) {
  const wb = XLSX.utils.book_new();
  for (const [n, aoa] of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), n);
  const f = path.join(TMP, name);
  XLSX.writeFile(wb, f);
  return f;
}

async function smoke() {
  const A = mail("a"), B = mail("b");
  let d1, d2, d3;
  await test("sign up with invite, load sample, totals match", async () => {
    d1 = await open(); await signUp(d1, A);
    await d1.click("#sample"); await d1.selectOption("#month", "all");
    await total(d1, "₪ 3,325"); eq(await rows(d1), 17, "purchases"); await saved(d1);
  });
  await test("Show button reveals and hides the password", async () => {
    const p = await open(); await p.locator("#auth").waitFor();
    await p.fill("#apass", "abc123");
    await p.click("#ashow"); eq(await p.getAttribute("#apass", "type"), "text", "after Show"); eq(await p.textContent("#ashow"), "Hide", "button");
    eq(await p.inputValue("#apass"), "abc123", "typed text kept");
    await p.click("#ashow"); eq(await p.getAttribute("#apass", "type"), "password", "after Hide");
  });
  await test("wrong invite code is refused", async () => {
    const p = await open();
    await p.locator("#auth").waitFor(); await p.click("#aswap");
    await p.fill("#aemail", mail("x")); await p.fill("#apass", PASS); await p.fill("#acode", "NOT-A-CODE");
    await p.click("#ago");
    await p.waitForFunction(() => /invite code/.test(document.getElementById("amsg").textContent), null, { timeout: 15000 });
  });
  await test("second device sees the same data and live changes", async () => {
    d2 = await open(); await signIn(d2, A); await d2.selectOption("#month", "all");
    await total(d2, "₪ 3,325");
    await d1.click('tr:has(input[value="Booking.com Hotel"]) [data-del]');
    await total(d1, "₪ 2,635"); await total(d2, "₪ 2,635");
  });
  await test("month start day and sort order reach the second device", async () => {
    const set = (p, sel, val) => p.evaluate(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event("change", { bubbles: true })) }, [sel, val]);
    await set(d1, "#mstart", "10"); await set(d1, "#sortf", "amt");
    await d2.waitForFunction(() => S.mstart == 10 && S.sk == "amt", null, { timeout: 15000 });
    const st = p => p.evaluate(() => JSON.stringify(Object.assign({}, S, { tx: 0 }), Object.keys(S).sort()));
    eq(await st(d2), await st(d1), "settings on both devices");
    eq(await d2.inputValue("#mstart"), "10", "field on the second device");
    await set(d1, "#mstart", "1"); await set(d1, "#sortf", "date");
    await d2.waitForFunction(() => S.mstart == null && S.sk == "date", null, { timeout: 15000 });
  });
  await test("a trip made on one device and a tag hidden on the other reach both", async () => {
    await d1.click('#menu [data-p="trp"]'); await d1.click("#tnew"); await d1.fill("#tname", "Sync Trip"); await d1.click("#trpform button.pri");
    await d2.waitForFunction(() => S.trip == "sync-trip" && S.trips.some(x => x.name == "Sync Trip"), null, { timeout: 15000 });
    await d2.evaluate(() => { S.hide = bare({ "sync-trip": 1 }); save() });
    await d1.waitForFunction(() => S.hide && S.hide["sync-trip"] === 1 && S.trip == "sync-trip", null, { timeout: 15000 });
    await d1.evaluate(() => { delete S.trip; S.trips = []; delete S.hide; save(); panel = null; render() });
    await d2.waitForFunction(() => !S.trip && !S.trips.length && !S.hide, null, { timeout: 15000 });
  });
  await test("a device that was offline does not undo another device's setting", async () => {
    const set = (p, sel, val) => p.evaluate(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event("change", { bubbles: true })) }, [sel, val]);
    await d2.context().setOffline(true);
    await set(d1, "#mstart", "12"); await saved(d1);
    await set(d2, "#sortf", "amt");
    await d2.context().setOffline(false);
    await d2.waitForFunction(() => S.mstart == 12 && S.sk == "amt", null, { timeout: 15000 }).catch(() => {});
    await d1.waitForFunction(() => S.mstart == 12 && S.sk == "amt", null, { timeout: 15000 }).catch(() => {});
    eq(await d1.evaluate(() => [S.mstart, S.sk].join()), "12,amt", "first device");
    eq(await d2.evaluate(() => [S.mstart, S.sk].join()), "12,amt", "second device");
  });
  await test("a statement file is saved in the account with its import, opens on the other device, and goes with Undo import", async () => {
    const f = path.join(TMP, "cloudstmt.pdf"), g = await browser.newPage();
    await g.setContent(`<html><body style="font:10px Arial"><table cellpadding="6"><tr><th>Date</th><th>Description</th><th>Amount</th></tr><tr><td>02/11/2026</td><td>Cloud Test Shop</td><td>12.30</td></tr></table></body></html>`);
    await g.pdf({ path: f, format: "A4" }); await g.close();
    if (!(await d1.locator("#p-imp").isVisible())) await d1.click('[data-p="imp"]');
    await d1.setInputFiles("#file", f); await d1.waitForFunction(() => /^Read 1 purchase/.test(document.getElementById("msg").textContent), null, { timeout: 15000 });
    await d1.click("#go"); await saved(d1);
    const ib = await d1.evaluate(() => S.imps[S.imps.length - 1].id);
    eq(await d1.evaluate(async ib => (await C.F.getDocsFromServer(C.F.collection(C.db, "users", C.user.uid, "files"))).docs.filter(d => d.data().ib == ib).length, ib), 1, "one piece saved on the server");
    await d2.waitForFunction(ib => (S.imps || []).some(x => x.id == ib && x.files == 1), ib, { timeout: 15000 });
    await d2.evaluate(() => { panel = "rcn"; render() }); await d2.click(`[data-rfile="${ib}"]`);
    await d2.waitForFunction(() => { const c = document.querySelector("#fvpages canvas"); return c && c.width > 300 }, null, { timeout: 15000 });
    eq(await d2.textContent("#fvname"), "cloudstmt.pdf", "opened on the other device"); await d2.click("#fvclose");
    await d1.evaluate(() => { panel = "rcn"; render() }); await d1.click(`[data-rundo="${ib}"]`); await saved(d1);
    await d1.waitForFunction(async ib => (await C.F.getDocsFromServer(C.F.collection(C.db, "users", C.user.uid, "files"))).docs.every(d => d.data().ib != ib), ib, { timeout: 15000 });
    eq(await d1.evaluate(ib => S.imps.some(x => x.id == ib), ib), false, "import undone");
  });
  await test("an account saved in the old single settings document is moved to prefs", async () => {
    await d1.evaluate(async () => {
      const F = C.F, at = n => F.doc(C.db, "users", C.user.uid, "data", n), o = Object.assign({}, S, { mstart: 7, sk: "desc" }); delete o.tx;
      await F.deleteDoc(at("prefs")); await F.setDoc(at("settings"), { v: 1, json: JSON.stringify(o) });
    });
    await d1.reload(); await d1.locator("#app").waitFor();
    await d1.waitForFunction(() => S.mstart == 7 && S.sk == "desc", null, { timeout: 15000 }); await saved(d1);
    eq(await d1.evaluate(async () => { const d = await C.F.getDocFromServer(C.F.doc(C.db, "users", C.user.uid, "data", "prefs")); return d.data().s.mstart + d.data().s.sk }), '7"desc"', "prefs on the server");
    await d2.waitForFunction(() => S.mstart == 7 && S.sk == "desc", null, { timeout: 15000 });
    const set = (p, sel, val) => p.evaluate(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event("change", { bubbles: true })) }, [sel, val]);
    await set(d1, "#mstart", "1"); await set(d1, "#sortf", "date"); await saved(d1);
    await d2.waitForFunction(() => S.mstart == null && S.sk == "date", null, { timeout: 15000 });
  });
  await test("second account sees none of it", async () => {
    d3 = await open(); await signUp(d3, B);
    await total(d3, "₪ 0"); eq(await rows(d3), 0, "purchases");
  });
  await test("income and budgets reach the second device and survive signing out", async () => {
    await d1.click('[data-p="bud"]');
    await setField(d1.locator("#btotal"), "5000");
    await addInc(d1);
    await setField(d1.locator('tr.inc [data-f="desc"]'), "Salary");
    await setField(d1.locator('tr.inc [data-f="amt"]'), "9000");
    await saved(d1);
    await repIn(d2, "₪ 9,000"); await total(d2, "₪ 2,635");
    await d2.selectOption("#month", "2026-11"); await text(d2, "#budline", "₪ 5,000");
    await d2.click("#accbtn"); await d2.click("#signout");
    await signIn(d2, A); await d2.locator("#app").waitFor();
    await repIn(d2, "₪ 9,000");
    await d2.selectOption("#month", "2026-11"); await text(d2, "#budline", "₪ 5,000");
    await d2.selectOption("#month", "all");
  });
  await test("a split reaches the second device; removing a part and Undo reach it too", async () => {
    await d1.selectOption("#month", "all"); await d2.selectOption("#month", "all");
    const desc = await d1.locator('#rows tr:not(.inc):has([data-del]) [data-f="desc"]').first().inputValue();
    const row = p => p.locator(`#rows tr:has([data-f="desc"][value="${desc}"])`).first();
    await row(d1).locator("select[data-id]").selectOption({ label: "Split…" });
    await row(d1).locator('[data-sp][data-f="cat"]').selectOption("Health");
    await setField(row(d1).locator('[data-sp][data-f="amt"]'), "1");
    await saved(d1);
    await d2.waitForFunction(d => [...document.querySelectorAll("#rows tr")].some(r => r.querySelector(`[data-f="desc"][value="${d}"]`) && r.querySelector(".sp")), desc, { timeout: 15000 });
    await row(d1).locator("[data-spdel]").click(); await saved(d1);
    await d2.waitForFunction(d => [...document.querySelectorAll("#rows tr")].some(r => r.querySelector(`[data-f="desc"][value="${d}"]`) && !r.querySelector(".sp")), desc, { timeout: 15000 });
    await d1.click("#undo"); await saved(d1);
    await d2.waitForFunction(d => [...document.querySelectorAll("#rows tr")].some(r => r.querySelector(`[data-f="desc"][value="${d}"]`) && r.querySelector(".sp")), desc, { timeout: 15000 });
    await row(d1).locator("[data-spdel]").click(); await saved(d1);
    await d2.waitForFunction(d => [...document.querySelectorAll("#rows tr")].some(r => r.querySelector(`[data-f="desc"][value="${d}"]`) && !r.querySelector(".sp")), desc, { timeout: 15000 });
  });
  await test("delete all data survives a reload and reaches the other device", async () => {
    await d1.click("#wipe"); await d1.click("#wipe");
    await total(d1, "₪ 0"); await saved(d1);
    await d1.reload(); await d1.locator("#app").waitFor();
    await total(d1, "₪ 0"); eq(await rows(d1), 0, "purchases");
    await total(d2, "₪ 0");
  });
  await test("download my data, then restore it from the file", async () => {
    await d3.click("#sample"); await d3.selectOption("#month", "all"); await total(d3, "₪ 3,325"); await saved(d3);
    await d3.click("#accbtn");
    const [dl] = await Promise.all([d3.waitForEvent("download"), d3.click("#dl")]);
    const f = path.join(TMP, "spend-backup-test.json"); await dl.saveAs(f);
    const o = JSON.parse(fs.readFileSync(f, "utf8")); eq(o.data.tx.length, 17, "purchases in the file");
    await d3.click("#wipe"); await d3.click("#wipe"); await total(d3, "₪ 0");
    await d3.setInputFiles("#rsfile", f);
    await d3.waitForFunction(() => /17 purchases/.test(document.getElementById("rsbtn").textContent));
    await d3.click("#rsbtn"); await d3.selectOption("#month", "all");
    await total(d3, "₪ 3,325"); await saved(d3);
    await d3.reload(); await d3.locator("#app").waitFor(); await d3.selectOption("#month", "all"); await total(d3, "₪ 3,325"); eq(await rows(d3), 17, "purchases");
  });
  await test("a month too big for the server shows Couldn't save, after a normal save worked", async () => {
    const p = await open(); await signUp(p, mail("r"));
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300"); await total(p, "₪ 300"); await saved(p);
    // A row whose date is not a proper one (a 3-digit year from a badly typed statement) is saved in the "none" document.
    await p.evaluate(() => { S.tx.push({ id: "odd", date: "202-02-01", desc: "Odd", amt: 5, card: "Visa", cat: "Other" }); save() });
    await p.waitForFunction(() => !C.pend, null, { timeout: 15000 }); eq(await p.textContent("#sync"), "Saved", "odd date saved");
    eq(await p.evaluate(() => Object.keys(C.syn.months).sort().join()), "2026-11,none", "month documents");
    await p.evaluate(() => { S.tx.push({ id: "big", date: "2026-10-01", desc: "x".repeat(900001), amt: 1, card: "Visa", cat: "Other" }); save() });
    await text(p, "#sync", "Couldn’t save");
    await p.evaluate(() => { S.tx = S.tx.filter(t => t.id != "big") });
    await delAccount(p);
  });
  await test("phone inbox: the key lets a signed-out sender add a purchase; a wrong key is refused; a statement row merges with it", async () => {
    const p = await open(); await signUp(p, mail("ph"));
    await paste(p, "Visa 1234", "date,description,amount\n" + today + ",Zara,300"); await total(p, "₪ 300"); await saved(p);
    await p.click("#accbtn"); await p.click("#pon"); await p.locator("#pkeyv").waitFor();
    const url = await p.inputValue("#purl"), key = await p.inputValue("#pkeyv");
    eq(key.length >= 20, true, "key length");
    const send = (k, f) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries({ key: k, ...f }).map(([a, b]) => [a, { stringValue: b }])) }) }).then(r => r.status);
    eq(await send("wrong-key-0123456789-0123456789", { amt: "45", desc: "Kiosk" }), 403, "wrong key");
    eq(await send(key, { amt: "45.50", desc: "Shufersal", date: today }), 200, "typed item");
    await total(p, "₪ 346");
    // A raw payment notification: the amount, merchant and card are read from its words.
    eq(await send(key, { title: "Aroma Cafe", text: "₪18.00 with Visa ••••1234" }), 200, "notification item");
    await total(p, "₪ 364");
    eq(await p.evaluate(() => S.tx.filter(t => t.auto).map(t => [t.desc, t.amt, t.card, t.cat, t.date == ymd()].join("|")).sort().join(" ; ")), "Aroma Cafe|18|Visa 1234|Eating out|true ; Shufersal|45.5|Visa 1234|Groceries|true", "rows from the phone");
    await text(p, 'tr:has([data-f="desc"][value="Shufersal"]) small.amt', "not on a statement yet");
    await saved(p);
    eq(await p.evaluate(async () => (await C.F.getDocsFromServer(C.F.collection(C.db, "users", C.user.uid, "inbox"))).size), 0, "inbox emptied");
    await p.reload(); await p.locator("#app").waitFor(); await total(p, "₪ 364"); eq(await rows(p), 3, "rows after reload");
    // The statement arrives: same amounts, its own wording. The phone rows become the statement rows instead of doubling.
    const msg = await paste(p, "Visa 1234", "date,description,amount\n" + today + ",SHUFERSAL DEAL 42,45.50\n" + today + ",AROMA TLV,18\n" + today + ",Zara,300");
    eq(/matched 2 you had already added/.test(msg) && /Added 0 purchases/.test(msg), true, "import message: " + msg);
    await total(p, "₪ 364"); eq(await rows(p), 3, "rows after the statement");
    eq(await p.evaluate(() => S.tx.filter(t => t.auto).length + "|" + S.tx.map(t => t.desc).sort().join()), "0|AROMA TLV,SHUFERSAL DEAL 42,Zara", "merged rows");
    // Work timer button (MacroDroid, app closed): toggle items carry the press time; first starts, second stops, in order.
    const ymd0 = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const hh = n => { const d = new Date(Date.now() - n * 36e5); return [ymd0(d), String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":00"] };
    const [d1, t1] = hh(3), [d2, t2] = hh(2);
    eq(await send(key, { work: "toggle", date: d1, time: t1 }), 200, "start press");
    await p.waitForFunction(() => wcur(), null, { timeout: 15000 });
    eq(await send(key, { work: "toggle", date: d2, time: t2 }), 200, "stop press");
    await p.waitForFunction(() => wlog().length == 1 && wlog()[0].e, null, { timeout: 15000 });
    eq(await p.evaluate(() => Math.round((wlog()[0].e - wlog()[0].s) / 6e4)), 60, "started 3h ago, stopped 2h ago");
    eq(await p.evaluate(() => S.tx.length), 3, "no purchase row from a timer press");
    eq(await p.evaluate(() => { return workInbox([["dup", { work: "toggle", date: "2026-01-01", time: "01:00" }]]) + workInbox([["dup", { work: "toggle", date: "2026-01-01", time: "01:00" }]]) }), 1, "an item already handled is not applied twice");
    // Both presses made while the app is closed: one start and one stop, with their own times.
    await p.evaluate(() => { wlog().length = 0; S.work.done = []; save() }); await saved(p);
    const appUrl = p.url(); await p.goto("about:blank");
    const [d3, t3] = hh(5), [d4, t4] = hh(4);
    eq(await send(key, { work: "toggle", date: d3, time: t3 }), 200, "closed: start"); eq(await send(key, { work: "toggle", date: d4, time: t4 }), 200, "closed: stop");
    await p.goto(appUrl); await p.locator("#app").waitFor();
    await p.waitForFunction(() => wlog().length >= 1 && wlog()[0].e, null, { timeout: 15000 });
    eq(await p.evaluate(() => wlog().length + "|" + Math.round((wlog()[0].e - wlog()[0].s) / 6e4)), "1|60", "closed presses: one session of an hour");
    // Times without leading zeros, as some phones send them: "9:5:3" is 09:05:03.
    eq(await p.evaluate(() => { const o = []; const a = new Date(); a.setHours(9, 5, 3, 0); const y = ymd(a); S.work.done = []; wlog().length = 0;
      workInbox([["u1", { work: "toggle", date: y, time: "9:5:3" }]]); o.push(wlog()[0].s == a.getTime()); wlog().length = 0;
      workInbox([["u2", { work: "toggle", date: y, time: "9:05 pm" }]]); const b = new Date(a); b.setHours(21, 5, 0, 0); o.push(wlog()[0].s == Math.min(b.getTime(), Date.now())); return o.join() }), "true,true", "unpadded and am/pm times");
    // MacroDroid can wrap each value in braces: "{16}:{17}:{52}" is 16:17:52.
    eq(await p.evaluate(() => { S.work.done = []; wlog().length = 0; const a = new Date(); a.setHours(2, 17, 52, 0); workInbox([["br1", { work: "toggle", date: "{" + ymd(a) + "}", time: "{2}:{17}:{52}" }]]); return wlog()[0].s == a.getTime() }), true, "braces around the time are ignored");
    // An unreadable press time is reported (what was received), and the arrival time is used.
    eq(await p.evaluate(() => { S.work.done = []; wlog().length = 0; workInbox([["bad1", { work: "toggle", date: "{year}-x", time: "{hour}:{minute}" }]]); return wlog().length + "|" + document.querySelector(".toast:not(.top)").textContent.includes("{hour}:{minute}") }), "1|true", "unreadable time is reported");
    // Spoken text from a phone button: an expense (amount + place) or a shift command, without opening the app.
    await p.evaluate(() => { S.work.done = []; wlog().length = 0; S.tx = S.tx.filter(t => !t.auto) });
    const n0 = await p.evaluate(() => S.tx.length);
    eq(await send(key, { say: "I just spent 39 bucks on coffee" }), 200, "spoken expense");
    await p.waitForFunction(n => S.tx.length > n, n0, { timeout: 15000 });
    eq(await p.evaluate(() => { const t = S.tx[S.tx.length - 1]; return t.desc + "|" + t.amt }), "Coffee|39", "amount and place from a sentence");
    eq(await p.evaluate(() => ["coffee 18.50", "spent 1,200 at the electric company", "$39 for coffee", "thirty-nine shekels on lunch", "two hundred and fifty for shoes", "2 coffees 30", "groceries"].map(x => { const r = parseSay(x); return r.desc + "|" + r.amt }).join(";")),
      "Coffee|18.5;Electric company|1200;Coffee|39;Lunch|39;Shoes|250;2 coffees|30;Groceries|0", "other sentences");
    eq(await p.evaluate(() => ["start shift", "Start shift.", "end shift", "End Shift", "ok start shift now", "please end shift at work", "shift 40"].map(x => parseSay(x).k).join()), "start,start,stop,stop,start,stop,exp", "shift commands");
    eq(await p.evaluate(() => { S.cards["Isracard Gold"] = 100; const t = inboxRow("w9", { say: "gas 200 with isracard" }); delete S.cards["Isracard Gold"]; return t.desc + "|" + t.card }), "Gas|Isracard Gold", "a card from the card list with no purchases yet");
    eq(await p.evaluate(() => { const t = inboxRow("w1", { say: "Aroma 25 with Visa", date: "{2026}-{11}-{3}" }); return [t.desc, t.amt, t.card, t.date].join("|") }), "Aroma|25|Visa 1234|2026-11-03", "card named with 'with' and a braced date");
    eq(await p.evaluate(() => ["visa 30 for lunch", "pizza 40 using my visa card"].map(x => { const t = inboxRow("w" + x.length, { say: x }); return t.desc + "|" + t.amt + "|" + t.card }).join(";")), "Lunch|30|Visa 1234;Pizza|40|Visa 1234", "card named anywhere in the sentence");
    eq(await p.evaluate(() => { S.work.done = []; wlog().length = 0; const t = inboxRow("w2", { say: "tea 9", date: "2026-November-3" }).date; workInbox([["mn1", { say: "start shift", date: "2026-November-3", time: "08:15:00" }]]); const s = new Date(wlog()[0].s); wlog().length = 0; return t + "|" + s.getMonth() + "-" + s.getDate() + "-" + s.getHours() }), "2026-11-03|10-3-8", "month names in the date (MacroDroid {month})");
    eq(await send(key, { say: "start shift" }), 200, "spoken start");
    await p.waitForFunction(() => wcur(), null, { timeout: 15000 });
    eq(await p.evaluate(() => workInbox([["s2", { say: "start shift" }]]) + "|" + wlog().length), "1|1", "start while running changes nothing");
    eq(await send(key, { say: "end shift" }), 200, "spoken end");
    await p.waitForFunction(() => wlog().length == 1 && wlog()[0].e, null, { timeout: 15000 });
    eq(await p.evaluate(() => { workInbox([["s3", { say: "end shift" }]]); return wlog().length + "|" + !!wcur() }), "1|false", "end with no shift changes nothing");
    eq(await p.evaluate(() => S.tx.filter(t => /shift/i.test(t.desc)).length), 0, "a shift command is not an expense");
    await p.evaluate(() => { S.tx = S.tx.filter(t => t.desc != "Coffee"); save(); render() }); await saved(p);
    // New key: the old one stops working. Turned off: nothing is accepted.
    await p.click("#accbtn"); await p.click("#pnew"); await p.waitForFunction(k => { const e = document.getElementById("pkeyv"); return e && e.value != k }, key);
    eq(await send(key, { amt: "5" }), 403, "old key after New key");
    const key2 = await p.inputValue("#pkeyv"); eq(await send(key2, { amt: "5", desc: "x" }), 200, "new key works"); await total(p, "₪ 369");
    await p.click("#poff"); await p.locator("#pon").waitFor();
    eq(await send(key2, { amt: "5" }), 403, "after Turn off");
    await delAccount(p);
  });
  await test("delete account removes the login", async () => {
    await delAccount(d1);
    await signIn(d1, A);
    await d1.waitForFunction(() => /Wrong email or password/.test(document.getElementById("amsg").textContent), null, { timeout: 15000 });
    await delAccount(d3);
  });
}

async function addInc(p) { await p.click("#addp"); await p.selectOption('tr:has([data-f="desc"][value=""]) select[data-id]', "__inc"); await p.waitForSelector("tr.inc") }
async function local() {
  await test("identical purchases in one file are kept; re-import skips only saved copies", async () => {
    const p = await open("?local=1"), two = "date,description,amount\n2026-11-03,Aroma Cafe,18\n2026-11-03,Aroma Cafe,18";
    eq(await paste(p, "Visa", two), "Added 2 purchases.", "first import");
    await total(p, "₪ 36");
    eq(await paste(p, "Visa", two + "\n2026-11-03,Aroma Cafe,18"), "Added 1 purchase, skipped 2 already saved.", "second import");
    await total(p, "₪ 54"); eq(await rows(p), 3, "purchases");
  });
  await test("search filters the list by every word and shows a found line", async () => {
    const p = await open("?local=1");
    const m = today.slice(0, 8);
    await paste(p, "Visa", `date,description,amount\n${m}01,Aroma Cafe,18\n${m}01,Aroma Bakery,45\n${m}01,Zara,450.9\n${m}01,קפה גן,20`);
    await total(p, "₪ 534");
    await p.fill("#q", "aroma"); eq(await rows(p), 2, "aroma rows"); await text(p, "#found", "2 found, ₪ 63");
    await p.fill("#q", "aroma 45"); eq(await rows(p), 1, "two words"); await text(p, "#found", "1 found, ₪ 45");
    await p.fill("#q", "450"); eq(await rows(p), 1, "amount"); await total(p, "₪ 534");
    await p.fill("#q", "קפה"); eq(await rows(p), 1, "hebrew");
    await p.fill("#q", ""); eq(await rows(p), 4, "cleared"); eq(await p.locator("#found").isHidden(), true, "found hidden");
    await p.fill("#q", "zara"); await p.click("#addp"); eq(await p.inputValue("#q"), "", "search cleared by add"); eq(await rows(p), 5, "new row visible");
  });
  await test("More menu holds the tools; theme switch Auto/Light/Dark is kept; the list shows the latest 5 until Show all", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-01,A one,1\n2026-11-02,B two,2\n2026-11-03,C three,3\n2026-11-04,D four,4\n2026-11-05,E five,5\n2026-11-06,F six,6\n2026-11-07,G seven,7");
    await total(p, "₪ 28");
    eq(await p.locator("#menu").isHidden(), true, "menu closed");
    await p.locator("#more").click(); eq(await p.locator("#menu").isVisible(), true, "menu open");
    eq((await p.locator("#menu button").allTextContents()).slice(0, 9).join("|"), "Import|Recent|Cards|Recurring|Budget|Trips|Report|Merchants|Backup", "menu order (Account is called Backup in local mode)");
    await p.keyboard.press("Escape"); eq(await p.locator("#menu").isHidden(), true, "Escape closes");
    await p.locator("#more").click(); await p.locator("#more").click(); eq(await p.locator("#menu").isHidden(), true, "button closes");
    await p.locator("#more").click(); await p.locator("main h1").click(); eq(await p.locator("#menu").isHidden(), true, "outside click closes");
    await p.locator("#more").click(); await p.locator("#menu [data-p=bud]").click(); eq(await p.locator("#p-bud").isVisible(), true, "panel opens"); eq(await p.locator("#menu").isHidden(), true, "menu closes after a choice");
    await p.locator("#more").click(); await p.locator("#themeb").click(); eq(await p.locator("#themeb").textContent(), "Theme: Light", "light"); eq(await p.evaluate(() => document.documentElement.dataset.theme), "light", "light set");
    await p.locator("#themeb").click(); eq(await p.evaluate(() => document.documentElement.dataset.theme), "dark", "dark set");
    eq(await p.evaluate(() => [...document.querySelectorAll("meta[name=theme-color]")].map(m => m.content).join()), "#0E1626,#0E1626", "browser bar follows");
    await p.reload(); eq(await p.evaluate(() => document.documentElement.dataset.theme), "dark", "kept after reload");
    await p.locator("#more").click(); await p.locator("#themeb").click(); eq(await p.evaluate(() => document.documentElement.dataset.theme || "none"), "none", "auto follows the device");
    eq(await p.locator("#rows tr:has([data-del])").count(), 5, "latest 5"); await text(p, "#showall", "latest 5 of 7");
    eq(await p.locator("#rows tr:has([data-del]) [data-f=desc]").first().inputValue(), "G seven", "newest first");
    await p.click("#showall"); eq(await p.locator("#rows tr:has([data-del])").count(), 7, "all 7");
    await p.click("#showall"); eq(await p.locator("#rows tr:has([data-del])").count(), 5, "back to 5");
    await p.fill("#q", "a"); await total(p, "₪ 28"); eq(await p.locator("#allrow").isHidden(), true, "no limit while searching");
  });
  await test("main screen shows the 4 biggest categories; ☆ picks which show (saved, Undo); order follows My order", async () => {
    const p = await open("?local=1"), names = () => p.locator("#cats .cat.short .cn").allTextContents().then(a => a.join("|"));
    await paste(p, "Visa", `date,description,amount\n${today},Rent payment,4000\n${today},Shufersal,500\n${today},Zara,300\n${today},Wolt,200\n${today},Gett,100\n${today},Netflix,50`);
    eq(await names(), "Rent & payments|Groceries|Shopping|Eating out", "top 4 by size");
    eq(await p.locator("#cats [data-ren]").count(), 0, "no editing controls on the short list");
    await p.click("#catall"); eq(await p.locator("#cats [data-ren]").count(), 9, "all categories with editing"); eq(await p.locator("#addcat").isVisible(), true, "add category shown");
    await p.locator('#cats .cat:has([value="Rent & payments"]) .pin').click();
    await p.locator('#cats .cat:has([value="Transport"]) .pin').click();
    await p.click("#catall"); eq(await names(), "Groceries|Shopping|Eating out|Transport", "rent hidden, transport added");
    await p.reload(); eq(await names(), "Groceries|Shopping|Eating out|Transport", "kept after reload");
    await p.click("#catall"); await p.locator('#cats .cat:has([value="Shopping"]) .pin').click();
    await p.click("#undo"); await p.click("#catall"); eq(await names(), "Groceries|Shopping|Eating out|Transport", "undo");
    await p.click('[data-cs="manual"]'); eq(await names(), "Groceries|Eating out|Transport|Shopping", "My order");
    await p.locator('#cats .cat.short[data-c="Transport"]').click(); await text(p, "#chip", "Transport");
    await p.click("#catall"); await setField(p.locator('#cats [value="Transport"]'), "Travel"); await p.click("#catall");
    eq(await names(), "Groceries|Eating out|Travel|Shopping", "rename keeps the pick");
    await p.click("#catall"); await p.click("#catreset"); await p.click("#catall"); eq(await names(), "Groceries|Eating out|Rent & payments|Shopping", "back to the 4 biggest (My order)");
  });
  await test("Recurring: the add form opens from a button; an app left open adds the new month's bill when it returns to the front", async () => {
    const c = await browser.newContext({ locale: "en-US", timezoneId: "Asia/Jerusalem" }); ctxs.push(c);
    const p = await c.newPage(); watch(p); menuClicks(p);
    await p.clock.install({ time: new Date("2026-10-31T10:00:00Z") });
    await p.goto(URL + "?local=1");
    await p.click('[data-p="rec"]');
    eq(await p.locator("#rdesc").isHidden(), true, "form hidden"); eq(await p.locator("#recnew").isVisible(), true, "button shown");
    await p.click("#recnew"); eq(await p.locator("#rdesc").isVisible(), true, "form open"); eq(await p.locator("#recnew").isHidden(), true, "button hidden while open");
    await p.click("#rcancel"); eq(await p.locator("#rdesc").isHidden(), true, "cancel closes");
    await p.click("#recnew"); await p.fill("#rdesc", "Rent"); await p.fill("#ramt", "3000"); await p.fill("#rday", "1"); await p.click("#radd");
    eq(await p.locator("#rdesc").isHidden(), true, "closed after add"); eq(await p.locator("#recnew").isVisible(), true, "button back");
    eq(await p.evaluate(() => S.tx.filter(t => String(t.id).startsWith("rec-")).map(t => t.date).join()), "2026-10-01", "October bill");
    await p.clock.setSystemTime(new Date("2026-11-01T10:00:00Z"));
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    eq(await p.evaluate(() => S.tx.filter(t => String(t.id).startsWith("rec-")).map(t => t.date).join()), "2026-10-01,2026-11-01", "November bill added without reload");
  });
  await test("compare shows two months per category with the change, and the trend strip picks a month", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-10-04,Zara,100\n2026-10-05,Wolt,50");
    eq(await p.locator("#cmp").isHidden(), true, "hidden at first");
    eq(await p.locator("#bmb").isHidden(), true, "no Bars button without a category budget");
    await p.locator(".cat.short").first().click(); eq(await p.locator("#clearcat").count(), 1, "category filter on");
    await p.click("#cmpb");
    eq(await p.locator("#cats").isHidden(), true, "compare replaces the category list"); eq(await p.locator("#catall").isHidden(), true, "no Edit while comparing");
    eq(await p.locator('[data-cs="size"]').isHidden(), true, "no sort buttons while comparing"); eq(await p.textContent("#cmpb"), "Done", "Compare becomes Done");
    eq(await p.locator("#clearcat").count(), 0, "opening compare clears the category filter");
    const first = await p.locator(".cmpt .cr").nth(1).innerText();
    eq(/₪ 300/.test(first) && /₪ 100/.test(first) && /↑ ₪ 200 \(200%\)/.test(first), true, "first row: " + first);
    const tot = await p.locator(".cmpt .cr.tot").innerText();
    eq(/Total spent/.test(tot) && /₪ 300/.test(tot) && /₪ 150/.test(tot) && /↑ ₪ 150 \(100%\)/.test(tot), true, "total row: " + tot);
    eq(await p.locator(".trend button").count(), 2, "trend months");
    await p.locator('.trend button[data-tm="2026-10"]').click();
    eq(await p.inputValue("#month"), "2026-10", "tap picks month");
    await total(p, "₪ 150");
    await p.click("#cmpb"); eq(await p.locator("#cmp").isHidden(), true, "hidden again"); eq(await p.locator("#cats").isVisible(), true, "list back");
    await p.click("#catall"); eq(await p.locator("#cmpb").isHidden(), true, "no Compare while editing"); await p.click("#catall");
    await p.evaluate(() => { S.tx = S.tx.filter(t => t.date >= "2026-11-01"); save(); render() });
    eq(await p.locator("#cmpb").isHidden(), true, "no Compare with only one month");
  });
  await test("merchants panel re-sorts a merchant, the year entry sums a year, a note is searchable", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2025-12-04,Zara,100");
    await p.selectOption("#month", "2026"); await total(p, "₪ 300");
    await p.selectOption("#month", "all"); await total(p, "₪ 400");
    await p.locator("tr select[data-id]").first().selectOption("Health");
    await p.click('[data-p="mer"]');
    await p.selectOption('[data-mk="zara"]', "Groceries");
    eq(await p.locator("tr select[data-id]").nth(1).inputValue(), "Groceries", "other row follows");
    await p.fill('[data-f="note"] >> nth=0', "birthday gift"); await p.press('[data-f="note"] >> nth=0', "Tab");
    await p.fill("#q", "birthday"); eq(await rows(p), 1, "note found");
    await p.fill("#q", "");
    await p.click('[data-delmk="zara"]'); eq(await p.locator("[data-mk]").count(), 0, "forgotten");
  });
  await test("report shows totals, categories and entries for a month, and exports to Excel", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-11-05,קפה גן,20\n2026-10-04,Zara,100");
    await p.selectOption("#month", "2026-11");
    await p.click("#repb");
    eq(await p.locator("#report").isVisible(), true, "report open");
    eq(await p.locator("#report .rbig b").first().innerText(), "₪ 320", "spent");
    eq(/↑ ₪ 220 against/.test(await p.locator("#report .sub").nth(1).innerText()), true, "against last month");
    eq(await p.locator("#report table").first().locator("tbody tr").count() >= 1, true, "category rows");
    eq(await p.locator("#report h3", { hasText: "All entries (2)" }).count(), 1, "two entries");
    eq(await p.locator("#report td", { hasText: "קפה גן" }).count() >= 1, true, "hebrew present");
    await p.uncheck("[data-rl]"); eq(await p.locator("#report h3", { hasText: "All entries" }).count(), 0, "list hidden");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("[data-rx]")]);
    eq(/^spending-2026-11\.xlsx$/.test(dl.suggestedFilename()), true, "excel file " + dl.suggestedFilename());
    await p.click("#pgback"); eq(await p.locator("#report").isHidden(), true, "closed");
  });
  await test("selected-expenses and trend reports follow the filters and the months", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-11-05,Aroma Cafe,20\n2026-10-04,Zara,100");
    await p.fill("#q", "zara"); await p.selectOption("#month", "2026-11");
    await p.click("#repb"); await p.selectOption("[data-rt]", "sel");
    eq(await p.locator("#report .rbig b").first().innerText(), "₪ 300", "selected total");
    eq(await p.locator("#report h3", { hasText: "All entries (1)" }).count(), 1, "one entry");
    eq(/Search: zara/.test(await p.locator("#report .sub").first().innerText()), true, "filters described");
    await p.selectOption("[data-rt]", "trend");
    eq(await p.locator("#report h2").innerText(), "Trend: last 2 months", "two months");
    eq(await p.locator("#report table").first().locator("tbody tr").count(), 2, "month rows");
    eq(/↑ ₪ 220/.test(await p.locator("#report table").first().innerText()), true, "change 100 to 320");
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("[data-rx]")]);
    eq(dl.suggestedFilename(), "spending-trend.xlsx", "trend excel");
  });
  await test("refunds import as negative amounts and reduce the total", async () => {
    const p = await open("?local=1");
    eq(await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-11-04,Castro,80\n2026-11-05,Zara,-120\n2026-11-06,Wolt,(30)"), "Added 4 purchases.", "import");
    await total(p, "₪ 230");
    await p.locator('tr:has(input[value="Wolt"]) [data-f="amt"]').fill("-50");
    await p.locator('tr:has(input[value="Wolt"]) [data-f="amt"]').press("Tab");
    await total(p, "₪ 210");
  });
  await test("a card statement that is mostly refunds keeps them as refunds", async () => {
    const p = await open("?local=1");
    eq(await paste(p, "Visa", "תאריך רכישה,שם בית עסק,סכום חיוב\n03.11.26,זיכוי א,-120\n04.11.26,זיכוי ב,-30\n05.11.26,חנות,400"), "Added 3 purchases.", "import");
    await total(p, "₪ 250");
    const q = await open("?local=1");
    eq(await paste(q, "Visa", "date,description,amount\n2026-11-05,Zara,-120"), "Added 1 purchase.", "single refund");
    await total(q, "₪ -120");
  });
  await test("bank-style file: negatives import as spending, positives as income; re-import skips both", async () => {
    const p = await open("?local=1"), f = "date,description,amount\n2026-11-03,Rent,-4000\n2026-11-05,Shufersal,-200\n2026-11-10,Salary,9000";
    eq(await paste(p, "Bank", f), "Added 2 purchases and 1 income.", "import");
    await total(p, "₪ 4,200"); await repIn(p, "₪ 9,000", "₪ 4,800");
    eq(await p.locator('tr.inc:has(input[value="Salary"]) select[data-id]').inputValue(), "", "income has no category");
    eq(await paste(p, "Bank", f), "Added 0 purchases, skipped 3 already saved.", "re-import");
  });
  await test("add income by hand; giving it a category turns it into a payback that lowers spending", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", `date,description,amount\n${today},Shufersal,400\n${today},Zara,100`);
    await addInc(p);
    await setField(p.locator('tr.inc [data-f="desc"]'), "Partner");
    await setField(p.locator('tr.inc [data-f="amt"]'), "-150");
    await total(p, "₪ 500"); await repIn(p, "₪ 150", "₪ -350");
    eq(await p.locator('tr.inc [data-f="amt"]').inputValue(), "150", "income amount is kept positive");
    await p.locator("tr.inc select[data-id]").selectOption("Groceries");
    await total(p, "₪ 350"); await repIn(p, "₪ 0", "₪ -350"); /* a payback is not income */
    await text(p, '.bw[data-c="Groceries"] .amt', "₪ 250");
    eq(await p.locator('tr:has(input[value="Zara"]) select[data-id]').inputValue(), "Shopping", "payback did not re-sort purchases");
    await p.reload(); await total(p, "₪ 350");
    eq(await p.evaluate(() => CL.join()), "Visa", "income adds no card");
  });
  await test("recurring income is added as income, not spending", async () => {
    const p = await open("?local=1");
    await p.click('[data-p="rec"]');
    await recOpen(p); await p.fill("#rdesc", "Salary"); await p.fill("#ramt", "9000"); await p.selectOption("#rkind", "inc");
    eq(await p.locator("#rcard").isVisible(), false, "card choice hidden for income");
    await p.click("#radd");
    await total(p, "₪ 0"); await repIn(p, "₪ 9,000"); eq(await p.locator("tr.inc").count(), 1, "income rows");
    await p.reload(); await repIn(p, "₪ 9,000"); eq(await p.locator("tr.inc").count(), 1, "income rows after reload");
  });
  await test("budgets: left this month, bar against the budget, follows a renamed category", async () => {
    const p = await open("?local=1"), mo = today.slice(0, 7);
    await paste(p, "Visa", `date,description,amount\n${today},Shufersal,450\n${today},Zara,100`);
    await p.click('[data-p="bud"]');
    await setField(p.locator("#btotal"), "1000");
    await setField(p.locator('[data-bi="0"]'), "500");
    eq(await p.inputValue("#month"), mo, "a first import opens on this month");
    await p.selectOption("#month", "all"); eq(await p.locator("#budline").count(), 0, "no budget line for All time");
    await p.selectOption("#month", mo);
    await text(p, "#budline", "₪ 450 left of ₪ 1,000");
    await text(p, '.bw[data-c="Groceries"] small', "of ₪ 500");
    eq(await p.locator('.bw[data-c="Groceries"] .bar i').getAttribute("style").then(s => /--warn/.test(s)), true, "amber at 90%");
    await p.click("#catall"); await setField(p.locator('[data-ren="0"]'), "Food");
    await text(p, '.bw[data-c="Food"] small', "of ₪ 500");
    await paste(p, "Visa", `date,description,amount\n${today},Shufersal Deal,600`);
    await p.selectOption("#month", mo);
    eq(await p.locator('.bw.over[data-c="Food"]').count(), 1, "over budget");
    await text(p, "#budline", "₪ 150 over the ₪ 1,000 budget");
    await p.reload(); await p.selectOption("#month", mo); await text(p, "#budline", "over the ₪ 1,000 budget");
  });
  await test("main screen: spent is the headline, left of budget a small line; trip strip shows when Buying in is not the home currency", async () => {
    const p = await open("?local=1"), mo = today.slice(0, 7);
    await p.evaluate(([d]) => { S.tx = [{ id: "t1", date: d, desc: "Bar", amt: 200, card: "My card", cat: "Other", fx: { c: "EUR", a: 50, r: 4 } }, { id: "t2", date: d, desc: "Rent", amt: 300, card: "My card", cat: "Other" }]; S.budget = { total: 1000, cats: {} }; save(); render() }, [today]);
    await p.selectOption("#month", mo);
    await text(p, "#budline", "₪ 500 left of ₪ 1,000");
    await total(p, "₪ 500");
    eq(await p.locator("#trip").isVisible(), false, "no strip at home");
    await p.evaluate(() => { S.buy = "EUR"; save(); render() });
    await text(p, "#trip", "€ 50 spent"); await text(p, "#trip", "₪ 200");
    await p.evaluate(() => { S.budget.total = 0; save(); render() });
    eq(await p.locator("#budline").count(), 0, "no budget line without a budget");
  });
  await test("work log: Israeli overtime and Shabbat pay, saved rate per session, timer, add to income once", async () => {
    const p = await open("?local=1");
    // pay for sessions given as [startY,M,D,h, endY,M,D,h(, hol)] at rate 100 (Nov 16 2026 is a Monday, Nov 20 a Friday)
    const pay = (...ss) => p.evaluate(a => { const L = a.map((s, i) => ({ id: "s" + i, s: new Date(2026, 10, s[0], s[1]).getTime(), e: new Date(2026, 10, s[2], s[3]).getTime(), hol: s[4] || 0, c: Object.assign(wdef(), { rate: 100 }) })); const o = workDay(L, 0); return Math.round(L.reduce((t, x) => t + o[x.id].pay, 0)) }, ss);
    eq(await pay([16, 9, 16, 19]), 1050, "10h weekday: 8 x 100% + 2 x 125%");
    eq(await pay([16, 9, 16, 21]), 1350, "12h weekday: then 150%");
    eq(await pay([20, 16, 21, 2]), 1450, "Fri 16:00 to Sat 02:00, no midnight split: 2h 100% + 6h 150% + 2h overtime at 175%");
    eq(await pay([16, 9, 16, 17, 1]), 1200, "holiday session: 150%");
    eq(await pay([16, 8, 16, 12], [16, 14, 16, 20]), 1050, "two sessions on one day count together");
    eq(await pay([22, 9, 22, 17]), 800, "ordinary Sunday-to-Thursday day is 100%");
    await p.evaluate(() => { S.work = { rate: 50 }; save(); render() });
    await p.click("#workb");
    await p.click("#wgo");
    eq(await p.locator("#wstrip").isVisible(), true, "strip while running");
    await p.waitForFunction(() => /^00:00:0[1-9]$/.test(document.getElementById("wtime").textContent), null, { timeout: 8000 }).catch(async () => { throw new Error("timer should be running, shows " + await p.locator("#wtime").textContent()) });
    await p.evaluate(() => { S.work.rate = 999; save() });
    await p.click("#wgo");
    eq(await p.locator("#wstrip").isVisible(), false, "no strip when stopped");
    eq(await p.evaluate(() => wlog()[0].c.rate), 50, "session keeps the rate it started with");
    await p.click("#wadd");
    // "+ Add session" adds 9:00-17:00 today; on a Friday or Saturday that is Shabbat pay, so move it back to Thursday.
    await p.evaluate(() => { const x = wlog().at(-1), back = { 5: 1, 6: 2 }[new Date(x.s).getDay()] || 0; x.s -= back * 864e5; x.e -= back * 864e5; save(); render() });
    await text(p, "#wlist", "8h 00m");
    await p.click(".wrow:has-text('8h 00m') [data-winc]");
    eq(await p.evaluate(() => S.tx.filter(t => t.inc && t.id.startsWith("work-")).map(t => t.amt).join()), "7992", "income row made from the 8h session added after the rate became 999");
    await p.evaluate(() => { wInc(null); wInc(null) });
    eq(await p.evaluate(() => S.tx.filter(t => t.id.startsWith("work-")).length), 2, "the 8h session is not added twice (only the short timer one is new)");
    // a session saved with no rate can get one afterwards, from its own row
    await p.evaluate(() => { const x = wlog().at(-1); x.c.rate = 0; delete x.inc; S.tx = S.tx.filter(t => t.id != "work-" + x.id); save(); render() });
    const rid = await p.evaluate(() => wlog().at(-1).id), rs = `[data-wf=rate][data-wid="${rid}"]`;
    await p.fill(rs, "100"); await p.press(rs, "Tab");
    eq(await p.evaluate(() => { const x = wlog().at(-1); return x.c.rate + "/" + Math.round(workCalc(Date.now())[x.id].pay) }), "100/800", "rate typed on a session row is saved on it and re-prices it");
  });
  await test("Work log: week and month totals, add a whole month to income", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.work = { rate: 100, log: [] }; const d = new Date(); d.setDate(1); d.setHours(9, 0, 0, 0); const s1 = d.getTime(); d.setHours(17, 0, 0, 0);
      wlog().push({ id: "a1", s: s1, e: d.getTime(), hol: 0, c: wcfg() }); const o = new Date(s1); o.setMonth(o.getMonth() - 1); o.setHours(9, 0, 0, 0); const s2 = o.getTime(); o.setHours(11, 0, 0, 0);
      wlog().push({ id: "b1", s: s2, e: o.getTime(), hol: 0, c: wcfg() }); save(); panel = "wrk"; render() });
    await text(p, "#wtot", "This week");
    await text(p, "#wtot", "This month: 8h 00m");
    eq(await p.locator("#wmon option").count(), 2, "picker lists this month and the one with older sessions");
    eq(await p.locator("#wlist .wrow").count(), 1, "only this month's session listed");
    await p.selectOption("#wmon", { index: 1 });
    eq(await p.evaluate(() => [...document.querySelectorAll("#wlist [data-wid]")].map(e => e.dataset.wid).filter((v, i, a) => a.indexOf(v) == i).join()), "b1", "the older month lists its own session");
    await p.click("#wadd");
    eq(await p.evaluate(() => { const x = wlog().at(-1); return x.id != "b1" && x.id != "a1" && wdate(x.s).slice(0, 7) == wM }), true, "+ Add session lands in the month being viewed");
    await p.selectOption("#wmon", { index: 0 });
    eq(await p.locator("#wmonths [data-wmonth]").count(), 2, "one button per month");
    await p.locator("#wmonths [data-wmonth]").last().click();
    eq(await p.evaluate(() => S.tx.filter(t => t.id == "work-b1").map(t => t.amt).join()), "200", "the older month (2h at 100) was added");
    eq(await p.evaluate(() => S.tx.some(t => t.id == "work-a1")), false, "the other month was left alone");
    eq(await p.locator("#wmonths [data-wmonth]").count(), 1, "that month now shows in income");
  });
  await test("Links for a phone automation or NFC tag open the add sheet, the Work page or toggle the timer", async () => {
    let p = await open("?local=1#add"); await p.waitForSelector("#addsheet:not([hidden])"); eq(await p.evaluate(() => location.hash), "", "link removed from the address");
    p = await open("?local=1#add-income"); await p.waitForSelector("#addsheet:not([hidden])"); eq(await p.evaluate(() => shKind), "inc", "income tab");
    p = await open("?local=1#work-toggle"); await p.waitForSelector("#p-wrk:not([hidden])"); eq(await p.evaluate(() => !!wcur()), true, "timer started");
    p = await open("?local=1#work"); await p.waitForSelector("#p-wrk:not([hidden])");
  });
  await test("Back (phone gesture or browser) closes a page, the report or the add sheet instead of leaving the app", async () => {
    const p = await open("?local=1"), u = p.url();
    await p.click('[data-p="bud"]'); eq(await p.locator("#p-bud").isVisible(), true, "budget open");
    await p.goBack(); eq(await p.locator("#p-bud").isHidden(), true, "Back closed it"); eq(p.url(), u, "still in the app");
    await p.click("#repb"); await p.goBack(); eq(await p.locator("#report").isHidden(), true, "Back closed the report");
    await p.evaluate(() => sheetOpen()); await p.goBack(); eq(await p.locator("#addsheet").isHidden(), true, "Back closed the sheet");
    await p.click('[data-p="bud"]'); await p.click("#repb"); await p.click("#pgback");
    eq(await p.locator("#report").isHidden(), true, "Back on the report"); eq(await p.locator("#p-bud").isVisible(), true, "returns to the page it came from");
    await p.click('[data-p="bud"]'); eq(await p.evaluate(() => !!(history.state && history.state.spendInner)), false, "closing in the app removes the extra Back step");
  });
  await test("add sheet: an expense with category from the description, an income, an empty amount refused", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => sheetOpen());
    await p.fill("#shamt", ""); await p.click("#shsave");
    await text(p, "#shmsg", "Enter an amount");
    await p.fill("#shamt", "42.5"); await p.fill("#shdesc", "Shufersal"); await p.click("#shsave");
    eq(await p.locator("#addsheet").isVisible(), false, "sheet closes");
    eq(await p.evaluate(() => { const t = S.tx.find(x => x.desc == "Shufersal"); return [t.amt, !!t.inc, t.cat != "", t.date == ymd()].join() }), "42.5,false,true,true", "expense saved");
    await p.evaluate(() => sheetOpen()); await p.click('[data-kind="inc"]');
    eq(await p.locator("#shcat").isVisible(), false, "no category for income");
    await p.fill("#shamt", "1000"); await p.fill("#shdesc", "Gift"); await p.press("#shdesc", "Enter");
    eq(await p.evaluate(() => { const t = S.tx.find(x => x.desc == "Gift"); return [t.amt, t.inc, t.cat].join() }), "1000,1,", "income saved");
  });
  await test("payslip PDF: only the net pay (נטו לתשלום) is added, as income; a second upload is not added again", async () => {
    // A made-up slip laid out like a real one: boxes with the number left of its label, other amounts above and beside it.
    const box = (top, left, t) => `<div style="position:absolute;top:${top}px;left:${left}px">${t}</div>`;
    const html = `<html dir="rtl"><body style="font:14px Arial">` + [
      [40, 300, "תלוש משכורת לחודש 10/2026"], [70, 300, "ת.ז. 000000018"], [120, 500, "שכר יסוד"], [120, 300, "7,836.00"],
      [500, 60, "9,147.00"], [500, 160, "סה\"כ תשלומים"], [560, 60, "507.00"], [560, 160, "סה\"כ ניכויים"],
      [620, 60, "8,700.00"], [620, 160, "שכר נטו"], [680, 60, "8,640.00"], [680, 160, "נטו לתשלום"], [680, 520, "1,111.00"], [684, 620, "הערות"],
      [760, 300, "בתאריך 03/11/2026"]].map(b => box(...b)).join("") + "</body></html>";
    const f = path.join(TMP, "payslip.pdf"), g = await browser.newPage();
    await g.setContent(html); await g.pdf({ path: f, format: "A4" }); await g.close();
    const p = await open("?local=1");
    await p.locator("#p-imp").waitFor(); await p.setInputFiles("#file", f);
    try { await p.locator("#slip").waitFor({ timeout: 20000 }) } catch (e) { throw new Error("payslip not recognised, message: " + await p.locator("#msg").textContent()) }
    await text(p, "#sliptxt", "10/2026"); await text(p, "#sliptxt", "₪ 8,640");
    eq(await p.inputValue("#slipdate"), "2026-11-03", "issue date");
    await p.click("#slipgo");
    await repIn(p, "₪ 8,640"); await total(p, "₪ 0");
    eq(await p.locator('tr.inc input[value="Salary 10/2026"]').count(), 1, "income row");
    eq(await p.locator('tr.inc [data-f="date"]').inputValue(), "2026-11-03", "income date");
    eq(await p.evaluate(() => JSON.stringify(S).includes("000000018")), false, "nothing else from the slip is saved");
    await p.setInputFiles("#file", f); await p.locator("#slip").waitFor({ timeout: 20000 }); await p.click("#slipgo");
    eq(await p.locator("#msg").textContent(), "That payslip is already added.", "second upload"); eq(await rows(p), 1, "rows");
  });
  await test("card statement PDF (Isracard layout): purchases abroad and in Israel are read, the card from its last 4 digits", async () => {
    // Made-up merchants, laid out like Isracard's monthly PDF: each cell its own piece, the card type right of the name, the category left of it.
    const c = (top, right, t) => `<div style="position:absolute;top:${top}px;right:${right}px;white-space:nowrap">${t}</div>`;
    const html = `<html dir="rtl"><body style="font:11px Arial">` + [
      [40, 20, "סוג כרטיס: פלטינה | כרטיס שמסתיים בספרות: 1234"], [90, 20, "רכישות בחו\"ל"],
      [120, 20, "תאריך"], [120, 70, "סוג"], [120, 110, "שם בית העסק"], [120, 300, "סכום מקורי"], [120, 560, "סכום החיוב"],
      [140, 20, "05/11/26"], [140, 75, "א"], [140, 110, "TEST CAFE ROMA"], [140, 300, "€"], [140, 315, "12.00"], [140, 560, "48.10"],
      [152, 110, "ROMA"], [175, 20, "סה\"כ חיוב לתאריך 02/12/26"], [175, 560, "48.10"],
      [220, 20, "תאריך עסקה"], [220, 80, "כרטיס בעסקה"], [220, 160, "שם בית עסק"], [220, 330, "ענף"], [220, 420, "סכום עסקה"], [220, 500, "סכום החיוב"], [220, 600, "פירוט נוסף"],
      [240, 20, "03/11/26"], [240, 80, "תש. נייד"], [240, 160, "מכולת הדוגמה"], [240, 330, "מכולת/סופר"], [240, 420, "55.90"], [240, 500, "55.90"],
      [260, 20, "04/11/26"], [260, 80, "תש. נייד"], [260, 160, "חנות ספרים בדיה בע\"מ"], [260, 330, "תרבות"], [260, 420, "360.00"], [260, 500, "120.00"], [260, 600, "תשלום 2 מתוך 3"],
      [290, 20, "סה\"כ חיוב לתאריך 02/12/26"], [290, 500, "175.90"]].map(b => c(...b)).join("") + "</body></html>";
    const f = path.join(TMP, "statement.pdf"), g = await browser.newPage();
    await g.setContent(html); await g.pdf({ path: f, format: "A4" }); await g.close();
    const p = await open("?local=1");
    await p.locator("#p-imp").waitFor(); await p.setInputFiles("#file", f);
    await text(p, "#msg", "Read 3 purchases from the PDF");
    eq(await p.inputValue("#card"), "Card 1234", "card from the last 4 digits");
    // The file shows as its name and a View file button, not the text read from it; the viewer draws the PDF's pages.
    eq(await p.locator("#paste").isVisible(), false, "the text read is not shown");
    eq(await p.textContent("#fname"), "statement.pdf", "file name");
    await p.click("#fopen");
    await p.waitForFunction(() => { const c = document.querySelector("#fvpages canvas"); return c && c.width > 300 && c.getContext("2d").getImageData(0, 0, c.width, c.height / 2).data.some((v, i) => i % 4 < 3 && v < 150) }, null, { timeout: 15000 });
    await p.click("#fvclose"); eq(await p.locator("#fviewer").isVisible(), false, "the viewer closes");
    await p.click("#go");
    eq(await p.evaluate(() => S.tx.map(t => [t.date, t.desc, t.amt, t.fx ? t.fx.c + " " + t.fx.a : ""].join("|")).sort().join("; ")),
      "2026-11-03|מכולת הדוגמה|55.9|; 2026-11-05|TEST CAFE ROMA|48.1|EUR 12; 2026-12-04|חנות ספרים בדיה בע\"מ 2/3|120|", "rows, euro amount, installment");
    eq(await p.locator("#fview").isVisible(), false, "after import the file line goes"); eq(await p.locator("#paste").isVisible(), true, "and the paste box is back");
    // The card is picked from the account's cards; "New card…" shows the name box.
    eq(await p.locator("#card").isVisible(), false, "a known card: no name box");
    await p.selectOption("#cardpick", "__new"); eq(await p.locator("#card").isVisible(), true, "New card… shows the name box");
    await p.selectOption("#cardpick", "Card 1234"); eq(await p.inputValue("#card"), "Card 1234", "picked card"); eq(await p.locator("#card").isVisible(), false, "name box hidden again");
    eq(/Thursday/.test(await p.evaluate(() => dtTxt("2026-11-05"))), true, "dates show the day of the week");
  });
  await test("statement PDFs in other layouts (a Max-style Hebrew table, an English bank statement) are read by the same general reader", async () => {
    // Made-up merchants. Nothing in the reader knows these layouts: only the column names and the page's lines and gaps.
    const tbl = (dir, head, rows, extra = "") => `<html dir="${dir}"><body style="font:9px Arial"><style>td,th{white-space:nowrap}</style>${extra}<table cellpadding="6"><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
    const pdfOf = async (name, html) => { const f = path.join(TMP, name), g = await browser.newPage(); await g.setContent(html); await g.pdf({ path: f, format: "A4", landscape: true }); await g.close(); return f };
    const read = async f => {
      const p = await open("?local=1"); await p.locator("#p-imp").waitFor(); await p.setInputFiles("#file", f);
      await p.waitForFunction(() => /^Read \d|Couldn/.test(document.getElementById("msg").textContent), null, { timeout: 20000 });
      return [p, await p.textContent("#msg"), await p.evaluate(() => parse($("paste").value).map(x => [x.date, x.desc, x.amt, x.fx ? x.fx.c + " " + x.fx.a : "", x.d4 || ""].join("|")).join("; "))];
    };
    const [p, msg, got] = await read(await pdfOf("max.pdf", tbl("rtl",
      ["תאריך עסקה", "שם בית העסק", "קטגוריה", "4 ספרות אחרונות של כרטיס האשראי", "סוג עסקה", "סכום חיוב", "מטבע חיוב", "סכום עסקה מקורי", "מטבע עסקה מקורי", "תאריך חיוב"],
      [["03-11-2026", "קפה הדוגמה", "מסעדות", "4321", "רגילה", "42.50", "₪", "42.50", "₪", "10-12-2026"],
       ["04-11-2026", "BOOKSHOP DEMO", "פנאי", "4321", "רגילה", "61.20", "₪", "15.00", "EUR", "10-12-2026"],
       ["05-10-2026", "רהיטים בדיה", "בית", "4321", "תשלום 2 מתוך 3", "300.00", "₪", "900.00", "₪", "10-12-2026"],
       ["סה\"כ", "", "", "", "", "403.70", "", "", "", ""]], "<p>כרטיס מסטרקארד 4321</p>")));
    eq(msg.startsWith("Read 3 purchases from the PDF"), true, "Max-style message: " + msg);
    eq(got, "2026-11-03|קפה הדוגמה|42.5||4321; 2026-11-04|BOOKSHOP DEMO|61.2|EUR 15|4321; 2026-11-05|רהיטים בדיה 2/3|300||4321", "Max-style rows");
    eq(await p.inputValue("#card"), "Card 4321", "card from the line with its last 4 digits");
    // Max's monthly PDF: two-line column names, the date printed right against the shop, the city in a column with no name, a marker column.
    const th = s => `<th style="padding:2px 8px;text-align:right;vertical-align:top">${s}</th>`, td = s => `<td style="padding:1px">${s}</td>`;
    const [, msgM, gotM] = await read(await pdfOf("max2.pdf", `<html dir="rtl"><body style="font:9px Arial"><style>td,th{white-space:nowrap}</style><table cellspacing="0">
      <tr>${["", "תאריך<br>העסקה", "שם בית העסק", "", "סכום העסקה<br>במטבע המקור", "שער<br>המרה", "המרה<br>תאריך", "סכום<br>חיוב"].map(th).join("")}</tr>
      ${[["7", "04/11/26", "AIR DEMO", "PARIS", "€ 50.00", "3.8000", "05/11/26", "190.00"], ["", "06/11/26", "CAFE SAMPLE", "ROME", "€ 10.00", "3.8000", "07/11/26", "38.00"],
         ["", "סה\"כ", "", "", "", "", "", "228.00"]].map(r => `<tr>${r.map(td).join("")}</tr>`).join("")}</table></body></html>`));
    eq(msgM.startsWith("Read 2 purchases from the PDF. Check"), true, "Max PDF message: " + msgM);
    eq(gotM, "2026-11-04|PARIS AIR DEMO|190|EUR 50|; 2026-11-06|ROME CAFE SAMPLE|38|EUR 10|", "Max PDF rows");
    // A merchant named TOTAL... is a purchase; "Page total" closes the table and the rows after it keep the header's columns; the
    // statement's own total is checked against the rows read.
    const bank = total => tbl("ltr", ["Date", "Description", "Amount", "Balance"],
      [["02/11/2026", "Corner Grocer", "35.10", "1,964.90"], ["03/11/2026", "TOTALLY FAKE CAFE", "9.90", "1,955.00"], ["Page total", "", "45.00", ""],
       ["04/11/2026", "City Parking", "12.00", "1,943.00"], ["05/11/2026", "Book Nook", "20.00", "1,923.00"], ["Total", "", total, ""]], "<h3>Monthly statement</h3><p>Opening balance 2,000.00</p>");
    const [, msg2, got2] = await read(await pdfOf("bank.pdf", bank("77.00")));
    eq(msg2, "Read 4 purchases from the PDF. Check the card and the rows against the statement, then press Import and sort.", "bank message");
    eq(got2, "2026-11-02|Corner Grocer|35.1||; 2026-11-03|TOTALLY FAKE CAFE|9.9||; 2026-11-04|City Parking|12||; 2026-11-05|Book Nook|20||", "bank rows: the amount, not the balance");
    const [, msg3] = await read(await pdfOf("bank2.pdf", bank("97.00")));
    eq(msg3.includes("They add up to 77.00, which does not match the statement’s totals (45.00, 97.00)"), true, "a total that does not match is reported: " + msg3);
  });
  await test("payslip picture: the net pay is read from a JPEG; a picture without one is refused", async () => {
    const box = (top, left, t) => `<div style="position:absolute;top:${top}px;left:${left}px">${t}</div>`;
    const shot = async (name, body) => { const f = path.join(TMP, name), g = await browser.newPage({ viewport: { width: 900, height: 900 } }); await g.setContent(`<html dir="rtl"><body style="font:20px Arial;background:#fff">${body}</body></html>`); await g.screenshot({ path: f, type: "jpeg", quality: 85 }); await g.close(); return f };
    const f = await shot("payslip.jpg", [[40, 300, "<b>תלוש משכורת לחודש 08/2026</b>"], [120, 600, "שכר יסוד"], [120, 400, "7,836.00"],
      [500, 60, "9,147.00"], [500, 220, "סה\"כ תשלומים"], [580, 60, "8,700.00"], [580, 220, "שכר נטו"],
      [660, 60, "7,912.35"], [660, 220, "<b>נטו לתשלום</b>"], [660, 700, "הערות"], [800, 300, "בתאריך 02/09/2026"]].map(b => box(...b)).join(""));
    const p = await open("?local=1");
    await p.locator("#p-imp").waitFor(); await p.setInputFiles("#file", f);
    try { await p.locator("#slip").waitFor({ timeout: 120000 }) } catch (e) { throw new Error("payslip picture not recognised, message: " + await p.locator("#msg").textContent()) }
    await text(p, "#sliptxt", "08/2026"); await text(p, "#sliptxt", "₪ 7,912");
    eq(await p.inputValue("#slipdate"), "2026-09-02", "issue date");
    await p.click("#slipgo"); await repIn(p, "₪ 7,912");
    eq(await p.locator('tr.inc input[value="Salary 08/2026"]').count(), 1, "income row");
    await p.setInputFiles("#file", await shot("other.jpg", box(100, 300, "סתם מכתב 120.00")));
    await p.waitForFunction(() => /Couldn’t find the net pay/.test(document.getElementById("msg").textContent), null, { timeout: 120000 });
    eq(await p.locator("#slip").isVisible(), false, "no payslip row"); eq(await rows(p), 1, "rows");
  });
  await test("screenshot of a card app's charges: the rows are read into the paste box and imported with their euro amounts", async () => {
    // Max layout, right to left: amount on the left, merchant right-aligned with its date under it, then the foreign amount line. Made-up merchants.
    const box = (top, side, t, st) => `<div style="position:absolute;top:${top}px;${side};${st || ""}">${t}</div>`;
    const item = (y, amt, name, date, eur) => box(y, "left:30px", "₪" + amt, "font-size:34px;font-weight:bold") + box(y, "right:170px", name, "font-size:34px;font-weight:bold;direction:ltr") + box(y + 56, "right:170px", date, "font-size:30px") + box(y + 120, "right:170px", "סכום עסקה €" + eur, "font-size:30px");
    const f = path.join(TMP, "charges.png"), g = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await g.setContent(`<html dir="rtl"><body style="font-family:Arial;background:#fff">${box(40, "right:40px", "חיוב ב-02.12.26 סה\"כ: ₪1,208.04", "font-size:30px") + item(160, "1,176.64", "ZEBRA WORKS BERLIN DEU", "30.11.26", "321.00") + item(400, "31.40", "NORD KIOSK BERLIN DEU", "29.11.26", "8.60")}</body></html>`);
    await g.screenshot({ path: f, type: "png" }); await g.close();
    const p = await open("?local=1");
    await p.locator("#p-imp").waitFor(); await pickCard(p, "Max 1234"); await p.setInputFiles("#file", f);
    await p.waitForFunction(() => /^Read \d/.test(document.getElementById("msg").textContent), null, { timeout: 120000 });
    eq(await p.evaluate(() => JSON.stringify(parse($("paste").value).map(x => [x.date, x.amt, x.fx.c, x.fx.a]))), '[["2026-11-30",1176.64,"EUR",321],["2026-11-29",31.4,"EUR",8.6]]', "amounts, dates and euro amounts");
    eq(await p.evaluate(() => parse($("paste").value).map(x => /^(ZEBRA WORKS|NORD KIOSK) BERLIN DEU$/.test(x.desc)).join()), "true,true", "merchant names");
    await p.click("#go"); eq(await rows(p), 2, "rows imported"); eq(await p.evaluate(() => S.tx.filter(t => t.fx && t.fx.c == "EUR").length), 2, "euro rows");
    // Two screenshots at once (the list scrolled): the purchase in both is read once.
    const f2 = path.join(TMP, "charges2.png"), g2 = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await g2.setContent(`<html dir="rtl"><body style="font-family:Arial;background:#fff">${box(40, "right:40px", "חיוב ב-02.12.26 סה\"כ: ₪1,208.04", "font-size:30px") + item(160, "31.40", "NORD KIOSK BERLIN DEU", "29.11.26", "8.60") + item(400, "45.10", "ALPHA CAFE ROMA ITA", "28.11.26", "12.30")}</body></html>`);
    await g2.screenshot({ path: f2, type: "png" }); await g2.close();
    await p.setInputFiles("#file", [f, f2]);
    await p.waitForFunction(() => /^Read \d+ purchases? from 2 pictures/.test(document.getElementById("msg").textContent), null, { timeout: 240000 });
    eq(await p.evaluate(() => parse($("paste").value).map(x => x.amt).join()), "1176.64,31.4,45.1", "three purchases, the shared one once");
    eq(await p.textContent("#fname"), "2 pictures", "file line");
  });
  await test("a card can be deleted: an empty one at once, one with purchases after asking; Undo brings it back", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.tx = [{ id: "a", date: "2026-11-11", desc: "x", amt: 10, card: "Old card", cat: "Other" }, { id: "b", date: "2026-11-11", desc: "y", amt: 5, card: "Keep", cat: "Other" }];
      S.cards = { "Old card": 100, Keep: 100, Empty: 50 }; S.defCard = "Old card"; S.recur = [{ id: "r1", desc: "gym", amt: 99, day: 1, card: "Old card" }]; save(); panel = "crd"; render() });
    const names = () => p.evaluate(() => CL.join("|"));
    await p.click('[aria-label="Delete Empty"]'); eq(await names(), "Keep|Old card", "empty card deleted without asking");
    p.once("dialog", d => d.dismiss()); await p.click('[aria-label="Delete Old card"]'); eq(await names(), "Keep|Old card", "Cancel keeps it");
    p.once("dialog", d => d.accept()); await p.click('[aria-label="Delete Old card"]');
    eq(await p.evaluate(() => [CL.join("|"), S.tx.length, S.recur[0].card, S.defCard || "-"].join(";")), "Keep|Recurring;1;;-", "card, its purchase and default gone, bill moved to Recurring");
    await p.click("#undo"); eq(await p.evaluate(() => [CL.join("|"), S.tx.length, S.recur[0].card, S.defCard].join(";")), "Keep|Old card;2;Old card;Old card", "Undo");
  });
  await test("Recent: an import closes and opens with its arrow, shows its file, and a typed row finds its statement row to merge", async () => {
    const f = path.join(TMP, "rcnfile.pdf"), g = await browser.newPage();
    await g.setContent(`<html><body style="font:10px Arial"><table cellpadding="6"><tr><th>Date</th><th>Description</th><th>Amount</th></tr><tr><td>04/11/2026</td><td>Different Name Ltd</td><td>190.00</td></tr></table></body></html>`);
    await g.pdf({ path: f, format: "A4" }); await g.close();
    const p = await open("?local=1");
    await p.evaluate(() => { localStorage.removeItem("rcnShut"); S.tx = [{ id: "h1", at: Date.now(), how: "hand", time: "09:00", date: "2026-11-14", desc: "dinner with Dana", amt: 190, card: "Cash", cat: "Eating out" }]; S.imps = []; S.cards = { "Max 5678": 100 }; save(); panel = "imp"; render() });
    await p.selectOption("#cardpick", "Max 5678"); await p.setInputFiles("#file", f);
    await p.waitForFunction(() => /^Read 1 purchase/.test(document.getElementById("msg").textContent), null, { timeout: 15000 });
    await p.click("#go"); eq(await p.evaluate(() => S.imps[0].files), 1, "file kept with the import"); await p.click("#imprcn");
    const ib = await p.evaluate(() => S.imps[0].id), sid = await p.evaluate(() => S.tx.find(t => t.desc == "Different Name Ltd").id);
    // 10 days apart and different names: not matched by itself.
    eq(await p.evaluate(() => S.tx.length), 2, "not merged by itself");
    await p.click(`[data-rtog="i:${ib}"]`); eq(await p.locator(`[data-rsel="${sid}"]`).count(), 0, "closed: rows hidden");
    await p.click(`[data-rtog="i:${ib}"]`); eq(await p.locator(`[data-rsel="${sid}"]`).count(), 1, "open again");
    await p.click(`[data-rfile="${ib}"]`); await p.waitForFunction(() => document.querySelector("#fvpages canvas"), null, { timeout: 15000 }); await p.click("#fvclose");
    await p.click('[data-rfind="h1"]'); await p.click(`[data-rmw="h1 ${sid}"]`);
    eq(await p.evaluate(() => S.tx.map(t => [t.desc, t.cat, t.note || ""].join("|")).join(";")), "Different Name Ltd|Eating out|dinner with Dana", "merged: statement name, your category and name in the note");
    await p.click("#undo"); eq(await p.evaluate(() => S.tx.length), 2, "Undo splits them again");
    // No statement lists every unmatched purchase, also one typed long ago (no "added" time, or older than 60 days).
    await p.evaluate(() => { S.tx.push({ id: "old1", how: "hand", time: "10:00", date: "2026-09-03", desc: "old typed one", amt: 40, card: "Cash", cat: "Other" }, { id: "old2", at: Date.now() - 100 * 864e5, how: "hand", time: "11:00", date: "2026-08-20", desc: "older typed one", amt: 41, card: "Cash", cat: "Other" }); save(); render() });
    await p.click('[data-rseg="open"]');
    eq(await p.locator('[data-rsel="old1"]').count() + await p.locator('[data-rsel="old2"]').count(), 2, "old unmatched purchases listed"); eq(await p.locator('[data-rfind="old1"]').count(), 0, "no close matches: no button");
  });
  await test("close amounts with a word in common are a maybe match; an import can be named and renamed", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { const now = Date.now(); S.tx = [
      { id: "b1", at: now, how: "hand", time: "09:00", date: "2026-11-11", desc: "booking hotel", amt: 1900, card: "Max 5678", cat: "Fun & travel" },
      { id: "b2", at: now, how: "hand", time: "10:00", date: "2026-11-11", desc: "pizza", amt: 100, card: "Max 5678", cat: "Eating out" },
      { id: "b3", at: now, how: "hand", time: "11:00", date: "2026-11-11", desc: "shoes", amt: 200, card: "Max 5678", cat: "Shopping" }]; S.imps = []; save(); render() });
    await p.evaluate(() => { panel = "imp"; render() }); await p.fill("#impname", "07/11 Max statement");
    // Booking: 0.2% apart, "booking" in both; pizza: 1% apart; shoes: 2.5% apart and no word in common, so a new row.
    eq(await paste(p, "Max 5678", "date,description,amount\n2026-11-10,BOOKING.COM AMSTERDAM,1903.50\n2026-11-11,PIZZA HUT,101\n2026-11-11,FOOT LOCKER,205"), "Added 1 purchase, 2 maybe matches to check.", "import");
    eq(await p.evaluate(() => ["b1", "b2", "b3"].map(id => { const t = S.tx.find(x => x.id == id); return t.desc + ":" + (t.mk || 0) }).join("|")), "BOOKING.COM AMSTERDAM:1|PIZZA HUT:1|shoes:0", "maybe matches");
    eq(await p.evaluate(() => S.imps[0].name), "07/11 Max statement", "import name saved"); eq(await p.inputValue("#impname"), "", "name box cleared");
    await p.click("#imprcn"); eq(await p.inputValue("[data-rnm]"), "07/11 Max statement", "name shown"); await text(p, "#rcnlist", "The names share a word and the amount is close");
    // Renamed in place, like a category; no browser dialog.
    await p.fill("[data-rnm]", "Max November"); await p.press("[data-rnm]", "Tab");
    eq(await p.evaluate(() => S.imps[0].name), "Max November", "renamed"); eq(await p.inputValue("[data-rnm]"), "Max November", "new name shown");
  });
  await test("screenshot of the Platina list: Hebrew names, the card from the heading, a purchase abroad takes the trip's currency, the discount line is ignored", async () => {
    // Amount on the left in shekels; merchant right-aligned with its date under it; "בוצע בחו"ל" beside the date of a purchase abroad. Made-up merchants.
    const box = (top, side, t, st) => `<div style="position:absolute;top:${top}px;${side};${st || ""}">${t}</div>`;
    const item = (y, amt, name, date, extra) => box(y, "left:40px", "₪" + amt, "font-size:34px") + box(y, "right:60px", name, "font-size:34px") + box(y + 60, "right:60px", date, "font-size:34px") + (extra || "");
    const f = path.join(TMP, "platina.png"), g = await browser.newPage({ viewport: { width: 1000, height: 1300 } });
    await g.setContent(`<html dir="rtl"><body style="font-family:Arial;background:#fff">${box(80, "right:60px", "<b>פלטינה מסטרקארד 0599</b>", "font-size:34px")
      + item(220, "40.00", "פרחי הגליל", "03.12.26") + box(380, "right:60px", "<b>סה\"כ עסקאות שטרם נקלטו:</b>", "font-size:34px") + box(380, "left:40px", "<b>₪40.00</b>", "font-size:34px")
      + item(560, "75.66", "מאפיית הדקל", "03.12.26") + item(780, "342.00", "חנות הספרים דן", "03.12.26")
      + item(1000, "58.40", "<span style='direction:ltr;unicode-bidi:embed'>ZETA AIRPORT SHOP</span>", "02.12.26 <span style='color:#888;font-size:28px'>בוצע בחו\"ל</span>", box(1115, "left:40px", "<span style='color:#7b3fe4'>הנחה ₪1.18</span>", "font-size:30px"))}</body></html>`);
    await g.screenshot({ path: f, type: "png" }); await g.close();
    const p = await open("?local=1");
    await p.route("https://api.frankfurter.dev/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ rates: { ILS: 4 } }) }));
    await p.locator("#p-imp").waitFor(); await p.evaluate(() => { S.trips = [{ name: "Rome", tag: "rome", from: "2026-12-01", to: "2026-12-02", cur: "EUR" }] });
    await p.setInputFiles("#file", f);
    await p.waitForFunction(() => /^Read \d/.test(document.getElementById("msg").textContent), null, { timeout: 120000 });
    eq(await p.evaluate(() => JSON.stringify(parse($("paste").value).map(x => [x.date, x.amt, x.fx ? x.fx.c + x.fx.a : ""]))), '[["2026-12-03",40,""],["2026-12-03",75.66,""],["2026-12-03",342,""],["2026-12-02",58.4,"EUR14.6"]]', "dates, shekel amounts, the trip's currency on the one abroad");
    eq(await p.evaluate(() => parse($("paste").value).map(x => x.desc).join("|")), "פרחי הגליל|מאפיית הדקל|חנות הספרים דן|ZETA AIRPORT SHOP", "names");
    eq(await p.inputValue("#card"), "Card 0599", "card from the heading"); await text(p, "#msg", "set to EUR from the trip Rome");
    await p.click("#go"); eq(await rows(p), 4, "rows imported"); eq(await p.evaluate(() => tags(S.tx.find(t => t.desc == "ZETA AIRPORT SHOP")).join()), "rome", "the trip tags it");
  });
  await test("payslip as pasted text, and a PDF that is not a payslip", async () => {
    const p = await open("?local=1");
    await p.locator("#p-imp").waitFor();
    await p.fill("#paste", "תלוש משכורת לחודש 09/2026\nשכר נטו 8,100.00\nנטו לתשלום 8,050.50 ₪");
    await p.click("#go"); await p.locator("#slip").waitFor();
    await text(p, "#sliptxt", "09/2026"); await p.fill("#slipdate", "2026-10-05"); await p.click("#slipgo");
    await repIn(p, "₪ 8,051"); eq(await p.inputValue("#paste"), "", "pasted slip cleared");
    const f = path.join(TMP, "other.pdf"), g = await browser.newPage();
    await g.setContent("<p>Just a letter, total 120.00</p>"); await g.pdf({ path: f }); await g.close();
    await p.setInputFiles("#file", f);
    await p.waitForFunction(() => /Couldn’t find a table of purchases/.test(document.getElementById("msg").textContent), null, { timeout: 20000 });
    eq(await p.locator("#slip").isVisible(), false, "no payslip row"); eq(await rows(p), 1, "rows");
    // PDFs that store Hebrew back to front, or one letter per piece: the label is still found and the nearest amount taken.
    const it = (s, x) => ({ s, x, y: 100, h: 10, p: 1 });
    eq(await p.evaluate(a => slip(a).net, [it("8,640.00", 20), it("נטו לתשלום", 150), { s: "9,999.00", x: 150, y: 112, h: 10, p: 1 }]), 8640, "an amount on the label's row beats a nearer one on the next row");
    eq(await p.evaluate(a => slip(a).net, [it("8,640.00", 40), it("םולשתל", 100), it("וטנ", 150), it("8,700.00", 300)]), 8640, "back-to-front Hebrew");
    eq(await p.evaluate(a => slip(a).net, [it("7,000.00", 20), ..."נטולתשלום"].map((c, i) => it(c, 200 - i * 8)).concat([it("8,640.00", 60), it("9,999.00", 400)])), 8640, "one letter per piece");
  });
  await test("re-importing after editing a purchase does not add it again", async () => {
    const p = await open("?local=1"), f = "date,description,amount\n2026-11-03,Aroma Cafe,18\n2026-11-04,Zara,300";
    await paste(p, "Visa", f);
    await setField(p.locator('tr:has(input[value="Zara"]) [data-f="amt"]'), "280");
    await setField(p.locator('tr:has(input[value="Aroma Cafe"]) [data-f="desc"]'), "Coffee with Dana");
    await total(p, "₪ 298");
    eq(await paste(p, "Visa", f), "Added 0 purchases, skipped 2 already saved.", "re-import");
    await total(p, "₪ 298"); eq(await rows(p), 2, "purchases");
    eq(await paste(p, "Visa", "date,description,amount\n2026-11-04,Zara,280"), "Added 0 purchases, skipped 1 already saved.", "a file with the corrected values");
  });
  await test("Isracard-style Excel: charged amount, installments, title and total rows", async () => {
    const f = xlsx("1234_11_2026.xlsx", [["פירוט עסקאות", [
      [], ["פירוט עסקאות", "", "נובמבר 2026"], [],
      ["גולד מסטרקארד - 1234", "", "", "", "", "", "", "₪ 1,000.00"], ["על שם ישראל ישראלי", "", "", "", "", "", "", "לחיוב ב-02.11"], [],
      ["עסקאות למועד חיוב"],
      ["תאריך רכישה", "שם בית עסק", "סכום עסקה", "מטבע עסקה", "סכום חיוב", "מטבע חיוב", "מס' שובר", "פירוט נוסף"],
      ["30.10.26", "שופרסל דיל", 100.5, "₪", 100.5, "₪", "1"],
      ["29.10.26", "AMAZON US", 10, "$", 37, "₪", "2"],
      ["04.10.26", "פלאפל הכיכר", 17, "₪", 17, "₪", "3"],
      ["04.10.26", "פלאפל הכיכר", 17, "₪", 17, "₪", "4"],
      ["15.08.26", "חנות רהיטים", 900, "₪", 300, "₪", "5", "תשלום 3 מתוך 3"],
      ["20.10.26", "זיכוי חנות", -28.5, "₪", -28.5, "₪", "6"],
      ["", "סה\"כ לחיוב החודש בכרטיס בש\"ח", "", "", 443, "₪"], [],
      ["תנאים משפטיים\nהנתונים במסך זה אינם סופיים ונכונים לתאריך 11/11/2026\nהמידע, המוצג, בדף, זה, לא, כולל"],
    ]]]);
    const p = await open("?local=1"); await upload(p, f);
    eq(await p.inputValue("#card"), "Card 1234", "card name found in the file");
    await p.click("#go");
    eq(await p.locator("#msg").textContent(), "Added 6 purchases.", "import");
    await total(p, "₪ 443");
    eq(await p.locator('input[value="חנות רהיטים 3/3"]').count(), 1, "installment label");
    eq(await p.locator('tr:has(input[value="חנות רהיטים 3/3"]) [data-f="date"]').inputValue(), "2026-10-15", "installment date moved to its own month");
    eq(await p.locator('tr:has(input[value="שופרסל דיל"]) select[data-id]').inputValue(), "Groceries", "category");
  });
  await test("Max-style Excel: two sheets, issuer category, real date cells", async () => {
    const H = ["תאריך עסקה", "שם בית העסק", "קטגוריה", "4 ספרות אחרונות של כרטיס האשראי", "סוג עסקה", "סכום חיוב", "מטבע חיוב", "סכום עסקה מקורי", "מטבע עסקה מקורי", "תאריך חיוב", "הערות"];
    const top = [["כל המשתמשים (1)"], ["5678-MAX Back Total"], ["11/2026"], H];
    const f = xlsx("transaction-details_export_1.xlsx", [
      ["עסקאות במועד החיוב", [...top,
        ["05-08-2026", "ביטוח רכב ישיר", "ביטוח", "5678", "תשלומים", 650.4, "₪", 3252, "₪", "02-11-2026", "תשלום 3 מתוך 5"],
        ["13-10-2026", "חנות של דני", "קוסמטיקה וטיפוח", "5678", "רגילה", 60, "₪", 60, "₪", "02-11-2026", ""],
        ["23-10-2026", "קיוסק הפינה", "מסעדות, קפה וברים", "5678", "רגילה", 24, "₪", 24, "₪", "02-11-2026", ""],
        ["23-10-2026", "קיוסק הפינה", "מסעדות, קפה וברים", "5678", "רגילה", 24, "₪", 24, "₪", "02-11-2026", ""],
        [new Date(Date.UTC(2026, 9, 27)), "חנות כלשהי", "שונות", "5678", "רגילה", 135.4, "₪", 135.4, "₪", new Date(Date.UTC(2026, 10, 2)), ""],
        [], ["סך הכל"], ["893.80₪"]]],
      ["עסקאות חו\"ל ומט\"ח", [...top,
        ["28-10-2026", "WIZZ AIRDN7SJZ         LONDON        ESP", "טיסות ותיירות", "5678", "חיוב עסקות מיידי", 2249.81, "₪", 629.15, "€", "30-10-2026", ""],
        [], ["סך הכל"], ["2249.81₪"]]]]);
    const p = await open("?local=1"); await upload(p, f);
    eq(await p.inputValue("#card"), "Card 5678", "card name found in the file");
    await p.click("#go");
    eq(await p.locator("#msg").textContent(), "Added 6 purchases.", "import");
    await total(p, "₪ 3,144");
    await rows(p); // show all rows (the list starts with the latest 5)
    eq(await p.locator('tr:has(input[value="ביטוח רכב ישיר 3/5"]) [data-f="date"]').inputValue(), "2026-10-05", "installment date");
    eq(await p.locator('tr:has(input[value="חנות כלשהי"]) [data-f="date"]').inputValue(), "2026-10-27", "real date cell");
    eq(await p.locator('tr:has(input[value="חנות של דני"]) select[data-id]').inputValue(), "Shopping", "issuer category used");
    eq(await p.locator('tr:has(input[value="קיוסק הפינה"]) select[data-id]').first().inputValue(), "Eating out", "issuer category used");
    await upload(p, f); await p.click("#go");
    eq(await p.locator("#msg").textContent(), "Added 0 purchases, skipped 6 already saved.", "re-import");
  });
  await test("Max export with two cards, a standing order, a foreign purchase and phone purchases", async () => {
    const H = ["תאריך עסקה", "שם בית העסק", "קטגוריה", "4 ספרות אחרונות של כרטיס האשראי", "סוג עסקה", "סכום חיוב", "מטבע חיוב", "סכום עסקה מקורי", "מטבע עסקה מקורי", "תאריך חיוב", "הערות", "אופן ביצוע ההעסקה"];
    const top = [["כל המשתמשים (1)"], ["כל הכרטיסים (2)"], ["11/2026"], H];
    const f = xlsx("transaction-details_export_2.xlsx", [["עסקאות במועד החיוב", [...top,
      ["01-10-2026", "מכון כושר לדוגמה", "פנאי, בידור וספורט", "1111", "רגילה", 100, "₪", 100, "₪", "02-11-2026", "הוראת קבע", "טלפוני"],
      ["12-10-2026", "בית קפה לדוגמה", "מסעדות, קפה וברים", "1111", "רגילה", 30, "₪", 30, "₪", "02-11-2026", "", "תשלום בנייד"],
      ["15-10-2026", "מלון לדוגמה", "טיסות ותיירות", "2222", "רגילה", 400, "₪", 100, "€", "02-11-2026", "", ""],
      [], ["סך הכל"], ["530₪"]]]]);
    const p = await open("?local=1");
    eq(await p.evaluate(() => ["Max 5315", "Visa 11112", "5315", "Max 2026x"].map(lastFour).join()), "5315,,5315,", "last 4 digits only at the end of a name");
    eq(await p.evaluate(() => [byDigits(["Visa 11112", "Max 5315 joint"], "5315"), byDigits(["Visa 11112"], "1112")].join()), "Max 5315 joint,", "digits standing alone also match");
    eq(await p.evaluate(() => $("bak").textContent), "No backup downloaded yet. Download one every month.", "backup reminder");
    eq(await p.isVisible("#sample"), true, "sample data offered while empty");
    // Two phone purchases of 30 that day: a quick add and a Wallet notification. The statement row was paid by phone, so it takes the Wallet one.
    await p.evaluate(() => { inboxAdd([["q1", { amt: "30", desc: "quick coffee", date: "2026-10-12" }], ["w1", { title: "Coffee place", text: "₪30.00 with max Total ••1111", date: "2026-10-12" }]]); save(); render() });
    await upload(p, f);
    eq(await p.inputValue("#card"), "Card 1111", "main card from the rows");
    await p.click("#go");
    eq(await p.isVisible("#sample"), false, "no sample data once there are purchases");
    eq(await p.locator("#msg").textContent(), "Added 2 purchases, 1 maybe match to check, on 2 cards (Card 1111, Card 2222).", "import (the Wallet row named no saved card, so the match is a maybe)");
    const st = await p.evaluate(() => S.tx.map(t => ({ d: t.desc, c: t.card, a: t.amt, fx: t.fx || null, auto: !!t.auto })));
    eq(st.find(t => t.d == "מלון לדוגמה").c, "Card 2222", "row on its own card");
    eq(JSON.stringify(st.find(t => t.d == "מלון לדוגמה").fx), JSON.stringify({ c: "EUR", a: 100, r: 4, m: 1 }), "original currency kept");
    eq(st.filter(t => t.auto).map(t => t.d).join(), "quick coffee", "the Wallet purchase was the one matched");
    // The standing order is offered as a monthly bill; this month's row then waits for the next statement and is replaced by it.
    eq(await p.locator("#recoff button").count(), 1, "one standing order offered");
    await p.click("#recoff button");
    eq(await p.locator("#recoff").isVisible(), false, "offer gone after adding");
    const rec = await p.evaluate(() => S.tx.find(t => String(t.id).startsWith("rec-")));
    eq(!!(rec && rec.auto && rec.amt == 100 && rec.card == "Card 1111"), true, "bill row waits for a statement");
    const [y, mo, d] = rec.date.split("-"), f2 = xlsx("transaction-details_export_3.xlsx", [["עסקאות במועד החיוב", [...top,
      [`${+d + 2}-${mo}-${y}`, "מכון כושר לדוגמה", "פנאי, בידור וספורט", "1111", "רגילה", 105, "₪", 105, "₪", "02-12-2026", "הוראת קבע", "טלפוני"], [], ["סך הכל"], ["105₪"]]]]);
    await upload(p, f2); await p.click("#go");
    eq(await p.locator("#msg").textContent(), "Added 0 purchases, matched 1 you had already added.", "next statement");
    eq(await p.evaluate(m => S.tx.filter(t => t.desc == "מכון כושר לדוגמה" && t.date.startsWith(m)).length, `${y}-${mo}`), 1, "bill not doubled, also when its amount changed");
    eq(await p.locator("#recoff").isVisible(), false, "already recurring, not offered again");
  });
  await test("an empty purchase abandoned on an earlier day is dropped on the next start", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", `date,description,amount\n${today.slice(0, 8)}01,Zara,300`);
    await p.click("#addp"); eq(await rows(p), 2, "rows after Add");
    await p.reload(); await p.selectOption("#month", "all"); eq(await rows(p), 2, "today's empty row is kept");
    await setField(p.locator('tr:has([data-f="desc"][value=""]) [data-f="date"]'), "2026-01-01");
    await p.reload(); await total(p, "₪ 300"); eq(await rows(p), 1, "rows after reload");
  });
  await test("a merchant, card or category called constructor or __proto__ is an ordinary name", async () => {
    const p = await open("?local=1");
    await paste(p, "constructor", "date,description,amount\n2026-11-03,constructor,100\n2026-11-04,Kiosk,50");
    await total(p, "₪ 150");
    const catOf = d => p.locator(`tr:has([data-f="desc"][value="${d}"]) select[data-id]`);
    eq(await catOf("constructor").inputValue(), "Other", "category before it is learned");
    await catOf("constructor").selectOption("Transport");
    if (!(await p.locator("#p-imp").isVisible())) await p.click('[data-p="imp"]');
    await pickCard(p, "__proto__"); await p.selectOption("#irule", "50");
    await p.fill("#paste", "date,description,amount\n2026-11-05,constructor,30\n2026-11-05,Kiosk,20"); await p.click("#go");
    await total(p, "₪ 175");
    eq(await catOf("constructor").first().inputValue(), "Transport", "learned category");
    await p.click("#catall"); await setField(p.locator('.cn[value="Transport"]'), "constructor");
    await text(p, '.cat:has(.cn[value="constructor"]) .amt', "₪ 115");
    await p.click('[data-p="bud"]'); await setField(p.locator('#budlist label:has-text("constructor") input'), "200");
    await p.reload(); await total(p, "₪ 175");
    eq(await catOf("constructor").first().inputValue(), "constructor", "category after reload");
    eq(await p.evaluate(() => [S.cards.__proto__, S.rules.constructor, S.budget.cats.constructor, typeof COL.constructor].join()), "50,constructor,200,string", "saved maps");
    // A restore file with a __proto__ key must not change what S inherits from.
    const f = path.join(TMP, "proto.json");
    fs.writeFileSync(f, '{"app":"spend-sorted","v":1,"data":{"tx":[{"id":"a","date":"2026-11-03","desc":"Zara","amt":80,"card":"__proto__","cat":"Shopping"}],"cards":{"__proto__":25},"__proto__":{"cur":"X","polluted":1}}}');
    await p.click("#accbtn"); await p.setInputFiles("#rsfile", f);
    await p.locator("#rsbtn", { hasText: "Replace everything" }).click();
    await total(p, "₪ 20");
    eq(await p.evaluate(() => [Object.getPrototypeOf(S) === Object.prototype, S.polluted, S.cards.__proto__].join()), "true,,25", "after restore");
  });
  await test("category icons: starting icons, pick one, type one, none; kept after reload and rename", async () => {
    const p = await open("?local=1");
    const ci = c => p.locator('.cat:has(.cn[value="' + c + '"]) .ci');
    await p.click("#catall"); eq((await ci("Groceries").innerText()).trim(), "🛒", "starting icon");
    await ci("Groceries").click(); await p.locator('[data-pick="🍔"]').click();
    eq((await ci("Groceries").innerText()).trim(), "🍔", "picked icon");
    await ci("Health").click(); await setField(p.locator("[data-icin]"), "🌟");
    eq((await ci("Health").innerText()).trim(), "🌟", "typed icon");
    await ci("Transport").click(); await p.locator('[data-pick=""]').click();
    eq((await ci("Transport").innerText()).trim(), "＋", "no icon");
    await p.reload(); await p.click("#catall");
    eq((await ci("Groceries").innerText()).trim(), "🍔", "picked icon after reload");
    eq((await ci("Transport").innerText()).trim(), "＋", "no icon after reload");
    await setField(p.locator('.cn[value="Groceries"]'), "Food");
    eq((await ci("Food").innerText()).trim(), "🍔", "icon follows a rename");
  });
  await test("month start day (pure helpers and the Budget panel); no pace, fixed or income lines on the main screen", async () => {
    const p = await open("?local=1");
    // Pure helpers: a month that starts on the 15th.
    eq(await p.evaluate(() => { S.mstart = 15; return [pk("2026-11-10"), pk("2026-11-15"), pk("2026-01-02"), mrange("2026-10").join(">")].join(" ") }), "2026-10 2026-11 2025-12 2026-10-15>2026-11-14", "mk and mrange with start day 15");
    await p.evaluate(() => { delete S.mstart });
    // The main screen carries no per-day, pace, fixed-charge or income/left-over lines (removed 2026-11-18, brainstorm pending).
    await p.evaluate(() => { S.tx.push({ id: "x1", date: ymd(), desc: "Shufersal", amt: 100, card: "My card", cat: "Other" }, { id: "x2", date: ymd(), desc: "Salary", amt: 5000, inc: 1, card: "", cat: "" }); S.budget = { total: 3000, cats: {} }; save(); render() });
    await p.selectOption("#month", await p.evaluate(() => pk(ymd())));
    await text(p, "#budline", "₪ 2,900 left of ₪ 3,000");
    for (const id of ["pace", "fixedline", "sin", "sleft"]) eq(await p.locator("#" + id).count(), 0, id + " is not on the main screen");
    eq(await p.locator(".soon").count(), 0, "no fixed charges still to come");
    eq(await p.locator("#cur").isVisible(), false, "currency is out of the way (Account panel)");
    // Month start day from the Budgets panel: saved, and months are named by their dates.
    await p.click('[data-p="bud"]'); await setField(p.locator("#mstart"), "15");
    eq(await p.evaluate(() => S.mstart), 15, "saved start day");
    await p.waitForFunction(() => [...document.querySelectorAll("#month option")].slice(-1)[0].textContent.includes("–"), null, { timeout: 15000 });
    await p.reload(); eq(await p.evaluate(() => S.mstart), 15, "start day after reload");
  });
  await test("multi-currency: buying in euro, shown in shekels with the original, switchable, rate editable", async () => {
    const p = await open("?local=1");
    await p.route("https://api.frankfurter.dev/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ rates: { ILS: 4 } }) }));
    await p.evaluate(() => { S.tx = S.tx.filter(t => !t.id.startsWith("fx")); delete S.budget; S.buy = "EUR"; save(); render() });
    eq(await p.evaluate(() => [homeC(), buyC()].join()), "ILS,EUR", "home and buying currency");
    await p.click("#addp");
    await p.waitForFunction(() => S.tx.some(t => t.fx && t.fx.r == 4), null, { timeout: 5000 });
    const id = await p.evaluate(() => S.tx.find(t => t.fx && t.fx.r == 4).id);
    await setField(p.locator(`[data-tid="${id}"][data-f="fxa"]`), "50");
    eq(await p.evaluate(i => { const t = S.tx.find(x => x.id == i); return [t.amt, t.fx.a, t.fx.c].join() }, id), "200,50,EUR", "50 EUR at 4 = 200 shekels");
    // wrong currency: switch to USD keeps the typed number, new rate
    await p.selectOption(`[data-tid="${id}"][data-f="ccy"]`, "USD");
    await p.waitForFunction(i => S.tx.find(x => x.id == i).fx.c == "USD", id, { timeout: 5000 });
    // back to the home currency: plain purchase, amount stays
    await p.selectOption(`[data-tid="${id}"][data-f="ccy"]`, "ILS");
    await p.waitForFunction(i => !S.tx.find(x => x.id == i).fx, id, { timeout: 5000 });
    eq(await p.evaluate(i => S.tx.find(x => x.id == i).amt, id), 200, "amount kept in shekels");
    await p.selectOption(`[data-tid="${id}"][data-f="ccy"]`, "EUR");
    await p.waitForFunction(i => S.tx.find(x => x.id == i).fx, id, { timeout: 5000 });
    await setField(p.locator(`[data-tid="${id}"][data-f="amt"]`), "210");
    eq(await p.evaluate(i => S.tx.find(x => x.id == i).fx.r, id), 210 / 200, "editing the shekel amount changes the rate");
    await p.evaluate(() => { S.buy = "ILS"; S.tx = S.tx.filter(t => !t.fx); save(); render() });
  });
  await test("how-to page shows one topic at a time; multi-currency: date refetches the rate, a statement in euro, changing home converts", async () => {
    const p = await open("?local=1");
    await p.click("#more"); await p.click('[data-p="how"]');
    eq(await p.locator(".how:visible").count(), 1, "one topic visible");
    await p.click('[data-how="cur"]');
    eq((await p.locator(".how:visible h4").first().textContent()), "Home currency", "picked topic");
    await p.click('[data-how="exp"]'); eq((await p.locator(".how:visible h4").first().textContent()), "Add an expense", "another topic");
    await p.route("https://api.frankfurter.dev/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ rates: { ILS: /2026-10-01/.test(r.request().url()) ? 5 : 4, EUR: 0.25 } }) }));
    // a row's date changes: the rate is fetched again (unless the rate was typed or the shekel amount edited)
    await p.evaluate(() => { S.tx = [{ id: "f1", date: "2026-11-03", desc: "Bar", amt: 200, card: "My card", cat: "Other", fx: { c: "EUR", a: 50, r: 4 } }, { id: "f2", date: "2026-11-03", desc: "Pub", amt: 190, card: "My card", cat: "Other", fx: { c: "EUR", a: 50, r: 3.8, m: 1 } }]; save(); render() });
    await setField(p.locator('[data-tid="f1"][data-f="date"]'), "2026-10-01");
    await p.waitForFunction(() => S.tx[0].fx.r == 5 && S.tx[0].amt == 250, null, { timeout: 5000 });
    await setField(p.locator('[data-tid="f2"][data-f="date"]'), "2026-10-01");
    await p.waitForTimeout(400);
    eq(await p.evaluate(() => [S.tx[1].fx.r, S.tx[1].amt].join()), "3.8,190", "a hand-set rate is kept");
    // a statement in euro: rows are converted at their date
    await p.evaluate(() => { S.tx = []; S.curs = ["ILS", "USD", "EUR"]; save(); render() });
    await p.click("#more"); await p.click('[data-p="imp"]');
    await pickCard(p, "Euro card"); await p.selectOption("#icur", "EUR");
    await p.fill("#paste", "date,description,amount\n2026-10-01,Cafe Roma,10"); await p.click("#go");
    await p.waitForFunction(() => S.tx[0] && S.tx[0].fx && S.tx[0].amt == 50, null, { timeout: 5000 });
    // importing it again adds nothing
    await p.selectOption("#icur", "EUR"); await p.fill("#paste", "date,description,amount\n2026-10-01,Cafe Roma,10"); await p.click("#go");
    await p.waitForTimeout(400); eq(await p.evaluate(() => S.tx.length), 1, "same euro statement is skipped");
    // changing the home currency converts the saved amounts (the app asks first)
    p.on("dialog", d => d.accept());
    await p.evaluate(() => { S.tx = [{ id: "h1", date: "2026-11-03", desc: "Rent", amt: 400, card: "My card", cat: "Other" }, { id: "h2", date: "2026-11-03", desc: "Bar", amt: 200, card: "My card", cat: "Other", fx: { c: "EUR", a: 50, r: 4 } }]; S.budget = { total: 1000, cats: {} }; save(); render() });
    await p.click("#more"); await p.click('[data-p="acc"]'); await p.selectOption("#cur", "EUR");
    await p.waitForFunction(() => S.home == "EUR" && S.tx[0].amt == 100, null, { timeout: 5000 });
    eq(await p.evaluate(() => [S.tx[1].amt, !!S.tx[1].fx, S.budget.total].join()), "50,false,250", "euro rows become plain, budget converted");
  });
  await test("Budget panel adds up the category budgets against the total", async () => {
    const p = await open("?local=1");
    await p.click("#more"); await p.click('[data-p="bud"]');
    await setField(p.locator("#btotal"), "5000");
    await setField(p.locator('[data-bi="0"]'), "1000"); await setField(p.locator('[data-bi="1"]'), "1500");
    await text(p, "#budsum", "₪ 2,500 · ₪ 2,500 left of the ₪ 5,000 total");
    await setField(p.locator('[data-bi="2"]'), "3000");
    await text(p, "#budsum", "₪ 500 more than the ₪ 5,000 total");
  });
  await test("the page opens on this month with its budget", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.budget = { total: 1000, cats: {} }; S.tx.push({ id: "n1", date: ymd(), desc: "Shufersal", amt: 45, card: "My card", cat: "Groceries" }); save(); });
    await p.reload();
    await total(p, "₪ 45"); await text(p, "#budline", "₪ 955 left of ₪ 1,000");
  });
  await test("card names ignore upper and lower case: import, Cards panel, rename, phone item", async () => {
    const p = await open("?local=1");
    await paste(p, "MAX", "date,description,amount\n2026-11-02,Zara,100");
    await p.click('[data-p="crd"]'); await p.selectOption('#cardrules select[data-f="rule"]', "50"); await total(p, "₪ 50");
    await p.click('[data-p="imp"]').catch(() => { });
    const m = await paste(p, "max", "date,description,amount\n2026-11-03,Rami,200");
    await total(p, "₪ 150");
    eq(await p.evaluate(() => [...new Set(S.tx.map(t => t.card))].join()), "MAX", "one card name");
    eq(await p.evaluate(() => Object.keys(S.cards).join()), "MAX", "one rule");
    await p.click('[data-p="crd"]'); await p.fill("#cname", "mAx"); await p.click("#cadd");
    await text(p, "#crdmsg", "already exists");
    await p.evaluate(() => { S.cards.Visa = 100; render() });
    await p.fill('#cardrules input[data-f="name"][value="Visa"]', "max"); await p.press('#cardrules input[data-f="name"][value="Visa"]', "Tab");
    await text(p, "#crdmsg", "already used");
    await p.fill('#cardrules input[data-f="name"][value="MAX"]', "Max"); await p.press('#cardrules input[data-f="name"][value="MAX"]', "Tab");
    await p.waitForFunction(() => S.tx.every(t => t.card == "Max"), null, { timeout: 10000 }).catch(() => { });
    eq(await p.evaluate(() => [...new Set(S.tx.map(t => t.card))].join() + "|" + Object.keys(S.cards).sort().join()), "Max|Max,Visa", "case-only rename is allowed and moves the rule");
    eq(await p.evaluate(() => inboxRow("z", { amt: "5", desc: "Cafe", card: "MAX" }).card), "Max", "phone item card");
  });
  await test("bars: by amount or by budget; the 'of' note stays; kept after reload", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.tx = [{ id: "a", date: ymd(), desc: "x", amt: 500, card: "My card", cat: "Groceries" }, { id: "b", date: ymd(), desc: "y", amt: 90, card: "My card", cat: "Health" }]; S.budget = { total: 0, cats: { Groceries: 1000 } }; save(); render(); document.getElementById("month").value = pk(ymd()); render(); });
    const w = c => p.evaluate(c => document.querySelector('.bw[data-c="' + c + '"] i').style.width, c);
    eq(await w("Health") != "0%", true, "no-budget bar in amount mode");
    await text(p, '.bw[data-c="Groceries"] .c', "of ₪ 1,000");
    await p.click("#bmb");
    eq(await w("Health"), "0%", "no-budget bar in budget mode"); eq(await w("Groceries"), "50%", "budget bar");
    await text(p, '.bw[data-c="Groceries"] .c', "of ₪ 1,000");
    await p.reload(); eq(await p.evaluate(() => S.barMode), "budget", "kept after reload");
  });
  await test("leftover: December's money moves to January's budget, can be split, removed and kept after reload", async () => {
    const p = await open("?local=1");
    await p.clock.setFixedTime(new Date(2027, 0, 5, 10, 0));
    await p.evaluate(() => { S.budget = { total: 1000, cats: {} }; S.tx = [{ id: "d", date: "2026-12-10", desc: "x", amt: 500, card: "My card", cat: "Other" }, { id: "j", date: "2027-01-03", desc: "y", amt: 100, card: "My card", cat: "Other" }]; save(); render() });
    await p.selectOption("#month", "2027-01"); eq(await p.locator("#lonew").count(), 0, "not for the month that is still running");
    await p.selectOption("#month", "2026-12"); await text(p, "#lonew", "500");
    await p.click("#lonew"); eq(await p.locator("#lom").inputValue(), "2027-01", "next month is the default");
    await p.fill("#loamt", "600"); await p.click("#loform .pri"); await text(p, "#lomsg", "Enter up to");
    await p.fill("#loamt", "300"); await p.click("#loform .pri"); await text(p, "#lonew", "200");
    await p.click("#lonew"); await p.selectOption("#loto", "@x"); await p.fill("#lotxt", "New bike"); await p.click("#loform .pri");
    await text(p, "#leftbox", "New bike"); eq(await p.locator("#lonew").count(), 0, "nothing left to decide");
    await p.reload(); await p.selectOption("#month", "2027-01");
    await text(p, "#budline", "left of ₪ 1,300"); await text(p, "#leftbox", "from December");
    eq(await p.evaluate(() => [budFor("2027-02"), S.budget.total, $("btotal").value].join()), "1000,1000,1000", "only January gets it, the base stays");
    eq(await p.evaluate(() => clean(JSON.parse(JSON.stringify(S))).budget.left.length), 2, "kept by restore");
    await p.selectOption("#month", "2026-12"); await p.locator("[data-lodel]").first().click(); await text(p, "#lonew", "300");
    eq(await p.evaluate(() => budFor("2027-01")), 1000, "removing it takes it back from January");
  });

  await test("budget alert line: near the limit at 80%, over budget past 100%, none under 80%", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.tx = [{ id: "a", date: ymd(), desc: "x", amt: 500, card: "My card", cat: "Groceries" }, { id: "b", date: ymd(), desc: "y", amt: 90, card: "My card", cat: "Health" }]; S.budget = { total: 0, cats: { Groceries: 1000, Health: 100 } }; save(); render(); document.getElementById("month").value = pk(ymd()); render(); });
    await text(p, "#budalert", "Near the limit (80%+): Health");
    eq(((await p.locator("#budalert").textContent()) || "").includes("Groceries"), false, "Groceries at 50% is not listed");
    await p.evaluate(() => { S.tx[0].amt = 1200; save(); render(); });
    await text(p, "#budalert", "Over budget: Groceries");
    await p.evaluate(() => { S.tx[0].amt = 100; S.tx[1].amt = 10; save(); render(); });
    eq(await p.locator("#budalert").count(), 0, "no line under 80%");
  });
  await test("budget notice at the top when a category or the whole budget rises past 80% or 100%; total-only warning; a minus in pasted text is a refund", async () => {
    const p = await open("?local=1");
    await p.evaluate(() => { S.tx = [{ id: "a", date: ymd(), desc: "x", amt: 50, card: "My card", cat: "Groceries" }]; S.budget = { total: 1000, cats: { Groceries: 100 } }; save(); render(); document.getElementById("month").value = pk(ymd()); render() });
    eq(await p.locator("#bnote").isHidden(), true, "no notice on first draw");
    await p.evaluate(() => { S.tx[0].amt = 85; save(); render() });
    await text(p, "#bnote", "Groceries passed 80% of its budget");
    await p.evaluate(() => { document.getElementById("bnote").hidden = true; render() });
    eq(await p.locator("#bnote").isHidden(), true, "no repeat when nothing changed");
    await p.evaluate(() => { S.tx[0].amt = 120; save(); render() });
    await text(p, "#bnote", "Groceries is over budget");
    await p.evaluate(() => { S.tx[0].amt = 850; save(); render() });
    await text(p, "#totalalert", "the whole budget"); await text(p, "#bnote", "The whole budget passed 80%");
    await p.evaluate(() => { S.tx[0].amt = 1100; save(); render() });
    await text(p, "#bnote", "Over the whole budget");
    // Another month and back, and a category named "total": no false notice.
    await p.evaluate(() => { document.getElementById("bnote").hidden = true; document.getElementById("month").value = "all"; render(); document.getElementById("month").value = pk(ymd()); render() });
    eq(await p.locator("#bnote").isHidden(), true, "no notice after switching months");
    await p.evaluate(() => { S.cats.push("total"); S.budget.cats.total = 100; S.tx.push({ id: "t1", date: ymd(), desc: "y", amt: 90, card: "My card", cat: "total" }); save(); render() });
    await text(p, "#bnote", "total passed 80% of its budget");
    await paste(p, "Visa", "Zara 05/11/2026 -80.00\nGift 06/11/2026 (15.00)\nShop 3-5 07/11/2026 20.00\nCafe 08/11/2026 30.00\nBar 09/11/2026 40.00");
    await text(p, "#msg", "Added 5");
    eq(await p.evaluate(() => S.tx.filter(t => t.card == "Visa").map(t => t.amt).join()), "-80,-15,20,30,40", "a minus or brackets is a refund, a hyphen inside the text is not");
  });
  await test("a password-locked PDF gets a clear message and adds nothing", async () => {
    const hex = n => Array.from({ length: n }, (_, i) => ((i * 37 + 11) & 255).toString(16).padStart(2, "0")).join("");
    const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>", "<< /Length 0 >>\nstream\n\nendstream",
      `<< /Filter /Standard /V 1 /R 2 /O <${hex(32)}> /U <${hex(32).split("").reverse().join("")}> /P -4 >>`];
    let pdf = "%PDF-1.4\n"; const offs = [];
    objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n` });
    const x = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Encrypt 5 0 R /ID [<${hex(16)}> <${hex(16)}>] >>\nstartxref\n${x}\n%%EOF\n`;
    const f = path.join(TMP, "locked.pdf"); fs.writeFileSync(f, pdf, "latin1");
    const p = await open("?local=1"); await p.click('[data-p="imp"]').catch(() => { });
    if (!(await p.locator("#p-imp").isVisible())) await p.click('[data-p="imp"]');
    await p.setInputFiles("#file", f);
    await text(p, "#msg", "locked with a password");
    eq(await p.evaluate(() => S.tx.length), 0, "rows added");
  });
  await test("edge cases: refund in pasted text, old .xls file, split parts follow a renamed or deleted category and come back with Undo", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "Purchase at Zara for ₪250.00 on 03/11/2026\nRefund from Zara of ₪80.00 on 05/11/2026");
    await total(p, "₪ 170");
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["תאריך עסקה", "שם בית העסק", "סכום חיוב"], ["02/11/2026", "שופרסל", 120.5], ["03/11/2026", "קפה גן", 30]]), "S");
    const f = path.join(TMP, "old.xls"); XLSX.writeFile(wb, f, { bookType: "biff8" });
    await p.setInputFiles("#file", f); await text(p, "#msg", "File read"); await pickCard(p, "Old card"); await p.click("#go"); await text(p, "#msg", "Added 2");
    await total(p, "₪ 321");
    await p.evaluate(() => { S.tx = [{ id: "s1", date: ymd(), desc: "Mixed", amt: 400, card: "My card", cat: "Groceries", split: [{ cat: "Health", amt: 100 }] }]; save(); render() });
    const parts = () => p.evaluate(() => S.tx[0].split[0].cat);
    await p.evaluate(() => renameCat(S.cats.indexOf("Health"), "Wellness")); eq(await parts(), "Wellness", "renamed");
    await p.evaluate(() => delCat(S.cats.indexOf("Wellness"))); eq(await parts(), "Other", "deleted");
    await p.evaluate(() => document.getElementById("undo").click()); eq(await parts(), "Wellness", "undo");
  });
  await test("Recently added sort: by when a row was entered, not its date; older rows use their id, then their date", async () => {
    const p = await open("?local=1");
    await p.evaluate(m => {
      const n = Date.now();
      S.tx = [{ id: "a1", at: n - 3000, date: m + "01", desc: "Entered second", amt: 1, card: "Visa", cat: "Other" }, { id: "b1", at: n - 1000, date: m + "02", desc: "Entered last", amt: 1, card: "Visa", cat: "Other" },
        { id: "c1", at: n - 5000, date: m + "28", desc: "Entered first, latest date", amt: 1, card: "Visa", cat: "Other" }, { id: "rec-x", date: "2026-01-05", desc: "Old row without a time", amt: 1, card: "Visa", cat: "Other" }];
      showAll = true; save(); render();
    }, today.slice(0, 8));
    await p.selectOption("#month", "all"); await p.selectOption("#sortf", "at");
    eq(await p.evaluate(() => [...document.querySelectorAll('#rows [data-f="desc"]')].map(e => e.value).join("|")), "Entered last|Entered second|Entered first, latest date|Old row without a time", "newest first");
    eq(await p.evaluate(() => S.sd), "desc", "starts newest first");
    await p.click("#sortd");
    eq(await p.evaluate(() => [...document.querySelectorAll('#rows [data-f="desc"]')].map(e => e.value)[0]), "Old row without a time", "reversed: the row with no time sorts as its date, which is the oldest");
    eq(await p.evaluate(() => [ins({ id: uid() }) > 1.5e12, ins({ id: "abc" , date: "2026-01-02" }) == Date.parse("2026-01-02")].join()), "true,true", "id time, then date");
    await p.evaluate(() => { S.sk = "date"; S.sd = "desc"; addPurchase(); }); const t = await p.evaluate(() => S.tx[S.tx.length - 1]); eq(t.at > 1.5e12, true, "a new row records when it was added");
  });
  await test("auto sort: whole words for short ones, dishes and chains, Hebrew, learning by first word, Wikidata answers kept and used", async () => {
    const p = await open("?local=1");
    const g = ds => p.evaluate(ds => ds.map(d => guess(d)).join(), ds);
    eq(await g(["קפה גן", "Cappuccino"]), "Eating out,Eating out", "Hebrew and Italian drinks");
    eq(await g(["Pasta Carbonara", "Pizzeria da Mario", "Esselunga", "Trenitalia", "Primark", "קרפור סיטי", "Bolt", "Business class", "Operator"]), "Eating out,Eating out,Groceries,Transport,Shopping,Groceries,Transport,Other,Other", "words and whole-word rule");
    eq(await p.evaluate(() => { S.rules = bare(); guess("Zorbo Roma"); learn("zorbo milano", "Health"); save(); return [guess("Zorbo Roma"), guess("Milano Zorbo"), guess("Milano")].join() }), "Health,Other,Other", "first word only");
    eq(await p.evaluate(() => { S.rules = bare({ "zorbo milano": "Health", "zorbo roma": "Shopping" }); RT = null; return guess("Zorbo Torino") }), "Other", "a tie gives nothing");
    let asked = 0;
    await p.route("https://www.wikidata.org/**", r => { asked++; r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ search: [{ label: "Zimbolo", description: "Italian supermarket chain" }, { label: "Qwerty", description: "family name" }] }) }) });
    await p.evaluate(m => { S.rules = bare(); RT = null; S.tx = [{ id: "z1", date: m + "01", desc: "Zimbolo 123", amt: 5, card: "Visa", cat: "Other" }, { id: "z2", date: m + "02", desc: "Qwerty", amt: 5, card: "Visa", cat: "Other" }, { id: "z3", date: m + "03", desc: "ZIMBOLO", amt: 5, card: "Visa", cat: "Other" }]; save(); render() }, today.slice(0, 8));
    await p.evaluate(() => wdRun());
    eq(await p.evaluate(() => S.tx.map(t => t.cat).join()), "Groceries,Other,Groceries", "found, not found, same merchant");
    const before = asked; await p.evaluate(() => wdRun()); eq(asked, before, "nothing asked twice");
    eq(await p.evaluate(() => guess("Zimbolo")), "Groceries", "later purchases use the kept answer without asking");
    eq(await p.evaluate(() => { S.rules["qwerty"] = "Other"; S.tx[1].cat = "Other"; return Object.keys(WD).sort().join() }), "qwerty,zimbolo", "asked once per merchant");
  });
  await test("trips: the current trip tags what you add (button, + sheet, phone); imports inside the dates only by currency or card, never recurring", async () => {
    const p = await open("?local=1");
    const m = today.slice(0, 8);
    eq(await p.evaluate(() => [tagOf("New York"), tagOf("מילאנו 2027"), tags({ note: "x #" + tagOf("New York") }).join()].join("|")), "new-york|מילאנו-2027|new-york", "tag from a name");
    await p.evaluate(() => { S.recur = [{ id: "r1", desc: "Netflix", amt: 50, day: 1, card: "Visa" }]; S.trips = [{ name: "Milan", tag: "milan", from: "2026-01-10", to: "2026-01-12", cur: "EUR", cards: ["Max"] }]; S.trip = "milan"; save(); render() });
    await p.click("#addp"); eq(await p.evaluate(() => S.tx.at(-1).note), "#milan", "Add expense");
    await p.evaluate(() => { sheetOpen(); $("shamt").value = "12"; $("shdesc").value = "Gelato"; sheetSave(); inboxAdd([["k1", { amt: "9", desc: "Espresso" }]]); addPurchase(true) });
    eq(await p.evaluate(() => S.tx.slice(-3).map(t => t.note || "").join()), "#milan,#milan,", "+ sheet and phone tagged, income not");
    await p.evaluate(() => { delete S.trip; save() });
    await paste(p, "Visa", ["Date,Description,Amount", "2026-01-11,Coop Milano,30", "2026-01-11,Netflix,50", "2026-01-15,After trip,20"].join(String.fromCharCode(10)));
    await paste(p, "Max", ["Date,Description,Amount", "2026-01-10,Bar Milano,8", "2026-01-09,Before trip,5"].join(String.fromCharCode(10)));
    eq(await p.evaluate(() => S.tx.filter(t => tags(t).includes("milan") && t.date < "2026-02").map(t => t.desc).join()), "Bar Milano", "only the trip's card, inside the dates; not recurring");
    eq(await p.evaluate(() => { S.trips.push({ name: "Open", tag: "open", from: "2026-01-01", cur: "EUR" }); tripCur(S.trips[1]); const b1 = S.buy; renameCard("Max", "Max 5315"); tripCur(null); return [b1, S.buy || "", S.trips[1].to == ymd(), S.trips[0].cards.join()].join() }), "EUR,,true,Max 5315", "an open trip ends when switched off; currency reset; card rename reaches the trip");
    eq(await p.evaluate(() => { const x = { name: "Rome", tag: "rome", from: "2026-01-11" }; return [tripFits(x, { id: "a", date: "2026-01-11", desc: "Coop" }), tripFits(x, { id: "rec-1", date: "2026-01-11", desc: "Rent" }), tripFits(x, { id: "b", date: "2026-01-11", desc: "netflix" }), tripFits(x, { id: "c", date: "2026-01-10", desc: "Coop" })].join() }), "true,false,false,false", "no currency or cards: any row inside the dates");
    eq(await p.evaluate(() => { const o = clean(JSON.parse(JSON.stringify({ tx: [], trips: [{ name: "A b", tag: "a-b", from: "2026-01-01", cur: "XXX", cards: ["Max", 3], cats: { Groceries: 100, Shopping: -1 } }, { name: "dup", tag: "a-b" }], trip: "nope", hide: { "a-b": 1, x: ["Shopping", 2], y: "yes" } }))); return JSON.stringify([o.trips, o.trip, o.hide]) }),
      JSON.stringify([[{ name: "A b", tag: "a-b", from: "2026-01-01", cards: ["Max"], cats: { Groceries: 100 } }], undefined, { "a-b": 1, x: ["Shopping"] }]), "a restored backup is cleaned");
  });
  await test("trips: hiding a tag drops it from the number, bars, list and budget; one category of a tag; Show; a trip's page and form", async () => {
    const p = await open("?local=1");
    await p.evaluate(m => { S.tx = [{ id: "a1", date: m + "01", desc: "Super", amt: 100, card: "Visa", cat: "Groceries" }, { id: "a2", date: m + "02", desc: "Trattoria", amt: 300, card: "Visa", cat: "Eating out", note: "#milan" },
      { id: "a3", date: m + "02", desc: "Rinascente", amt: 50, card: "Max", cat: "Shopping", note: "#milan" }]; S.budget = { total: 1000, cats: bare() }; S.trips = [{ name: "Milan", tag: "milan", cats: bare({ "Eating out": 200 }) }]; save(); render() }, today.slice(0, 8));
    await p.selectOption("#month", today.slice(0, 7));
    await total(p, "₪ 450");
    await p.click('[data-hide="milan"]'); await total(p, "₪ 100");
    await text(p, "#hidl", "#milan");
    eq((await p.locator("#hidl").textContent()).includes("₪ 350"), true, "not shown amount");
    await text(p, "#budline", "₪ 900 left of ₪ 1,000");
    eq(await p.locator('#tags .tg.off [data-tag="milan"]').count(), 1, "a hidden tag keeps its chip");
    eq(await rows(p), 1, "list leaves it out");
    await p.fill("#q", "#milan"); await text(p, "#found", "2 found"); await p.fill("#q", "");
    await p.click("#hidshow"); await total(p, "₪ 450"); await text(p, "#hidl", "Hide them"); await p.click("#hidshow"); await total(p, "₪ 100");
    await p.click('[data-hide="milan"]'); await total(p, "₪ 450");
    await p.click('#tags [data-p="trp"]');
    await p.locator('[data-hg="milan"][data-hc="Eating out"]').uncheck(); await total(p, "₪ 150");
    eq(await p.evaluate(() => JSON.stringify(S.hide)), '{"milan":["Eating out"]}', "one category hidden");
    // A trip's view: the main screen with only its rows, nothing hidden, its own budget, sorting and the report working as usual.
    await p.click('[data-topen="milan"]'); await text(p, "#tagbar", "Milan"); await total(p, "₪ 350"); eq(await p.inputValue("#month"), "all", "the whole trip");
    await text(p, "#cats", "of ₪ 200"); await text(p, "#budline", "₪ 150 over the ₪ 200 budget"); eq(await rows(p), 2, "only the trip's rows");
    await p.selectOption("#sortf", "amt"); eq(await p.locator('#rows [data-f="desc"]').first().inputValue(), "Trattoria", "sorting works");
    await p.click("#addp"); eq(await p.evaluate(() => tags(S.tx.at(-1)).join()), "milan", "added in the view gets the tag");
    eq(await p.evaluate(() => { addPurchase(true); return tags(S.tx.at(-1)).join() }), "milan", "income added in the view too"); await p.evaluate(() => { S.tx.splice(-2); save(); render() });
    await p.click("#repb"); await text(p, "#report .rbig b", "₪ 350"); await text(p, "#report", "only #milan"); await p.click("#pgback");
    await p.click("#tagbar [data-tedit]"); eq(await p.inputValue("#tname"), "Milan", "form filled"); await p.fill("#tname", "Milano"); await p.click("#trpform button.pri");
    eq(await p.evaluate(() => JSON.stringify(S.trips)), '[{"name":"Milano","tag":"milan","cats":{"Eating out":200}}]', "renamed, tag and budget kept"); await text(p, "#tagbar", "Milano");
    await p.click("#tagback"); await total(p, "₪ 150"); eq(await p.inputValue("#month"), today.slice(0, 7), "back to the month you had");
    await p.click('#tags [data-tag="milan"]'); await p.click("#tagbar [data-tedit]"); await p.click("#tdel");
    eq(await p.evaluate(() => S.trips.length), 0, "deleted"); await p.click("#undo"); eq(await p.evaluate(() => S.trips.length), 1, "undo");
  });
  await test("one number rule (phone amount with a comma), impossible or month-first dates, the default card, at most 100 rows drawn", async () => {
    const p = await open("?local=1");
    eq(await p.evaluate(() => [inboxRow("in-a", { amt: "12,50" }).amt, inboxRow("in-b", { amt: "1,250" }).amt, inboxRow("in-c", { amt: "abc" }).amt].join()), "12.5,1250,0", "phone amounts");
    eq(await p.evaluate(() => [date("13/25/2026"), date("31/02/2026"), date("29/02/2028"), date("25/11/2026"), date("11/20/2026"), date("2026-14-01"), date("05/11/202"), date("5.11.26")].join()), ",,2028-02-29,2026-11-25,2026-11-20,,,2026-11-05", "dates");
    eq(await p.evaluate(() => { S.cards = bare({ Visa: 100 }); return defCard() }), "Visa", "a card made in the Cards panel, no purchases yet");
    eq(await p.evaluate(() => parse("Date,Description,Amount\n11/05/2026,Shop A,10\n11/20/2026,Shop B,20").map(x => x.date).join()), "2026-11-05,2026-11-20", "a month-first file is read month-first");
    eq(await p.evaluate(() => parse("Date,Description,Amount\n05/11/2026,Shop A,10\n20/11/2026,Shop B,20").map(x => x.date).join()), "2026-11-05,2026-11-20", "a day-first file stays day-first");
    // No ★ default: a new expense goes on the card used most recently (not the first by name); with ★ it goes on that one.
    await p.evaluate(() => { S.tx = [{ id: "a1", date: "2026-10-01", desc: "A", amt: 5, card: "Alpha joint", cat: "Other" }, { id: "b1", date: "2026-11-01", desc: "B", amt: 5, card: "Zed", cat: "Other" }]; save(); render() });
    eq(await p.evaluate(() => defCard()), "Zed", "most recent card");
    await p.evaluate(() => { S.defCard = "Alpha joint"; addPurchase() }); eq(await p.evaluate(() => S.tx[S.tx.length - 1].card), "Alpha joint", "★ default");
    await p.evaluate(m1 => { S.tx = []; for (let i = 0; i < 230; i++) S.tx.push({ id: "r" + i, date: m1, desc: "Row " + i, amt: 1, card: "Zed", cat: "Other" }); showAll = true; save(); render() }, today.slice(0, 8) + "01");
    eq(await p.locator("#rows tr:has([data-del])").count(), 100, "100 drawn"); await text(p, "#showmore", "Show 100 more · 130 not shown");
    await p.click("#showmore"); await p.click("#showmore"); eq(await p.locator("#rows tr:has([data-del])").count(), 230, "all drawn"); eq(await p.locator("#showmore").isHidden(), true, "nothing left");
    // Sorted by amount, a new empty expense sorts last (past row 100): it stays drawn while it is filled in, and the count leaves it out.
    const nid = await p.evaluate(() => { S.sk = "amt"; S.sd = "desc"; showAll = false; render(); addPurchase(); const x = S.tx[S.tx.length - 1]; x.desc = "Typed"; save(); render(); return x.id });
    eq(await p.locator(`[data-tid="${nid}"][data-f="amt"]`).count(), 1, "new row still drawn"); await text(p, "#showmore", "130 not shown");
  });
  await test("matching typed purchases, maybe matches, the Recent page: merge, split again, delete, undo import", async () => {
    const p = await open("?local=1");
    const SEED = () => { const now = Date.now(), M = "Max 5678";
      S.tx = [
        { id: "h1", at: now, how: "hand", time: "09:00", date: "2026-11-10", desc: "Aroma coffee", amt: 18, card: M, cat: "Eating out" },
        { id: "h2", at: now, how: "hand", time: "10:00", date: "2026-11-12", desc: "groceries", amt: 214.5, card: "Visa", cat: "Groceries" },
        { id: "h3", at: now, how: "hand", time: "08:00", date: "2026-11-14", desc: "coffee", amt: 12, card: M, cat: "Eating out" },
        { id: "h4", at: now, how: "hand", time: "16:00", date: "2026-11-14", desc: "coffee", amt: 12, card: M, cat: "Eating out" },
        { id: "h5", at: now, how: "hand", time: "11:00", date: "2026-11-15", desc: "Zara jacket", amt: 300, card: "Visa", cat: "Shopping" },
        { id: "h6", at: now, how: "hand", time: "12:00", date: "2026-11-16", desc: "market", amt: 50, card: "Cash", cat: "Groceries" },
        { id: "h7", at: now, how: "hand", time: "13:00", date: "2026-11-11", desc: "payback", amt: 18, inc: 1, card: "", cat: "" },
        { id: "h8", at: now, how: "hand", time: "14:00", date: "2026-11-01", desc: "far", amt: 77, card: M, cat: "Other" },
        { id: "l1", at: now - 9e8, date: "2026-11-13", desc: "OLD IMPORT", amt: 40, card: M, cat: "Other" },
        { id: "l2", at: now - 9e8, time: "12:30", date: "2026-11-17", desc: "lunch", amt: 55, card: M, cat: "Eating out" }];
      S.imps = []; save(); render() };
    await p.evaluate(SEED);
    const ST = "date,description,amount\n2026-11-11,AROMA TLV,18\n2026-11-12,SHUFERSAL DEAL,214.5\n2026-11-14,CAFE CAFE,12\n2026-11-14,CAFE CAFE,12\n2026-11-15,ZARA,300\n2026-11-09,FAR SHOP,77\n2026-11-13,OTHER SHOP,40\n2026-11-17,CAFE X,55\n2026-11-20,NEW PLACE,99";
    // Same card or a similar name = sure (Aroma, the two coffees one to one, Zara on another card, an old typed lunch); amount and
    // date only = maybe (groceries on Visa); 8 days apart, a statement row saved before the stamps (no time) and income never match.
    eq(await paste(p, "Max 5678", ST), "Added 3 purchases, matched 5 you had already added, 1 maybe match to check.", "import");
    const got = await p.evaluate(() => { const g = id => S.tx.find(t => t.id == id); return {
      h1: [g("h1").desc, g("h1").date, g("h1").cat, g("h1").note, !!g("h1").was, g("h1").mk || 0].join("|"),
      h2: [g("h2").desc, g("h2").card, g("h2").note, g("h2").mk, g("h2").was.card, g("h2").was.desc].join("|"),
      cof: [g("h3").desc, g("h4").desc, g("h3").mk || 0, g("h4").mk || 0].join("|"), h5: [g("h5").desc, g("h5").card, g("h5").mk || 0].join("|"),
      left: [g("h6").ib || "-", g("h7").desc, g("h7").ib || "-", g("h8").date, g("h8").desc, g("l1").desc, g("l1").ib || "-", g("l2").desc].join("|"), n: S.tx.length } });
    eq(got.h1, "AROMA TLV|2026-11-11|Eating out|Aroma coffee|true|0", "sure match keeps the category, the old name goes to the note");
    eq(got.h2, "SHUFERSAL DEAL|Max 5678|groceries|1|Visa|groceries", "maybe match on another card");
    eq(got.cof, "CAFE CAFE|CAFE CAFE|0|0", "two coffees matched one to one");
    eq(got.h5, "ZARA|Max 5678|0", "same name on another card is sure");
    eq(got.left, "-|payback|-|2026-11-01|far|OLD IMPORT|-|CAFE X", "cash, income, 8 days apart and an old statement row left alone; an old typed row matched");
    eq(got.n, 13, "3 rows added");
    // Importing the same statement again changes nothing.
    const mid = await p.evaluate(() => JSON.stringify(S.tx));
    eq(await paste(p, "Max 5678", ST), "Added 0 purchases, skipped 9 already saved.", "second import");
    eq(await p.evaluate(() => JSON.stringify(S.tx)), mid, "rows unchanged by the second import");
    // The Recent page: two import groups, the maybe banner, badges and the skipped list.
    await p.click("#imprcn");
    eq(await p.isVisible("#p-rcn"), true, "Recent opens from the import message");
    eq(await p.locator("#rcnlist .rg").first().locator(".rsum").textContent(), "9 already saved", "latest import: all skipped");
    eq(await p.locator("#rcnlist .rg").nth(1).locator(".rsum").textContent(), "3 new5 merged1 maybe", "first import's summary");
    eq(await p.locator(".rban").textContent(), "⚠ 1 maybe match to check ›", "maybe banner");
    eq(await p.locator("#rcnlist .rg").nth(1).locator(".rr").count(), 9, "first import lists its 9 rows");
    eq(await p.locator("#rcnlist .rsk .rr").count(), 9, "skipped rows listed");
    // Maybe matches: confirm (and undo), then split again.
    await p.click('[data-rseg="mk"]');
    eq(await p.locator("#rcnlist .rr").count(), 1, "one maybe");
    eq(/Only the amount and date match\. Was groceries · 12 Nov · Visa · typed by you/.test(await p.locator("#rcnlist .rw").textContent()), true, "what it was");
    await p.click("[data-rok]");
    eq(await p.evaluate(() => S.tx.filter(t => t.mk).length), 0, "confirmed");
    await p.click("#undo");
    eq(await p.evaluate(() => S.tx.filter(t => t.mk).length), 1, "confirm undone");
    await p.click('[data-rseg="mk"]');
    await p.click("[data-run]");
    eq(await p.evaluate(() => { const h = S.tx.find(t => t.id == "h2"), n = S.tx.find(t => t.desc == "SHUFERSAL DEAL"); return [h.desc, h.card, h.solo, h.ib || "-", n && n.card, n && !!n.ib, S.tx.length].join("|") }), "groceries|Visa|1|-|Max 5678|true|14", "split again: both rows");
    eq(await paste(p, "Max 5678", ST), "Added 0 purchases, skipped 9 already saved.", "the split row is not matched again");
    // Manual merge: the statement row keeps its values, the typed one gives its category and name.
    await p.click('[data-p="rcn"]');
    const nid = await p.evaluate(() => S.tx.find(t => t.desc == "NEW PLACE").id);
    await p.click(`[data-rsel="${nid}"]`); await p.click('[data-rsel="h6"]');
    eq(await p.locator("#rcnsel span").textContent(), "2 selected", "selection bar");
    eq(await p.evaluate(() => { const r = document.getElementById("rcnsel").getBoundingClientRect(); return r.bottom <= innerHeight && r.top > 0 && getComputedStyle(document.getElementById("rcnsel")).position; }), "fixed", "selection bar stays on screen");
    await p.click("[data-rmerge]");
    eq(await p.evaluate(id => { const t = S.tx.find(t => t.id == id); return [t.desc, t.amt, t.card, t.cat, t.note, !!S.tx.find(t => t.id == "h6"), S.tx.length].join("|") }, nid), "NEW PLACE|99|Max 5678|Groceries|market|false|13", "merged by hand");
    await p.click(`[data-run="${nid}"]`);
    eq(await p.evaluate(() => [S.tx.find(t => t.id == "h6").desc, S.tx.filter(t => t.desc == "NEW PLACE").length, S.tx.length].join("|")), "market|1|14", "manual merge split again");
    // Delete ticked rows, then Undo.
    const fid = await p.evaluate(() => S.tx.find(t => t.desc == "FAR SHOP").id);
    await p.click(`[data-rsel="${fid}"]`); await p.click("[data-rdels]");
    eq(await p.evaluate(() => S.tx.some(t => t.desc == "FAR SHOP") + "|" + S.tx.length), "false|13", "deleted");
    await p.click("#undo");
    eq(await p.evaluate(() => S.tx.some(t => t.desc == "FAR SHOP")), true, "delete undone");
    // Undo import puts every merged row back exactly as it was.
    await p.evaluate(SEED);
    const before2 = await p.evaluate(() => JSON.stringify(S.tx.slice().sort((a, b) => a.id < b.id ? -1 : 1)));
    await paste(p, "Max 5678", ST); await p.click("#imprcn");
    await p.locator("[data-rundo]").first().click();
    eq(await p.evaluate(() => JSON.stringify(S.tx.slice().sort((a, b) => a.id < b.id ? -1 : 1))), before2, "undo import: rows as before");
    eq(await p.evaluate(() => S.imps.length), 0, "import gone from Recent");
    // A typed purchase in euro matches a statement row with the same euro amount; the rate follows the card's charge.
    eq(await p.evaluate(() => { S.tx = [{ id: "e1", at: Date.now(), how: "hand", time: "20:00", date: "2026-11-18", desc: "drinks", amt: 80, fx: { c: "EUR", a: 20, r: 4 }, card: "Max 5678", cat: "Eating out" }];
      const r = add([{ date: "2026-11-18", desc: "BAR ROMA", amt: 83.2, fx: { c: "EUR", a: 20 } }], "Max 5678", "ILS", "ix"); const t = S.tx[0];
      return [r.slice(0, 4).join(), S.tx.length, t.amt, t.fx.a, t.fx.r.toFixed(2)].join("|") }), "0,0,1,0|1|83.2|20|4.16", "euro purchase matched");
    // Phone rows get their own group.
    await p.evaluate(() => { inboxAdd([["r1", { amt: "9", desc: "kiosk" }]]); save(); render() });
    eq(await p.locator("#rcnlist .rgh b").allTextContents().then(x => x.includes("From the phone")), true, "phone group");
  });
  await test("a phone-added purchase merges with its statement row; phone items are read (amount, date, card, odd input)", async () => {
    const p = await open("?local=1");
    await paste(p, "Max 5678", "date,description,amount\n2026-11-02,Zara,300");
    await p.evaluate(() => { S.tx.push({ id: "pa1", date: ymd(), desc: "lunch with dan", amt: 62, card: "Max 5678", cat: "Other", auto: 1 }); save(); });
    eq(await p.evaluate(() => S.tx.filter(t => t.auto).length), 1, "phone item is marked");
    // Same amount, the day before, on another card with another name: merged as a maybe. A different amount is a new row.
    const y = await p.evaluate(() => dstr(new Date(Date.now() - 864e5)));
    const msg = await paste(p, "Visa", "date,description,amount\n" + y + ",CAFE NOIR TLV,62\n" + y + ",Kiosk,62.5");
    eq(/Added 1 purchase, 1 maybe match to check/.test(msg), true, "import message: " + msg);
    eq(await p.evaluate(() => { const t = S.tx.find(t => t.desc == "CAFE NOIR TLV"); return [t.mk, t.was && t.was.desc].join("|") }), "1|lunch with dan", "a maybe, remembering the phone row");
    eq(await p.evaluate(() => { const t = S.tx.find(t => t.desc == "CAFE NOIR TLV"); return [t.card, t.note, t.auto, S.tx.length].join("|") }), "Visa|lunch with dan||3", "merged row");
    eq(/skipped 2 already saved/.test(await paste(p, "Visa", "date,description,amount\n" + y + ",CAFE NOIR TLV,62\n" + y + ",Kiosk,62.5")), true, "second import skips both");
    // An old phone-added row (more than 2 days from the statement's date) is left alone.
    await p.evaluate(() => { S.tx.push({ id: "old", date: "2026-01-01", desc: "x", amt: 77, card: "Visa", cat: "Other", auto: 1 }); save() });
    await paste(p, "Visa", "date,description,amount\n2026-01-09,Far away,77");
    eq(await p.evaluate(() => S.tx.filter(t => t.amt == 77).length), 2, "no merge across 8 days");
    eq(await p.evaluate(() => [
      inboxRow("a", { text: "‏45.00 ₪ ב-Shufersal באמצעות Max ‎••5678" }),
      inboxRow("b", { amt: "1,234.5", desc: "Rent", date: "5/11/2026", card: "max 5678" }),
      inboxRow("c", { title: "Amazon", text: "$12.00 with Visa" }),
      inboxRow("d", { text: "hello" }),
      inboxRow("e", { amt: 5, desc: { x: 1 }, date: "9999-99-99x", card: "Brand new" }),
    ].map(t => [t.amt, t.date == ymd() ? "today" : t.date, t.card, t.note ? "note" : "", t.auto].join("|")).join(" ; ")),
      "45|today|Max 5678||1 ; 1234.5|2026-11-05|Max 5678||1 ; 0|today|Visa||1 ; 0|today|Visa|note|1 ; 0|today|Brand new||1", "phone items");
    // Currency of phone items: a notification naming euro is saved as euro; the quick-add amount uses "Buying in"; a shekel amount stays shekels.
    eq(await p.evaluate(() => { S.buy = "EUR"; const r = [inboxRow("c1", { title: "Bar", text: "€50.00 with Visa" }), inboxRow("c2", { title: "Taxi", text: "EUR 12,5 with Visa" }), inboxRow("c3", { amt: "30", desc: "Gelato" }), inboxRow("c4", { title: "Shop", text: "₪60.00 with Visa" }), inboxRow("c5", { amt: "7", cur: "USD", desc: "x" })].map(t => t.fx ? t.fx.c + t.fx.a : "ILS" + t.amt).join(" "); S.buy = "ILS"; return r }), "EUR50 EUR12.5 EUR30 ILS60 USD7", "phone items in euro");
    eq(await p.evaluate(() => [inboxAdd([["x1", { amt: "9" }], ["x1", { amt: "9" }]]).join(), inboxAdd([["x1", { amt: "9" }]]).length].join("|")), "in-x1|0", "an item is added once");
    // A notification with no amount ("preparing your receipt") adds nothing; a foreign one and a spoken one without a number stay.
    eq(await p.evaluate(() => inboxAdd([["n1", { title: "Google Wallet", text: "Preparing your receipt with Max ••5315" }], ["n2", { title: "Pret", text: "£12.50 with Max ••5315" }], ["n3", { say: "coffee at the station" }]]).join()), "in-n2,in-n3", "no-amount notification skipped");
    eq(await p.evaluate(() => S.tx.find(t => t.id == "in-n2").fx.c), "GBP", "pound notification kept");
    // The press time sent by the phone becomes the purchase's time (MacroDroid forms included); none or nonsense = no time.
    eq(await p.evaluate(() => { inboxAdd([["t1", { amt: "5", time: "{9}:{5}:{3}" }], ["t2", { amt: "5", time: "4:30 pm" }], ["t3", { amt: "5" }], ["t4", { amt: "5", time: "25:99" }]]);
      return ["t1", "t2", "t3", "t4"].map(k => S.tx.find(t => t.id == "in-" + k).time || "-").join() }), "09:05,16:30,-,-", "phone press time");
    // Google Wallet notification (title = merchant, text = "₪60.00 with max Total ••5315"): the amount, the merchant, the card by its name.
    eq(await p.evaluate(() => { S.tx.push({ id: "mx", date: "2026-01-01", desc: "q", amt: 1, card: "Max 9999", cat: "Other" }); const t = inboxRow("w", { title: "SLOMI", text: "₪60.00 with max Total ••5315" }); return [t.amt, t.desc, t.card, t.cat].join("|") }), "60|SLOMI|Max 5678|Other", "wallet notification");
    // The default card is used when nothing in the item names a card; the star button sets and clears it.
    eq(await p.evaluate(() => { S.defCard = "Visa"; const a = inboxRow("d1", { amt: 3, desc: "x" }).card; delete S.defCard; return a }), "Visa", "default card for the phone");
    await p.click("[data-p=crd]"); await p.locator("[data-def]").first().click();
    eq(await p.evaluate(() => S.defCard === CL[0]), true, "star sets the default card"); await p.locator("[data-def]").first().click();
    eq(await p.evaluate(() => S.defCard), undefined, "star again clears it");
    eq(await p.evaluate(() => [guess("שלומי שיער"), guess("Moshe Barber Shop"), guess("מספרה דנה"), guess("Chairs Ltd")].join("|")), "Health|Health|Health|Other", "care words go to Health");
  });
  await test("the card of a purchase is a dropdown of saved cards, with + New card", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Shufersal,400");
    await paste(p, "Max", "date,description,amount\n2026-11-04,Zara,100");
    const sel = 'tr:has([data-f="desc"][value="Shufersal"]) select[data-f="card"]';
    eq((await p.locator(sel + " option").allTextContents()).join("|"), "Max|Visa|＋ New card…", "options");
    await p.selectOption(sel, "Max");
    eq(await p.evaluate(() => S.tx.find(t => t.desc == "Shufersal").card), "Max", "picked a saved card");
    p.once("dialog", d => d.accept("Cash"));
    await p.selectOption(sel, "__new");
    eq(await p.evaluate(() => S.tx.find(t => t.desc == "Shufersal").card), "Cash", "new card typed");
    await p.click("[data-p=crd]"); await p.fill("#cname", "Diners"); await p.click("#cadd");
    eq((await p.locator(sel + " option").allTextContents()).includes("Diners"), true, "card added from the Cards panel shows in the dropdown");
  });
  await test("card totals are buttons that filter; one Sort dropdown and an arrow replace the column titles", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-11-04,Wolt,50");
    await paste(p, "Amex", "date,description,amount\n2026-11-05,Cinema,40");
    const first = () => p.locator("#rows [data-f=\"desc\"]").first().inputValue();
    eq(await p.locator("thead.vh").count(), 1, "column titles are only for screen readers");
    await p.locator(".cat.short").first().click(); await p.click('.big [data-card="Amex"]'); await p.click("#clearcat"); eq(await p.locator('.big [data-card="Amex"].on').count(), 1, "clearing the category keeps the card filter"); await p.click('.big [data-card="Amex"]');
    await p.click('.big [data-card="Amex"]'); eq(await rows(p), 1, "rows on Amex"); eq(await p.locator(".big [data-card]").count() > 1, true, "other cards still shown");
    await p.click('.big [data-card="Amex"]'); eq(await rows(p), 3, "tap again for all cards");
    eq(await first(), "Cinema", "newest first at the start");
    await p.evaluate(() => { S.tx.find(t => t.desc == "Cinema").time = "09:00"; S.tx.push({ id: "late", date: "2026-11-05", time: "21:30", desc: "Late", amt: 5, card: "Amex", cat: "Other" }, { id: "nt", date: "2026-11-05", desc: "NoTime", amt: 5, card: "Amex", cat: "Other" }); render() });
    eq(await p.locator("#rows [data-f=\"desc\"]").evaluateAll(e => e.slice(0, 3).map(x => x.value).join()), "Late,Cinema,NoTime", "same day: latest time first, no time last");
    await p.evaluate(() => { S.tx = S.tx.filter(t => !["late", "nt"].includes(t.id)); render() });
    await p.click("#sortd"); eq(await first(), "Zara", "arrow reverses (oldest first)");
    await p.selectOption("#sortf", "amt"); eq(await first(), "Zara", "amount, biggest first");
    await p.click("#sortd"); eq(await first(), "Cinema", "amount, smallest first");
    await p.reload(); eq(await p.inputValue("#sortf"), "amt", "sort kept after reload");
  });
  await test("own menus: dropdowns, the calendar with a month list, time wheels, + Add currency, and a bottom sheet on a phone", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Zara,300\n2026-11-04,Wolt,50");
    await p.click("#sortf"); await p.click('#pk .pkit:has-text("Amount")'); eq(await p.inputValue("#sortf"), "amt", "sort picked from the menu"); eq(await p.locator("#pk").count(), 0, "menu closes after a pick");
    await p.click("#sortf"); await p.keyboard.press("Escape"); eq(await p.locator("#pk").count(), 0, "Escape closes");
    await p.locator("#rows .dtb").first().click(); await p.click("#pk .pkmt"); await p.click('#pk [data-mo="9"]'); await p.click('#pk [data-d="2026-10-05"]'); await p.click("#pk [data-ok]");
    eq(await p.evaluate(() => S.tx.some(t => t.time)), false, "a date change alone adds no time");
    eq(await p.evaluate(() => S.tx.some(t => t.date == "2026-10-05")), true, "date picked from the calendar via the month list");
    eq(await p.evaluate(() => [...document.getElementById("buy").options].map(o => o.value).join()), "ILS,USD,__add", "two currencies to start");
    await p.selectOption("#month", "all"); const ccy = p.locator('#rows [data-f="ccy"]').first();
    await ccy.click(); await p.click('#pk .pkit:has-text("Add currency")'); await p.click('#pk [data-v="EUR"]');
    eq(await p.evaluate(() => JSON.stringify(S.curs)), '["ILS","USD","EUR"]', "EUR joins the list");
    eq(await p.locator('#rows [data-f="ccy"]').first().inputValue(), "EUR", "and is chosen on that purchase");
    await p.reload(); eq(await p.evaluate(() => [...document.getElementById("buy").options].map(o => o.value).join()), "ILS,USD,EUR,__add", "kept after reload");
    await p.locator("#rows select[data-id]").first().click(); await p.click('#pk .pkit:has-text("Split")');
    // The split part is drawn by a redraw queued just after the pick, so wait for it instead of counting at once (that failed ~1 run in 3).
    eq(await p.locator("#rows .sp").first().waitFor({ timeout: 3000 }).then(() => true, () => false), true, "Split… from the menu splits");
    await p.evaluate(() => sheetOpen()); await p.click("#shdt"); eq(await p.locator("#pk .pkcal").count(), 1, "calendar in the Add sheet"); await p.keyboard.press("Escape");
    eq(await p.locator("#pk").count(), 0, "Escape closes the calendar"); eq(await p.locator("#addsheet").isVisible(), true, "and leaves the Add sheet open"); await p.keyboard.press("Escape");
    await p.locator("#rows .dtb").first().click(); eq(await p.locator("#pk .pkcal").count() + await p.locator("#pk .pkwh").count(), 2, "one button opens the calendar with the time below");
    await p.evaluate(() => { const b = document.getElementById("pk"); b.querySelector("[data-k=h]").dispatchEvent(new Event("pointerdown")); b.querySelector("[data-k=h]").scrollTop = 9 * 40; b.querySelector("[data-k=m]").scrollTop = 15 * 40 }); await p.waitForTimeout(200); await p.click("#pk [data-ok]");
    eq(await p.evaluate(() => S.tx.some(t => t.time == "09:15")), true, "a time under the date, set with the wheels");
    eq(/09:15/.test(await p.locator("#rows .dtb").filter({ hasText: "09:15" }).first().textContent()), true, "the button shows the time under the date");
    await p.locator("#rows .dtb").filter({ hasText: "09:15" }).click(); await p.click("#pk [data-clr]"); eq(await p.evaluate(() => S.tx.some(t => t.time)), false, "Clear removes the time");
    await p.evaluate(() => sheetOpen()); eq(/^\d\d:\d\d$/.test(await p.inputValue("#shtime")), true, "the Add sheet starts at the current time");
    await p.fill("#shamt", "12"); await p.fill("#shdesc", "Coffee"); await p.click("#shsave"); eq(await p.evaluate(() => /^\d\d:\d\d$/.test(S.tx.find(t => t.desc == "Coffee").time)), true, "a new expense keeps its time");
    await p.evaluate(() => document.querySelector('[data-tab="wrk"]').click()); await p.click("text=Rate and rules");
    await p.click('input[data-wc="sf"]'); await p.evaluate(() => { document.querySelector("#pk [data-k=h]").scrollTop = 17 * 40 }); await p.waitForTimeout(200);
    await p.click("#pk [data-ok]"); eq(await p.evaluate(() => S.work.sf), "17:00", "Shabbat start set with the wheels");
    await p.evaluate(() => document.querySelector('[data-tab="home"]').click());
    await p.setViewportSize({ width: 375, height: 800 }); await p.locator("#sortf").scrollIntoViewIfNeeded(); await p.click("#sortf");
    eq(await p.locator("#pk.pksh").count(), 1, "a bottom sheet on a phone"); await p.click(".pkbg", { position: { x: 20, y: 20 } }); eq(await p.locator("#pk").count(), 0, "tapping outside closes it");
    await p.click("#sortf"); await p.goBack(); eq(await p.locator("#pk").count(), 0, "Back closes the sheet"); eq(await p.locator("#sortf").isVisible(), true, "and stays on the page");
  });
  await test("split a purchase across categories; #tags in notes filter and total", async () => {
    const p = await open("?local=1");
    await paste(p, "Visa", "date,description,amount\n2026-11-03,Shufersal,400\n2026-11-04,Zara,100");
    await total(p, "₪ 500");
    const row = 'tr:has([data-f="desc"][value="Shufersal"])', bar = c => `.bw[data-c="${c}"] .amt`;
    await p.locator(row + " select[data-id]").selectOption({ label: "Split…" });
    await p.locator(row + ' [data-sp][data-f="cat"]').selectOption("Health");
    await setField(p.locator(row + ' [data-sp][data-f="amt"]'), "150");
    await total(p, "₪ 500");
    await text(p, bar("Groceries"), "₪ 250"); await text(p, bar("Health"), "₪ 150");
    await text(p, row + " small.sr", "₪ 250 stays in Groceries");
    await setField(p.locator(row + ' [data-sp][data-f="amt"]'), "900");
    await text(p, bar("Health"), "₪ 400");
    await setField(p.locator(row + ' [data-sp][data-f="amt"]'), "150");
    await text(p, bar("Health"), "₪ 150");
    await p.click('.bw[data-c="Health"]'); eq(await rows(p), 1, "rows under Health"); await p.click("#clearcat");
    await p.reload(); await text(p, bar("Health"), "₪ 150"); await text(p, bar("Groceries"), "₪ 250"); await total(p, "₪ 500");
    // Half of the card counts: every part is halved, the total is the same as without a split.
    await p.click('[data-p="crd"]'); await p.selectOption('#cardrules select[data-f="rule"]', "50");
    await total(p, "₪ 250"); await text(p, bar("Health"), "₪ 75"); await text(p, bar("Groceries"), "₪ 125");
    await p.selectOption('#cardrules select[data-f="rule"]', "100"); await total(p, "₪ 500");
    // An amount edited to less than the split drops the split.
    await setField(p.locator(row + ' [data-tid][data-f="amt"]'), "100");
    await text(p, bar("Groceries"), "₪ 100"); eq(await p.locator(row + " .sp").count(), 0, "split parts after lowering the amount");
    await setField(p.locator(row + ' [data-f="note"]'), "#Trip food");
    await setField(p.locator('tr:has([data-f="desc"][value="Zara"]) [data-f="note"]'), "gift #trip #work");
    await text(p, '#tags [data-tag="trip"]', "₪ 200"); await text(p, '#tags [data-tag="work"]', "₪ 100");
    await p.click('#tags [data-tag="work"]'); await text(p, "#tagbar", "#work"); eq(await rows(p), 1, "a tag's view: only its rows"); await total(p, "₪ 100");
    await p.click('#tags [data-tag="work"]'); eq(await p.isVisible("#tagbar"), false, "tapped again: back to everything"); eq(await rows(p), 2, "rows with the tag view closed");
    await p.click("#repb"); await text(p, "#report", "By tag"); await text(p, "#report", "#trip");
  });
  await test("just after midnight in Israel a new purchase and a recurring bill get that day's date", async () => {
    // 00:30 on 11 July in Israel is still 10 July in UTC.
    const c = await browser.newContext({ locale: "en-US", timezoneId: "Asia/Jerusalem" }); ctxs.push(c);
    const p = await c.newPage(); watch(p); menuClicks(p);
    await p.clock.install({ time: new Date("2026-07-10T21:30:00Z") });
    await p.goto(URL + "?local=1");
    await p.click("#addp");
    eq(await p.locator('#rows [data-f="date"]').inputValue(), "2026-07-11", "new purchase date");
    await setField(p.locator('#rows [data-f="desc"]'), "Kiosk"); await setField(p.locator('#rows [data-f="amt"]'), "10");
    await p.click('[data-p="rec"]');
    await recOpen(p); await p.fill("#rdesc", "Gym"); await p.fill("#ramt", "200"); await p.fill("#rday", "11"); await p.click("#radd");
    eq(await p.locator('tr:has([data-f="desc"][value="Gym"]) [data-f="date"]').inputValue({ timeout: 5000 }), "2026-07-11", "recurring bill date");
    await total(p, "₪ 210");
  });
}

// Installable app. The service worker is off on localhost unless the address has ?sw=1.
async function pwa() {
  const A = mail("p");
  await test("installable: manifest, icons, and the app's files are saved by the service worker", async () => {
    const p = await open("?local=1&sw=1"); await controlled(p);
    const m = await p.evaluate(async () => { const h = document.querySelector('link[rel="manifest"]').href, j = await (await fetch(h)).json(); return { j, icons: await Promise.all(j.icons.map(async i => { const r = await fetch(new URL(i.src, h)); return r.status + " " + r.headers.get("content-type") })) } });
    eq(m.j.display, "standalone", "display"); eq(m.j.start_url, "./", "start_url");
    eq(m.icons.join(), "200 image/png,200 image/png,200 image/png", "icons");
    eq(m.j.icons.some(i => i.purpose == "maskable"), true, "maskable icon");
    const v = await p.evaluate(() => APPV), urls = await cached(p, "spend-" + v);
    for (const f of ["", "app.js?v=" + v, "cloud.js?v=" + v, "style.css?v=" + v, "vendor/xlsx.full.min.js", "vendor/firebase/firebase-app.js", "vendor/firebase/firebase-auth.js", "vendor/firebase/firebase-firestore.js", "icons/icon-192.png"]) eq(urls.includes(URL + f), true, "saved " + (f || "page"));
  });
  await test("the saved page opens at once; a new deploy arrives as the Reload notice (also for an app left open)", async () => {
    const p = await open("?local=1&sw=1"); await controlled(p);
    try {
      deploy("t2"); await p.reload();
      eq(await mark(p), "", "the saved page is shown first, not waiting for the network");
      await p.locator("#upd").waitFor({ timeout: 20000 });
      await Promise.all([p.waitForEvent("load"), p.click("#updgo")]);
      await p.waitForFunction(() => (document.querySelector('meta[name="deploy"]') || {}).content == "t2", null, { timeout: 20000 });
      eq(await p.evaluate(() => APPV), "t2", "page version");
      await p.waitForFunction(async () => { const k = await caches.keys(); return k.includes("spend-t2") && k.filter(x => x != "spend-rt-1").length == 1 }, null, { timeout: 20000 });
      eq(await p.locator("#upd").isVisible(), false, "no notice when the page is already new");
      deploy("t3"); await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
      await p.locator("#upd").waitFor({ timeout: 20000 });
      eq(await mark(p), "t2", "page before pressing Reload");
      await Promise.all([p.waitForEvent("load"), p.click("#updgo")]);
      await p.waitForFunction(() => (document.querySelector('meta[name="deploy"]') || {}).content == "t3", null, { timeout: 20000 });
      eq(await p.locator("#upd").isVisible(), false, "notice gone after reload");
    } finally { site.over = {} }
  });
  await test("opens offline with the saved data; an offline edit syncs after reconnecting", async () => {
    const p = await open("?sw=1"); await signUp(p, A);
    await p.click("#sample"); await p.selectOption("#month", "all"); await total(p, "₪ 3,325"); await saved(p); await controlled(p);
    const c = p.context();
    try {
      site.down = true; await c.setOffline(true);
      await p.reload(); await p.locator("#app").waitFor({ timeout: 20000 }); await p.selectOption("#month", "all");
      await total(p, "₪ 3,325"); eq(await rows(p), 17, "purchases offline");
      await p.click('tr:has(input[value="Booking.com Hotel"]) [data-del]');
      await total(p, "₪ 2,635");
      await p.waitForFunction(() => /^Offline/.test(document.getElementById("sync").textContent), null, { timeout: 10000 });
    } finally { site.down = false; await c.setOffline(false) }
    await saved(p);
    const d2 = await open(); await signIn(d2, A); await d2.selectOption("#month", "all"); await total(d2, "₪ 2,635");
    await delAccount(d2);
  });
  await test("without ?sw=1 localhost removes the service worker (so edits always show while developing)", async () => {
    const p = await open("?local=1&sw=1"); await controlled(p);
    await p.goto(URL + "?local=1");
    await p.waitForFunction(async () => !(await navigator.serviceWorker.getRegistrations()).length, null, { timeout: 10000 });
  });
}

let code = 1;
try {
  await new Promise(r => server.listen(PORT, r));
  browser = await chromium.launch({ channel: process.env.BROWSER || "msedge", headless: !process.env.HEADED })
    .catch(() => chromium.launch({ channel: "chrome", headless: !process.env.HEADED }));
  if (!ONLY || ONLY == "local") await local();
  if (ONLY != "local") {
    await startEmu();
    await fetch(`http://127.0.0.1:8080/v1/projects/demo-spend/databases/(default)/documents/invites/${CODE}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: '{"fields":{}}' });
    if (ONLY != "pwa") await smoke();
    if (ONLY != "smoke") await pwa();
  }
  console.log(`\n${count - fails < 0 ? 0 : count} tests, failures: ${fails}`);
  code = fails ? 1 : 0;
} catch (e) { console.log("Could not run the tests: " + (e.stack || e)) }
finally {
  for (const c of ctxs) await c.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  server.close(); stopEmu();
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(code);
}
