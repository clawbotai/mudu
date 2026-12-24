import { copyFile, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

const SITE_URL = 'https://mudu.imondo.cn/';

const ROOT_FILES = ['index.html', 'styles.css', 'taste.html', 'taste.js', 'TASTE.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md'];

const RUNTIME_DIRS = [
  { name: 'js', extensions: ['.js'] },
  { name: 'data', extensions: ['.json'] },
  { name: 'assets', extensions: ['.jpg', '.jpeg', '.webp'] },
];

function attribute(tag, name) {
  const marker = ` ${name}="`;
  const start = tag.indexOf(marker);
  if (start === -1) {
    return null;
  }
  const end = tag.indexOf('"', start + marker.length);
  return end < 0 ? null : tag.slice(start + marker.length, end);
}

function findTag(html, tagName, key, value) {
  const tags = html.match(new RegExp(`<${tagName}\\b[^>]*>`, 'g')) ?? [];
  return tags.find((tag) => attribute(tag, key) === value) ?? null;
}

async function assertNotSymlink(target) {
  const info = await lstat(target);
  if (info.isSymbolicLink()) {
    throw new Error(`${target} 是符号链接；构建拒绝符号链接`);
  }
}

async function checkSiteUrl() {
  const fromEnvironment = process.env.SITE_URL;
  if (fromEnvironment !== undefined && fromEnvironment !== SITE_URL) {
    throw new Error(`SITE_URL 应与 ${SITE_URL} 一致`);
  }
  const html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  const canonical = attribute(findTag(html, 'link', 'rel', 'canonical') ?? '', 'href');
  const ogUrl = attribute(findTag(html, 'meta', 'property', 'og:url') ?? '', 'content');
  for (const [label, declared] of [['canonical', canonical], ['og:url', ogUrl]]) {
    if (declared !== SITE_URL) {
      throw new Error(`index.html 的 ${label} 应与 ${SITE_URL} 一致`);
    }
  }
}

async function copyTree(sourceDir, targetDir, extensions) {
  await assertNotSymlink(sourceDir);
  const entries = await readdir(sourceDir, { withFileTypes: true });
  await mkdir(targetDir, { recursive: true });
  let copied = 0;
  for (const entry of entries) {
    const source = path.join(sourceDir, entry.name);
    const target = path.join(targetDir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`${source} 是符号链接；构建拒绝符号链接`);
    }
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory()) {
      copied += await copyTree(source, target, extensions);
    } else if (entry.isFile()) {
      if (!extensions.includes(path.extname(entry.name).toLowerCase())) {
        throw new Error(`${source} 不是 ${extensions.join(' 或 ')}；请删除它或扩展 RUNTIME_DIRS`);
      }
      await copyFile(source, target);
      copied += 1;
    } else {
      throw new Error(`${source} 不是常规文件或目录`);
    }
  }
  return copied;
}

async function main() {
  for (const name of ROOT_FILES) {
    if (!(await lstat(path.join(ROOT, name))).isFile()) {
      throw new Error(`构建需要常规文件 ${name}`);
    }
  }
  await checkSiteUrl();

  const previous = await lstat(DIST).catch((error) => {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  });
  if (previous?.isSymbolicLink()) {
    throw new Error(`${DIST} 是符号链接；构建拒绝符号链接`);
  }
  const staging = await mkdtemp(path.join(ROOT, '.dist-'));
  let files = 0;
  try {
    for (const name of ROOT_FILES) {
      await copyFile(path.join(ROOT, name), path.join(staging, name));
      files += 1;
    }
    for (const { name, extensions } of RUNTIME_DIRS) {
      files += await copyTree(path.join(ROOT, name), path.join(staging, name), extensions);
    }
    await rm(DIST, { recursive: true, force: true });
    await rename(staging, DIST);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  console.log(`已将 ${files} 个文件构建到 dist/`);
}

main().catch((error) => {
  console.error(`构建失败：${error.message}`);
  process.exitCode = 1;
});
