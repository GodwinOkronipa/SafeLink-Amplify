import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import {
  BUSINESS_PLANS,
  GHANA_CSA_CHANNELS,
  getSafetyAcademyCurriculum,
  safeLinkStore
} from './safelink-store.js';
import {
  analyzeMedicinePhoto,
  evaluateThreatRisk,
  inspectStructuralHeuristics,
  normalizeIdentifier
} from './safelink-engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const SRC_APP_DIR = path.join(ROOT_DIR, 'src', 'app');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function resolveAngularDistDir() {
  const devBrowserDir = path.join(ROOT_DIR, 'dist', 'fresnel', 'browser');
  if (fs.existsSync(path.join(devBrowserDir, 'index.html'))) {
    return devBrowserDir;
  }
  const sharedBrowserDir = path.join(ROOT_DIR, 'browser');
  if (fs.existsSync(path.join(sharedBrowserDir, 'index.html'))) {
    return sharedBrowserDir;
  }
  return devBrowserDir;
}

let angularBuildPromise = null;

function isAngularDistFresh() {
  try {
    const sharedIndex = path.join(ROOT_DIR, 'browser', 'index.html');
    if (fs.existsSync(sharedIndex) && !fs.existsSync(SRC_APP_DIR)) {
      return true;
    }
    const distDir = resolveAngularDistDir();
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) return false;
    const distMtime = fs.statSync(distIndex).mtimeMs;
    const trackedSourceFiles = [
      path.join(SRC_APP_DIR, 'app.component.ts'),
      path.join(SRC_APP_DIR, 'app.component.html'),
      path.join(SRC_APP_DIR, 'services', 'safelink.service.ts'),
      path.join(ROOT_DIR, 'src', 'styles.scss')
    ];
    for (const srcFile of trackedSourceFiles) {
      if (fs.existsSync(srcFile) && fs.statSync(srcFile).mtimeMs > distMtime + 1000) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function ensureAngularBuild() {
  if (isAngularDistFresh()) {
    return Promise.resolve(true);
  }
  if (angularBuildPromise) {
    return angularBuildPromise;
  }
  const buildScript = path.join(ROOT_DIR, 'scripts', 'build.mjs');
  const ngBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'ng');
  if (!fs.existsSync(buildScript) && !fs.existsSync(ngBin)) {
    return Promise.resolve(fs.existsSync(path.join(resolveAngularDistDir(), 'index.html')));
  }

  angularBuildPromise = new Promise((resolve) => {
    const cmd = fs.existsSync(buildScript) ? process.execPath : ngBin;
    const cmdArgs = fs.existsSync(buildScript) ? [buildScript] : ['build'];
    const child = spawn(cmd, cmdArgs, {
      cwd: ROOT_DIR,
      stdio: 'ignore',
      detached: false
    });
    child.on('close', () => {
      angularBuildPromise = null;
      resolve(fs.existsSync(path.join(resolveAngularDistDir(), 'index.html')));
    });
    child.on('error', () => {
      angularBuildPromise = null;
      resolve(fs.existsSync(path.join(resolveAngularDistDir(), 'index.html')));
    });
  });

  return angularBuildPromise;
}

export function resolvePortAndHost() {
  const args = process.argv.slice(2);
  let cliPort = null;
  let host = process.env.HOST || '0.0.0.0';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const p = Number(args[i + 1]);
      if (!Number.isNaN(p) && p > 0) cliPort = p;
      i++;
    } else if (arg.startsWith('--port=')) {
      const p = Number(arg.split('=')[1]);
      if (!Number.isNaN(p) && p > 0) cliPort = p;
    } else if (arg === '--host' && args[i + 1]) {
      host = args[i + 1];
      i++;
    } else if (arg.startsWith('--host=')) {
      host = arg.split('=')[1] || host;
    }
  }

  if (cliPort) {
    return { port: cliPort, host };
  }

  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
  if (!Number.isNaN(defaultAppPort) && defaultAppPort > 0) {
    return { port: defaultAppPort, host };
  }

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (!Number.isNaN(envPort) && envPort > 0 && envPort !== nginxPort) {
    return { port: envPort, host };
  }

  return { port: 3000, host };
}

const { port: PORT, host: HOST } = resolvePortAndHost();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    let bytes = 0;
    let rejected = false;
    req.on('data', (chunk) => {
      if (rejected) return;
      bytes += Buffer.byteLength(chunk);
      if (bytes > 6e6) {
        rejected = true;
        req.destroy();
        reject(new Error('Request payload too large (max 6 MB)'));
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (rejected) return;
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (!rejected) reject(err);
    });
  });
}

