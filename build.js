import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = __dirname;
const distDir = path.resolve(rootDir, 'dist');
const publicDir = path.resolve(rootDir, 'public');

console.log('Post-processing production bundle for Vercel / Static hosting...');

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    for (const file of fs.readdirSync(src)) {
      copyRecursive(path.join(src, file), path.join(dest, file));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

// 1. Copy public/assets to dist/assets (if exists)
const assetsDir = path.resolve(publicDir, 'assets');
if (fs.existsSync(assetsDir)) {
  copyRecursive(assetsDir, path.resolve(distDir, 'assets'));
  console.log('✓ Copied public/assets to dist/assets');
}

// 2. Copy public/storage to dist/storage
const storageDir = path.resolve(publicDir, 'storage');
if (fs.existsSync(storageDir)) {
  copyRecursive(storageDir, path.resolve(distDir, 'storage'));
  console.log('✓ Copied public/storage to dist/storage');
}

// 3. Copy other root public files (favicon.ico, robots.txt, etc.)
for (const item of fs.readdirSync(publicDir)) {
  if (['build', 'assets', 'storage', 'index.php'].includes(item)) continue;
  const itemPath = path.resolve(publicDir, item);
  const stat = fs.statSync(itemPath);
  if (stat.isFile()) {
    fs.copyFileSync(itemPath, path.resolve(distDir, item));
  }
}

console.log('✓ Dist post-processing successfully completed.');
