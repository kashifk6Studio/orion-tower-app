// Content-Security-Policy for index.html: only the app's own scripts may run, listed by their SHA-256.
// After changing a script in index.html run: npm run csp (npm test fails if you forget).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const FILE = path.join(__dirname, "..", "index.html");
const META = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(">)/;

function policy(html) {
  const text = html.replace(/\r\n/g, "\n");
  const hashes = [...text.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(m => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
  return [
    "default-src 'none'",
    `script-src ${hashes.join(" ")}`,
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "media-src blob:",
    "connect-src 'self' data: blob: https://script.google.com https://script.googleusercontent.com",
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join("; ");
}

const current = html => html.match(META)[2];

if (require.main === module && process.argv.includes("--write")) {
  const html = fs.readFileSync(FILE, "utf8");
  fs.writeFileSync(FILE, html.replace(META, (_, a, __, c) => a + policy(html) + c));
  console.log("Content-Security-Policy updated.");
}

module.exports = { policy, current };
