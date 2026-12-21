// Open the site directly from Finder, even when a local server is unavailable.
const fs = require('node:fs');
const path = require('node:path');
const { enhance, publicFiles } = require('./build.cjs');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'Preview');
const now = new Date();
fs.mkdirSync(output, { recursive: true });

for (const file of publicFiles) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const html = enhance(source, file, now)
    // Omit tracking and online checkout, keeping local UI scripts and JSON-LD.
    .replace(/<script>[\s\S]*?<\/script>/g, '')
    .replace(/<script\b[^>]*\bsrc="(?:https?:\/\/|\/_vercel\/|assets\/js\/(?:google-|donate\.js))[^"]*"[^>]*><\/script>/g, '')
    .replace(/<link rel="manifest"[^>]*>/g, '')
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow">')
    .replace(/href="\/(#[^"]*)?"/g, 'href="index.html$1"')
    .replace(/href="\/(favicon\.[^"]+)"/g, 'href="../$1"')
    .replace(/([" ,])\/?assets\//g, '$1../assets/')
    .replace('href="/api/donate" data-donation-link', 'aria-disabled="true" title="Doneren is uitgeschakeld in dit voorbeeld"')
    .replace('action="/api/contact" method="post" data-contact-form', 'onsubmit="return false"')
    .replace('We controleren je betaling en bevestigen je tickets.', 'In dit voorbeeld worden geen betalingen verwerkt.')
    .replace('Het formulier wordt geladen…', 'In dit voorbeeld kun je geen bericht versturen.');
  fs.writeFileSync(path.join(output, file), html);
}
