const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/Deepak/.gemini/antigravity/brain/c3d277e7-fd74-48c3-bd47-79ece9717987';
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9259;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

function sendCDP(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      const resp = JSON.parse(event.data);
      if (resp.id === id) {
        ws.removeEventListener('message', handler);
        if (resp.error) reject(resp.error);
        else resolve(resp.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function capture(ws, filename) {
  const result = await sendCDP(ws, 'Page.captureScreenshot', { format: 'png' });
  const buffer = Buffer.from(result.data, 'base64');
  const targetPath = path.join(ARTIFACT_DIR, filename);
  fs.writeFileSync(targetPath, buffer);
  console.log(`Saved screenshot: ${filename}`);
}

async function evalInPage(ws, expression) {
  const res = await sendCDP(ws, 'Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return res.result ? res.result.value : null;
}

async function run() {
  console.log('Launching Chrome on port', PORT);
  const chromeProcess = spawn(
    CHROME_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      '--headless=new',
      '--disable-gpu',
      '--window-size=1440,900',
      '--no-first-run',
      '--no-default-browser-check',
      'http://localhost:3000',
    ],
    { stdio: 'ignore' }
  );

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      await sleep(500);
      try {
        const list = await getJson(`http://127.0.0.1:${PORT}/json/list`);
        if (list && list.length > 0 && list[0].webSocketDebuggerUrl) {
          wsUrl = list[0].webSocketDebuggerUrl;
          break;
        }
      } catch (e) { }
    }

    if (!wsUrl) throw new Error('Could not connect to Chrome DevTools Protocol');
    console.log('Connected to CDP at:', wsUrl);

    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', reject);
    });

    await sendCDP(ws, 'Page.enable');
    await sendCDP(ws, 'DOM.enable');

    console.log('Waiting for page initial render...');
    await sleep(2500);

    // 1. Fresh page load at top (Y = 0)
    console.log('Step 1: Fresh page load hanging frame at top (Y = 0)');
    await evalInPage(ws, 'window.scrollTo(0, 0);');
    await sleep(800);
    await capture(ws, 'pehle_01_fresh_load_hanging_frame.png');

    // 2. Initial scroll down (Y = 250): Hanging frame expanding towards screen edges
    console.log('Step 2: Scroll Y = 250, hanging frame expanding, headline dissolving');
    await evalInPage(ws, 'window.scrollTo(0, 250);');
    await sleep(800);
    await capture(ws, 'pehle_02_expanding_towards_screen_edges.png');

    // 3. Scroll Y = 600: Hanging frame covers pure screen and products are visible in full-screen gallery ("pehle wala")
    console.log('Step 3: Scroll Y = 600, frame covers pure screen with products ("pehle wala")');
    await evalInPage(ws, 'window.scrollTo(0, 600);');
    await sleep(800);
    await capture(ws, 'pehle_03_covers_screen_with_products.png');

    // 4. Scroll Y = 1300: Scrolling through products in full-screen gallery
    console.log('Step 4: Scroll Y = 1300, browsing products runway in full screen');
    await evalInPage(ws, 'window.scrollTo(0, 1300);');
    await sleep(800);
    await capture(ws, 'pehle_04_browsing_products_fullscreen.png');

    // 5. Reverse scroll back up (Y = 500):
    console.log('Step 5: Reverse scroll back up (Y = 500) -> Dual mode separate sections');
    await evalInPage(ws, 'window.scrollTo(0, 500);');
    await sleep(800);
    await capture(ws, 'pehle_05_reverse_scroll_boundary.png');

    // 6. Reverse scroll back to top of Section 1 (Y = 0):
    console.log('Step 6: Reverse scroll back to top of Section 1 (Y = 0)');
    await evalInPage(ws, 'window.scrollTo(0, 0);');
    await sleep(800);
    await capture(ws, 'pehle_06_back_to_top_hanging_frame.png');

    console.log('All verification captures completed successfully!');
    ws.close();
  } finally {
    try {
      chromeProcess.kill();
    } catch (e) { }
  }
}

run().catch((err) => {
  console.error('Error during test execution:', err);
  process.exit(1);
});
