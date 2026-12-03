// Prints the WebGL renderer Remotion's Chrome uses for each --gl mode. Run from studio\: node ..\work\vending-machine\gpu_probe.js [angle vulkan swangle]
const path = require('path');
const DIST = path.join(process.cwd(), 'node_modules', '@remotion', 'renderer', 'dist');
const {getPageAndCleanupFn} = require(path.join(DIST, 'get-browser-instance.js'));
const {puppeteerEvaluateWithCatch} = require(path.join(DIST, 'puppeteer-evaluate.js'));
const modes = process.argv.slice(2).length ? process.argv.slice(2) : ['angle', 'vulkan', 'swangle'];
(async () => {
  for (const m of modes) {
    const gl = m === 'default' ? null : m;
    try {
      const {page, cleanupPage} = await getPageAndCleanupFn({
        passedInInstance: undefined, browserExecutable: null, chromiumOptions: {gl}, forceDeviceScaleFactor: undefined,
        indent: false, logLevel: 'error', onBrowserDownload: () => ({onProgress: () => {}, version: null}),
        chromeMode: 'headless-shell', pageIndex: 0, onBrowserLog: null, onLog: () => {},
      });
      await page.goto({url: 'about:blank', timeout: 12000});
      const {value} = await puppeteerEvaluateWithCatch({
        pageFunction: () => {
          const c = document.createElement('canvas');
          const g = c.getContext('webgl2') || c.getContext('webgl');
          if (!g) return 'NO WEBGL';
          const e = g.getExtension('WEBGL_debug_renderer_info');
          return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
        },
        frame: null, args: [], page, timeoutInMilliseconds: 12000,
      });
      const soft = /swiftshader|llvmpipe|software|basic render/i.test(String(value));
      console.log(`gl=${m.padEnd(8)} ${soft ? 'CPU (software)' : 'GPU'}  ${value}`);
      await cleanupPage();
    } catch (err) {
      console.log(`gl=${m.padEnd(8)} FAILED  ${String(err.message || err).split('\n')[0]}`);
    }
  }
  process.exit(0);
})();
