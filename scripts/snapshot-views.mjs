// Gera PNGs das views a partir do site estático (dist/) para uso nos Markdown do repositório.
// Uso: npm run c4:build && npm run c4:snapshots
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE = '/payin-architecture';
const PORT = 4789;
const dist = path.resolve('dist');
const out = path.resolve('docs/images/c4');
const views = ['index', 'payinContainers', 'orchestratorComponents', 'engineeringPlatform', 'observability', 'businessInsights', 'pixChargeFlow', 'cardFallbackFlow', 'eventSourcingFlow', 'businessMetricsFlow', 'deliveryFlow', 'localEnvironment', 'devNamespace'];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(BASE, '');
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const file = path.join(dist, p);
  if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
fs.mkdirSync(out, { recursive: true });
for (const view of views) {
  await page.goto(`http://localhost:${PORT}${BASE}/#/view/${view}/`);
  await page.waitForTimeout(3500);
  // esconde a barra de navegação e os controles de zoom
  await page.addStyleTag({ content: '.likec4-navigation-panel__root, .react-flow__panel, .react-flow__controls, .react-flow__attribution { display: none !important; }' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, `${view}.png`) });
  console.log(`✔ ${view}`);
}
await browser.close();
server.close();
