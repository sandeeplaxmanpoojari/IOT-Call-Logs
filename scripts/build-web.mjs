// Builds the app's web page into dist/ for packaging:
//  1. puts the Firebase Web API key in (from the FIREBASE_API_KEY environment variable)
//  2. scrambles the JavaScript so the app's code is hard to read or copy
// Usage: node scripts/build-web.mjs [--require-key] [--no-obfuscate]
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import JavaScriptObfuscator from 'javascript-obfuscator';

const args = new Set(process.argv.slice(2));
const key = (process.env.FIREBASE_API_KEY || '').trim();
if (args.has('--require-key') && !key) {
  console.error('::error::FIREBASE_API_KEY is not set. Add it under GitHub › Settings › Secrets and variables › Actions.');
  process.exit(1);
}
if (key && !/^[A-Za-z0-9_\-]{20,}$/.test(key)) {
  console.error('::error::FIREBASE_API_KEY does not look like a Firebase Web API key (it normally starts with "AIza").');
  process.exit(1);
}

let html = readFileSync('www/index.html', 'utf8');
if (key) html = html.replace('"__FIREBASE_API_KEY__"', JSON.stringify(key));

if (!args.has('--no-obfuscate')) {
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (_m, code) => {
    const out = JavaScriptObfuscator.obfuscate(code, {
      target: 'browser',
      compact: true,
      renameGlobals: false,          // page buttons call functions by name
      identifierNamesGenerator: 'hexadecimal',
      stringArray: true,
      stringArrayThreshold: 0.8,
      stringArrayEncoding: ['base64'],
      stringArrayRotate: true,
      stringArrayShuffle: true,
      splitStrings: false,
      controlFlowFlattening: false,  // keeps the app fast on older phones
      deadCodeInjection: false,
      selfDefending: false,
      unicodeEscapeSequence: false,
    }).getObfuscatedCode();
    return '<script>' + out.replace(/<\/script/gi, '<\\/script') + '</script>';
  });
}

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
for (const extra of ['www/favicon.ico']) if (existsSync(extra)) cpSync(extra, 'dist/' + extra.slice(4));
console.log('Built dist/index.html' + (key ? ' (Firebase key added)' : ' (no Firebase key — set FIREBASE_API_KEY)') + (args.has('--no-obfuscate') ? '' : ', code scrambled'));
