import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(pathToFileURL(process.cwd() + "/thumb.html").href); await p.waitForTimeout(600);
await p.screenshot({ path: "Kavach-1930_YouTube_Thumbnail.png" }); await b.close(); console.log("ok");