// Simple abuse-prevention rate limiter for public report & appeal submissions
const rateBuckets = new Map();
function checkRateLimit(req, keyPrefix, maxPerWindow, windowMs) {
  const ip =
    (typeof req.headers?.['x-forwarded-for'] === 'string' &&
      req.headers['x-forwarded-for'].split(',').pop()?.trim()) ||
    req.socket?.remoteAddress ||
    'local';
  const bucketKey = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const existing = rateBuckets.get(bucketKey);

  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now - v.start > windowMs) rateBuckets.delete(k);
    }
  }

  if (!existing || now - existing.start > windowMs) {
    rateBuckets.set(bucketKey, { count: 1, start: now });
    return { allowed: true };
  }
  if (existing.count >= maxPerWindow) {
    return {
      allowed: false,
      retryAfterSec: Math.max(5, Math.ceil((windowMs - (now - existing.start)) / 1000))
    };
  }
  existing.count += 1;
  return { allowed: true };
}

export async function handleSafeLinkApiRequest(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const lowerPathname = pathname.toLowerCase();

  // Health
  if (req.method === 'GET' && lowerPathname === '/api/health') {
    await safeLinkStore.syncFromDb();
    sendJson(res, 200, {
      status: 'ok',
      service: 'SafeMeds Africa',
      storage: safeLinkStore.getStorageMode()
    });
    return true;
  }

  // Ensure Postgres state is loaded for API endpoints
  if (
    lowerPathname.startsWith('/api/safelink/') ||
    lowerPathname.startsWith('/api/safemeds/') ||
    lowerPathname.startsWith('/api/admin/')
  ) {
    await safeLinkStore.syncFromDb();
  }

  // Verified Business Providers & Pricing Plans
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/providers') {
    const providers = safeLinkStore.listPublicProviders({
      type: url.searchParams.get('type') || 'all',
      region: url.searchParams.get('region') || 'all',
      q: url.searchParams.get('q') || ''
    });
    sendJson(res, 200, { providers, plans: BUSINESS_PLANS });
    return true;
  }

  if (req.method === 'POST' && lowerPathname === '/api/safemeds/providers') {
    const limit = checkRateLimit(req, 'provider_apply', 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many business applications from this connection. Please wait before trying again.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const result = safeLinkStore.submitProviderApplication(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeLinkStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // Overview & Pilot Trends
  if (req.method === 'GET' && lowerPathname === '/api/safelink/overview') {
    sendJson(res, 200, safeLinkStore.getOverview());
    return true;
  }

  // Safety Academy Curriculum
  if (req.method === 'GET' && lowerPathname === '/api/safelink/academy') {
    sendJson(res, 200, {
      ...getSafetyAcademyCurriculum(),
      csaChannels: GHANA_CSA_CHANNELS
    });
    return true;
  }

  // Check Medicine / Herbal / Ghana FDA Reg # (JSON)
  if (req.method === 'POST' && (lowerPathname === '/api/safelink/check' || lowerPathname === '/api/safemeds/check')) {
    const body = await readJsonBody(req);
    let visionData = null;
    let effectiveInput = body?.identifier || '';
    if (body?.imageBase64) {
      visionData = await analyzeMedicinePhoto({
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
        imageName: body.imageName,
        userHint: effectiveInput
      });
      effectiveInput = effectiveInput || visionData.extractedName;
    }
    const result = safeLinkStore.checkIdentifier(effectiveInput, {
      condition: body?.condition || 'heart',
      visionData
    });
    if (!result.ok) {
      sendJson(res, 400, { error: result.error });
      return true;
    }
    sendJson(res, 200, result);
    return true;
  }

  // Check Medicine / Herbal / Ghana FDA Reg # (NDJSON stage-by-stage real server stream)
  if (
    req.method === 'POST' &&
    (lowerPathname === '/api/safelink/check-stream' || lowerPathname === '/api/safemeds/check-stream')
  ) {
    const body = await readJsonBody(req);
    const condition = body?.condition || 'heart';
    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    const emit = (obj) => {
      res.write(`${JSON.stringify(obj)}\n`);
    };

    // Stage 1: Parse label / photo & check Ghana FDA registration format
    let visionData = null;
    let effectiveInput = String(body?.identifier || '').trim();
    if (body?.imageBase64) {
      visionData = await analyzeMedicinePhoto({
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
        imageName: body.imageName,
        userHint: effectiveInput
      });
      if (!effectiveInput) {
        effectiveInput = visionData.extractedName || 'Uploaded Medicine Label';
      }
    }

    const normalized = normalizeIdentifier(effectiveInput);
    if (!normalized.valid) {
      emit({
        stage: 'validate',
        status: 'error',
        error: normalized.error
      });
      res.end();
      return true;
    }
    emit({
      stage: 'validate',
      status: 'done',
      detail: visionData
        ? visionData.note
        : normalized.fdaRegNumber
          ? `Recognized Ghana FDA registration format (${normalized.fdaRegNumber}).`
          : `Parsed product identifier "${normalized.displayValue}" (${normalized.type}).`
    });

    // Stage 2: Check Ghana FDA alerts & SafeMeds community pharmacovigilance database (Postgres)
    const existing = safeLinkStore.findMatchingIndicator(normalized);
    emit({
      stage: 'reports',
      status: 'done',
      detail: existing
        ? existing.confidenceStatus === 'official'
          ? 'Matched verified Ghana FDA official reference record.'
          : `Matched ${existing.reportCount} moderated community pharmacovigilance ${existing.reportCount === 1 ? 'report' : 'reports'}.`
        : 'No prior community warnings found in the SafeMeds Postgres database.'
    });

    // Stage 3: Evaluate active ingredients, label red flags & health-condition consequences
    const heuristics = inspectStructuralHeuristics(normalized, visionData);
    emit({
      stage: 'intelligence',
      status: 'done',
      detail:
        heuristics.signals.length > 0
          ? `Evaluated ${heuristics.signals.length} safety & condition consequence ${heuristics.signals.length === 1 ? 'signal' : 'signals'} for your health profile.`
          : 'Reviewed FDA registration cues and chronic-care interaction safeguards.'
    });

    // Stage 4: Prepare final safety assessment + verified pharmacy alternatives
    const evaluation = evaluateThreatRisk(normalized, existing, { condition, visionData });
    const result = {
      ok: true,
      query: {
        type: normalized.type,
        displayValue: normalized.displayValue,
        maskedValue: normalized.maskedValue,
        defanged: normalized.type === 'url'
      },
      foundInDatabase: Boolean(existing),
      indicatorId: existing?.id || null,
      isIllustrativeExample: Boolean(existing?.isIllustrativeExample),
      reportCount: existing?.reportCount || 0,
      categoryBreakdown: existing?.categoryBreakdown || {},
      channels: existing?.channels || [],
      region: existing?.region || 'Ghana & West Africa',
      lastReportedAt: existing?.lastReportedAt || null,
      lastReviewedAt: existing?.lastReviewedAt || null,
      reassessAfter: existing?.reassessAfter || null,
      summary: existing?.summary || null,
      fdaRegNumber: existing?.fdaRegNumber || normalized.fdaRegNumber || visionData?.fdaRegNumber || null,
      activeIngredients: existing?.activeIngredients || visionData?.activeIngredients || null,
      manufacturer: existing?.manufacturer || visionData?.manufacturer || null,
      batchNumber: existing?.batchNumber || visionData?.batchNumber || null,
      visionNote: visionData?.note || null,
      recommendedProviders: safeLinkStore.getRecommendedProviders(2),
      disclaimer:
        'SafeMeds Africa provides community pharmacovigilance signals and educational risk guidance—not medical diagnosis or laboratory testing. Always consult a licensed pharmacist or doctor, and report unsafe products to Ghana FDA (0800 151 000).',
      csaReferral: GHANA_CSA_CHANNELS,
      ...evaluation
    };
    emit({
      stage: 'assessment',
      status: 'done',
      result
    });
    res.end();
    return true;
  }

  // List Moderated Community Threat Intelligence
  if (req.method === 'GET' && lowerPathname === '/api/safelink/indicators') {
    const items = safeLinkStore.listPublicIndicators({
      type: url.searchParams.get('type') || 'all',
      status: url.searchParams.get('status') || 'all',
      category: url.searchParams.get('category') || 'all',
      q: url.searchParams.get('q') || ''
    });
    sendJson(res, 200, { indicators: items });
    return true;
  }

  // Submit Suspicious Activity Report
  if (req.method === 'POST' && lowerPathname === '/api/safelink/reports') {
    const limit = checkRateLimit(req, 'report', 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many submissions from this connection. Please wait before submitting again.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const result = safeLinkStore.submitReport(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeLinkStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // Submit Appeal / Challenge
  if (req.method === 'POST' && lowerPathname === '/api/safelink/appeals') {
    const limit = checkRateLimit(req, 'appeal', 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many appeal requests. Please wait before submitting again.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const result = safeLinkStore.submitAppeal(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeLinkStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // -------------------------------------------------------------------------
  // Admin Auth & Moderation Routes
  // -------------------------------------------------------------------------
  if (req.method === 'GET' && lowerPathname === '/api/admin/auth-status') {
    sendJson(res, 200, safeLinkStore.getAuthStatus());
    return true;
  }

  if (req.method === 'POST' && lowerPathname === '/api/admin/bootstrap') {
    const body = await readJsonBody(req);
    const result = safeLinkStore.bootstrapAdminPasscode(body?.passcode);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeLinkStore.flush();
    sendJson(res, 201, { token: result.token });
    return true;
  }

  if (req.method === 'POST' && lowerPathname === '/api/admin/login') {
    const limit = checkRateLimit(req, 'admin_login', 12, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many sign-in attempts. Please wait a few minutes.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const result = safeLinkStore.loginAdmin(body?.passcode);
    if (!result.ok) {
      sendJson(res, result.status || 401, { error: result.error });
      return true;
    }
    sendJson(res, 200, { token: result.token });
    return true;
  }

  // Protected Admin Endpoints
  if (lowerPathname.startsWith('/api/admin/')) {
    if (!safeLinkStore.verifyAdminToken(req.headers?.authorization)) {
      sendJson(res, 401, { error: 'Moderator authentication required.' });
      return true;
    }

    if (req.method === 'GET' && lowerPathname === '/api/admin/queue') {
      sendJson(res, 200, safeLinkStore.getAdminQueue());
      return true;
    }

    const modReportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)\/moderate$/i);
    if (req.method === 'POST' && modReportMatch) {
      const body = await readJsonBody(req);
      const result = safeLinkStore.moderateReport(modReportMatch[1], body?.decision, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeLinkStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modIndMatch = pathname.match(/^\/api\/admin\/indicators\/([^/]+)\/status$/i);
    if (req.method === 'POST' && modIndMatch) {
      const body = await readJsonBody(req);
      const result = safeLinkStore.updateIndicatorStatus(modIndMatch[1], body?.status, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeLinkStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modAppealMatch = pathname.match(/^\/api\/admin\/appeals\/([^/]+)\/resolve$/i);
    if (req.method === 'POST' && modAppealMatch) {
      const body = await readJsonBody(req);
      const result = safeLinkStore.resolveAppeal(modAppealMatch[1], body?.outcome, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeLinkStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modProvMatch = pathname.match(/^\/api\/admin\/providers\/([^/]+)\/moderate$/i);
    if (req.method === 'POST' && modProvMatch) {
      const body = await readJsonBody(req);
      const result = safeLinkStore.moderateProvider(modProvMatch[1], body?.decision, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeLinkStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    sendJson(res, 404, { error: 'Admin endpoint not found.' });
    return true;
  }

  return false;
}

export async function handleSafeLinkRequest(req, res) {
  try {
    const handled = await handleSafeLinkApiRequest(req, res);
    if (handled) return;

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    await ensureAngularBuild();

    const staticRoot = resolveAngularDistDir();
    let decodedPathname;
    try {
      decodedPathname = decodeURIComponent(pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    const safePath = decodedPathname === '/' ? '/index.html' : decodedPathname;
    const filePath = path.resolve(staticRoot, `.${safePath}`);

    if (filePath !== staticRoot && !filePath.startsWith(staticRoot + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const headers = { 'Content-Type': contentType };
      if (ext === '.svg') {
        headers['X-Content-Type-Options'] = 'nosniff';
        headers['Content-Security-Policy'] =
          "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; sandbox";
      }
      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    if (safePath === '/logo.svg') {
      const publicLogo = path.join(PUBLIC_DIR, 'logo.svg');
      if (fs.existsSync(publicLogo) && fs.statSync(publicLogo).isFile()) {
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy':
            "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; sandbox"
        });
        fs.createReadStream(publicLogo).pipe(res);
        return;
      }
    }

    const requestedExt = path.extname(safePath).toLowerCase();
    if (requestedExt && requestedExt !== '.html') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const indexFallback = path.join(staticRoot, 'index.html');
    if (fs.existsSync(indexFallback)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(indexFallback).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
}

export function startSafeLinkServer(port = PORT, host = HOST) {
  void ensureAngularBuild();
  const server = http.createServer(handleSafeLinkRequest);
  server.listen(port, host, () => {
    console.log(`[SafeMeds Africa] Server listening at http://${host}:${port}`);
  });

  const envPort = Number(process.env.PORT);
  if (!Number.isNaN(envPort) && envPort > 0 && envPort !== port) {
    const directServer = http.createServer(handleSafeLinkRequest);
    directServer.on('error', () => {
      // Ignore EADDRINUSE when reverse proxy owns port 8080
    });
    directServer.listen(envPort, host);
  }

  return server;
}

// Preserve export name compatibility with server.ts
export const startFresnelServer = startSafeLinkServer;
export const handleFresnelRequest = handleSafeLinkRequest;

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startSafeLinkServer(PORT, HOST);
}
