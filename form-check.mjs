// Offline check of the quote form and header. Every request that is not to the local copy is answered here or blocked.
import { chromium } from "playwright";
const BASE = "http://127.0.0.1:8917/", FORM = /vision\.leadrai\.com\/api\/forms\/[a-f0-9]+$/;
const browser = await chromium.launch();
let bad = 0, n = 0;
const t = (label, ok) => { n++; if (!ok) { bad++; console.log("FAIL", label); } };
async function open(answer, path = "", width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  const sent = [];
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith(BASE)) return route.continue();
    if (FORM.test(u)) { sent.push(route.request().postDataJSON()); return answer(route); }
    return route.abort();
  });
  await page.goto(BASE + path, { waitUntil: "load" });
  return { page, sent };
}
const reply = (status, body, type = "application/json") => (r) => r.fulfill({ status, body, contentType: type, headers: { "access-control-allow-origin": "*" } });
const OK = reply(200, '{"ok":true}');
const fill = async (page, name, phone, email) => { await page.fill("#name", name); await page.fill("#phone", phone); await page.fill("#email", email); await page.fill("#message", "Line one\nLine two"); };
const thanks = (page) => page.locator("#formStatus").isVisible();
const press = async (page) => { await page.click("#submitBtn"); await page.waitForTimeout(250); };

for (const [name, phone, email, send] of [
  ["Pat Doe", "801-555-0142", "", 1], ["Pat Doe", "+1 (801) 555-0142", "", 1], ["Pat Doe", "801 555 0142 ext. 12", "", 1],
  ["José", "", "jose@example.com", 1], ["Pat", "+52 55 1234 5678", "", 1],
  ["   ", "8015550142", "", 0], ["--", "8015550142", "", 0], ["Pat", "", "", 0], ["Pat", "call me", "", 0], ["Pat", "555-0142", "", 0],
  ["Pat", "555-0142 ext 1234", "", 0], ["Pat", "801-555-0142 385-555-0199", "", 0], ["Pat", "0000000000", "", 0],
  ["Pat", "", "pat@", 0], ["Pat", "", "@example.com", 0], ["Pat", "555", "pat@example.com", 0],
]) {
  const { page, sent } = await open(OK);
  await fill(page, name, phone, email); await press(page);
  t(`${JSON.stringify([name, phone, email])} ${send ? "is sent" : "is stopped"}`, sent.length === send && (await thanks(page)) === !!send);
  if (!send) t(`${JSON.stringify([name, phone, email])} shows why`, await page.locator("#formError").isVisible());
  await page.close();
}
for (const [label, answer] of [
  ["503 with ok true", reply(503, '{"ok":true}')], ["ok is 1", reply(200, '{"ok":1}')], ['ok is "false"', reply(200, '{"ok":"false"}')],
  ["empty 200", reply(200, "")], ["unreadable 200", reply(200, "<html>", "text/html")], ["400", reply(400, '{"ok":false}')], ["offline", (r) => r.abort()],
]) {
  const { page } = await open(answer);
  await fill(page, "Pat Doe", "8015550142", ""); await press(page);
  t(`${label}: error shown, answers kept, can retry`, !(await thanks(page)) && await page.locator("#formError").isVisible() &&
    await page.inputValue("#phone") === "8015550142" && await page.inputValue("#message") === "Line one\nLine two" &&
    await page.isEnabled("#phone") && await page.isEnabled("#submitBtn"));
  await page.close();
}
{
  let go; const { page, sent } = await open((r) => { go = () => OK(r); });
  await fill(page, "Pat Doe", "8015550142", ""); await press(page);
  await page.evaluate(() => document.getElementById("quoteForm").dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })));
  await page.waitForTimeout(100);
  t("two presses send once", sent.length === 1); t("fields locked while sending", await page.isDisabled("#phone"));
  go(); await page.waitForTimeout(250); t("thanks only after it is saved", await thanks(page));
  const p = sent[0]; t("all answers sent", p.name === "Pat Doe" && p.phone === "8015550142" && /Line two/.test(p.Message) && p._form === "Quote request" && !!p._page);
  await page.close();
}
{ const { page } = await open(OK, "?submitted=1"); t("a link alone never shows thanks", !(await thanks(page)) && await page.locator("#quoteForm").isVisible()); await page.close(); }
for (const w of [320, 360, 390, 768, 1366]) {
  const { page } = await open(OK, "", w);
  const m = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, r: document.querySelector(".site-header .btn").getBoundingClientRect().right }));
  t(`nothing runs off a ${w} px screen (${m.s}, button ends ${Math.round(m.r)})`, m.s <= w && m.r <= w); await page.close();
}
console.log(`${n - bad} passed, ${bad} failed`); await browser.close(); process.exit(bad ? 1 : 0);
