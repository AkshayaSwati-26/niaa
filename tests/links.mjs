const base = process.env.LINKS_BASE_URL || "http://127.0.0.1:3000";
const routes = ["/", "/shop", "/product/peacock-aari-preview", "/bridal", "/story", "/cart", "/checkout", "/account", "/track", "/wishlist", "/policies", "/book"];
const errors = [];
const queue = [...routes];
const visited = new Set();
while (queue.length && visited.size < 100) {
  const route = queue.shift();
  if (visited.has(route)) continue;
  visited.add(route);
  let response;
  try { response = await fetch(new URL(route, base), { signal: AbortSignal.timeout(5000) }); }
  catch (error) { errors.push(`${route}: server unavailable (${error.message})`); continue; }
  if (response.status >= 400) errors.push(`${route}: HTTP ${response.status}`);
  const html = await response.text();
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  for (const match of html.matchAll(/\bhref="([^"]*)"/g)) {
    const href = match[1].replaceAll("&amp;", "&");
    if (href === "#") errors.push(`${route}: placeholder href="#"`);
    if (href.startsWith("#") && href.length > 1 && !ids.has(decodeURIComponent(href.slice(1)))) errors.push(`${route}: missing anchor ${href}`);
    try {
      const target = new URL(href, new URL(route, base));
      if (target.origin !== new URL(base).origin || target.pathname.startsWith("/api/")) continue;
      if (target.pathname === new URL(route, base).pathname && !target.search) continue;
      const next = target.pathname + target.search;
      if (!visited.has(next)) queue.push(next);
    } catch {}
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exitCode = 1; }
else console.log(`Checked ${visited.size} routes and their server-rendered internal links and anchors.`);
