import * as fs from "fs";
import type { Browser } from "puppeteer-core";

export interface ChromiumPdfResult {
  buffer: Buffer;
  engine: "gotenberg-24p" | "chromium-24p";
  durationMs: number;
  byteLength: number;
}

const LOCAL_CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH || "",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

function findLocalChrome(): string | undefined {
  for (const p of LOCAL_CHROME_CANDIDATES) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      // ignore fs access check errors
    }
  }
  return undefined;
}

/**
 * Renders any 24-page A4 print-ready HTML dossier directly into an archival PDF Buffer.
 * Supports:
 * 1) Optional Gotenberg microservice (`process.env.GOTENBERG_URL`)
 * 2) Serverless `@sparticuz/chromium` + `puppeteer-core` on Linux/Vercel
 * 3) Local Google Chrome in development
 */
export async function renderHtmlToPdfBuffer(html: string): Promise<ChromiumPdfResult> {
  const start = Date.now();

  // 1. Optional external Gotenberg HTML-to-PDF worker
  const gotenbergUrl = process.env.GOTENBERG_URL?.trim();
  if (gotenbergUrl) {
    const endpoint = `${gotenbergUrl.replace(/\/+$/, "")}/forms/chromium/convert/html`;
    const form = new FormData();
    form.append("files", new Blob([html], { type: "text/html;charset=utf-8" }), "index.html");
    form.append("preferCssPageSize", "true");
    form.append("printBackground", "true");
    form.append("marginTop", "0");
    form.append("marginBottom", "0");
    form.append("marginLeft", "0");
    form.append("marginRight", "0");

    const res = await fetch(endpoint, { method: "POST", body: form });
    if (!res.ok) {
      throw new Error(`Gotenberg PDF failed (${res.status}): ${await res.text().catch(() => "")}`);
    }
    const arr = await res.arrayBuffer();
    const buffer = Buffer.from(arr);
    return {
      buffer,
      engine: "gotenberg-24p",
      durationMs: Date.now() - start,
      byteLength: buffer.length,
    };
  }

  // 2. Serverless Chromium or local Chrome via puppeteer-core
  const puppeteer = (await import("puppeteer-core")).default;
  let browser: Browser | null = null;

  try {
    const isServerlessLinux =
      Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) ||
      process.platform === "linux";

    if (isServerlessLinux) {
      const chromium = (await import("@sparticuz/chromium")).default;
      let executablePath: string | undefined;
      try {
        executablePath = await chromium.executablePath();
      } catch {
        const packUrl = process.env.CHROMIUM_PACK_URL?.trim();
        if (packUrl) {
          const chromiumMin = (await import("@sparticuz/chromium-min")).default;
          executablePath = await chromiumMin.executablePath(packUrl);
        } else {
          executablePath = findLocalChrome();
        }
      }

      if (!executablePath) {
        throw new Error("Serverless Chromium executablePath unavailable");
      }

      browser = await puppeteer.launch({
        args: chromium.args,
        executablePath,
        headless: true,
      });
    } else {
      const localExec = findLocalChrome();
      if (!localExec) {
        throw new Error("No local Chrome/Chromium executable found");
      }
      browser = await puppeteer.launch({
        executablePath: localExec,
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
    }

    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });
    try {
      await page.setContent(html, { waitUntil: "load", timeout: 12_000 });
      await page.waitForNetworkIdle({ idleTime: 250, timeout: 6_000 }).catch(() => {});
    } catch {
      // Proceed cleanly even if an external font CDN stalls past 12s
    }
    // Ensure @media print strips any interactive toolbar if included
    await page.addStyleTag({
      content: "@media print { .astrolife-print-bar { display: none !important; } }",
    });
    // Bounded wait for loaded Google Fonts (Devanagari/Cinzel/Cormorant/Symbols)
    await page.evaluate(
      () => Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 4000))])
    );
    await new Promise((resolve) => setTimeout(resolve, 200));

    const uint8 = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    const buffer = Buffer.from(uint8);
    return {
      buffer,
      engine: "chromium-24p",
      durationMs: Date.now() - start,
      byteLength: buffer.length,
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
