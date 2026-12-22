import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist', 'safemeds');
const DIST_SERVER_DIR = path.join(DIST_DIR, 'server');

function copyDirRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function buildApp() {
  const angularJsonPath = path.join(ROOT_DIR, 'angular.json');
  const angularConfig = JSON.parse(fs.readFileSync(angularJsonPath, 'utf-8'));

  const cliConfig = structuredClone(angularConfig);
  if (cliConfig?.projects?.safemeds?.architect?.build?.options) {
    delete cliConfig.projects.safemeds.architect.build.options.outputMode;
  }

  fs.writeFileSync(angularJsonPath, JSON.stringify(cliConfig, null, 2) + '\n', 'utf-8');

  let buildStatus = 0;
  try {
    const ngBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'ng');
    const res = spawnSync(ngBin, ['build'], {
      cwd: ROOT_DIR,
      stdio: 'inherit'
    });
    buildStatus = res.status ?? 1;
  } finally {
    if (angularConfig?.projects?.safemeds?.architect?.build?.options) {
      angularConfig.projects.safemeds.architect.build.options.outputMode = 'server';
    }
    fs.writeFileSync(angularJsonPath, JSON.stringify(angularConfig, null, 2) + '\n', 'utf-8');
  }

  if (buildStatus !== 0) {
    process.exit(buildStatus);
  }

  fs.mkdirSync(DIST_SERVER_DIR, { recursive: true });
  copyDirRecursive(path.join(ROOT_DIR, 'server'), DIST_SERVER_DIR);
  copyDirRecursive(path.join(ROOT_DIR, 'public'), path.join(DIST_DIR, 'public'));

  for (const rootFile of ['server.ts', 'metadata.json', '.env.example']) {
    const srcFile = path.join(ROOT_DIR, rootFile);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(DIST_DIR, rootFile));
    }
  }

  const serverMjsContent = `import { startSafeMedsServer, resolvePortAndHost } from './index.js';

const { port, host } = resolvePortAndHost();
startSafeMedsServer(port, host);
`;
  fs.writeFileSync(path.join(DIST_SERVER_DIR, 'server.mjs'), serverMjsContent, 'utf-8');
}

buildApp();
