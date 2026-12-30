import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import {
  BUSINESS_PLANS,
  GHANA_FDA_CHANNELS,
  getHealthAcademyCurriculum,
  safeMedsStore
} from './safemeds-store.js';
import {
  analyzeMedicinePhoto,
  evaluateThreatRisk,
  inspectStructuralHeuristics,
  normalizeIdentifier
} from './safemeds-engine.js';
import { getBedrockStatus, runBedrockSafetyAgent } from './safemeds-agent.js';
import { searchWebSafetyNews } from './safemeds-web-search.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const SRC_APP_DIR = path.join(ROOT_DIR, 'src', 'app');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function resolveAngularDistDir() {
  const devBrowserDir = path.join(ROOT_DIR, 'dist', 'safemeds', 'browser');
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
      path.join(SRC_APP_DIR, 'services', 'safemeds.service.ts'),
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
  '.webmanifest': 'application/manifest+json; charset=utf-8',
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
      if (bytes > 12e6) {
        rejected = true;
        req.destroy();
        reject(new Error('Request payload too large (max 12 MB)'));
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

export async function handleSafeMedsApiRequest(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const lowerPathname = pathname.toLowerCase();

  // Health
  if (req.method === 'GET' && lowerPathname === '/api/health') {
    await safeMedsStore.syncFromDb();
    sendJson(res, 200, {
      status: 'ok',
      service: 'SafeMeds Africa',
      storage: safeMedsStore.getStorageMode(),
      agent: getBedrockStatus()
    });
    return true;
  }

  if (lowerPathname.startsWith('/api/safemeds/') || lowerPathname.startsWith('/api/admin/')) {
    await safeMedsStore.syncFromDb();
  }

  // Overview & Trends
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/overview') {
    sendJson(res, 200, safeMedsStore.getOverview());
    return true;
  }

  // Health Academy Curriculum (Postgres-backed, admin-editable)
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/academy') {
    sendJson(res, 200, safeMedsStore.getAcademyData());
    return true;
  }

  // OpenStreetMap Nominatim Reverse Geocode -> Map GPS coordinates to closest Accra DB locality
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/reverse-geocode') {
    const limit = checkRateLimit(req, 'reverse_geocode', 20, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many location lookups. Please select your area from the list.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const lat = Number(url.searchParams.get('lat'));
    const lon = Number(url.searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      sendJson(res, 400, { error: 'Valid latitude and longitude coordinates are required.' });
      return true;
    }

    const ACCRA_LOCALITY_COORDS = [
      { name: 'Osu', lat: 5.556, lon: -0.1753 },
      { name: 'Labone', lat: 5.5678, lon: -0.1707 },
      { name: 'Cantonments', lat: 5.5764, lon: -0.1768 },
      { name: 'West Airport', lat: 5.6037, lon: -0.1818 },
      { name: 'East Legon', lat: 5.6358, lon: -0.1558 },
      { name: 'Madina', lat: 5.6766, lon: -0.1669 },
      { name: 'Spintex', lat: 5.6327, lon: -0.1004 }
    ];

    const haversineKm = (lat1, lon1, lat2, lon2) => {
      const toRad = (deg) => (deg * Math.PI) / 180;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    let nearest = ACCRA_LOCALITY_COORDS[0];
    let nearestDist = Infinity;
    for (const loc of ACCRA_LOCALITY_COORDS) {
      const d = haversineKm(lat, lon, loc.lat, loc.lon);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = loc;
      }
    }

    let detectedArea = null;
    let displayName = null;
    let source = 'gps-nearest-fallback';

    try {
      const osmUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=15&addressdetails=1`;
      const osmRes = await fetch(osmUrl, {
        headers: {
          'User-Agent': 'SafeMedsAfrica/2.0 (https://safemeds.amplify.app)',
          'Accept-Language': 'en'
        },
        signal: AbortSignal.timeout(12000)
      });
      if (osmRes.ok) {
        const osmData = await osmRes.json();
        const addr = osmData?.address || {};
        detectedArea =
          addr.neighbourhood ||
          addr.suburb ||
          addr.quarter ||
          addr.city_district ||
          addr.town ||
          addr.city ||
          addr.county ||
          null;
        displayName = osmData?.display_name || null;
        source = 'openstreetmap-nominatim';
      }
    } catch {
      // Fall back cleanly to GPS nearest Accra locality
    }

    // Prefer exact text match against our DB localities if Nominatim named one directly
    let matchedLocality = nearest.name;
    const osmHaystack = `${detectedArea || ''} ${displayName || ''}`.toLowerCase();
    for (const loc of ACCRA_LOCALITY_COORDS) {
      if (osmHaystack.includes(loc.name.toLowerCase())) {
        matchedLocality = loc.name;
        break;
      }
    }

    sendJson(res, 200, {
      ok: true,
      detectedArea: detectedArea || matchedLocality,
      matchedLocality,
      distanceKm: Math.round(nearestDist * 10) / 10,
      source
    });
    return true;
  }

  // Verified Business Providers & Pricing Plans
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/providers') {
    const providers = safeMedsStore.listPublicProviders({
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
    const result = safeMedsStore.submitProviderApplication(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeMedsStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // Check Medicine / Herbal / Ghana FDA Reg # (JSON)
  if (req.method === 'POST' && lowerPathname === '/api/safemeds/check') {
    const limit = checkRateLimit(req, 'medicine_check', 25, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many safety checks from this connection. Please pause a moment and try again.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const condition = body?.condition || 'heart';
    const location = String(body?.location || '').trim().slice(0, 80);
    const incomingImages = Array.isArray(body?.images) && body.images.length > 0 ? body.images.slice(0, 3) : null;
    const hasPhotos = Boolean(incomingImages || body?.imageBase64);
    let effectiveInput = String(body?.identifier || '').trim();
    const agentResult = await runBedrockSafetyAgent({
      query: effectiveInput,
      condition,
      location,
      images: incomingImages,
      imageBase64: body?.imageBase64 || null,
      imageMimeType: body?.imageMimeType || 'image/jpeg'
    });
    let visionData = null;
    if (agentResult?.usedBedrock) {
      if ((agentResult.photoQuality === 'blurry' || agentResult.photoQuality === 'no_medicine') && !effectiveInput) {
        sendJson(res, 422, {
          ok: false,
          photoIssue: agentResult.photoQuality,
          error:
            agentResult.photoIssueMessage ||
            (agentResult.photoQuality === 'no_medicine'
              ? 'We could not spot a medicine in this photo. Place the pack on a flat surface and snap the label, or type the name instead.'
              : 'This photo looks blurry or too dark. Move into brighter light and snap a clearer photo, or type the name instead.')
        });
        return true;
      }
      effectiveInput = effectiveInput || agentResult.extractedName || '';
      visionData = {
        usedVisionAi: hasPhotos,
        photoQuality: agentResult.photoQuality || 'clear',
        photoIssueMessage: agentResult.photoIssueMessage || null,
        fdaRegNumber: agentResult.fdaRegNumber,
        activeIngredients: agentResult.activeIngredients,
        visualWarnings: agentResult.visualWarnings,
        note: 'Verified with the SafeMeds Amazon Bedrock Safety Agent.'
      };
    } else if (hasPhotos) {
      visionData = await analyzeMedicinePhoto({
        images: incomingImages,
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
        imageName: body.imageName,
        userHint: effectiveInput
      });
      if ((visionData.photoQuality === 'blurry' || visionData.photoQuality === 'no_medicine') && !effectiveInput) {
        sendJson(res, 422, {
          ok: false,
          photoIssue: visionData.photoQuality,
          error: visionData.photoIssueMessage || 'We could not read the medicine label clearly. Please retake a clearer photo or type the name.'
        });
        return true;
      }
      effectiveInput = effectiveInput || visionData.extractedName || '';
    }
    const webSearch =
      agentResult?.webSearch ||
      (await searchWebSafetyNews(effectiveInput, { condition }));
    const result = safeMedsStore.checkIdentifier(effectiveInput, {
      condition,
      location,
      visionData,
      webSearch
    });
    if (!result.ok) {
      sendJson(res, 400, { error: result.error });
      return true;
    }
    result.webSearchResults = webSearch?.results || [];
    result.drugReference = webSearch?.drugReference || null;
    result.photoQuality = visionData?.photoQuality || 'clear';
    result.photoIssueMessage = visionData?.photoIssueMessage || null;
    if (agentResult?.usedBedrock) {
      result.agentMode = 'amazon-bedrock';
      result.agentTrace = agentResult.trace;
      if (agentResult.visualContext) result.visualContext = agentResult.visualContext;
      if (agentResult.drugClassAdvice) result.drugClassAdvice = agentResult.drugClassAdvice;
      if (agentResult.agentSummary) result.summary = agentResult.agentSummary;
      if (agentResult.nextStep) result.recommendedAction = agentResult.nextStep;
    } else {
      result.agentMode = 'deterministic-fallback';
      result.agentTrace = [
        { tool: 'lookup_community_alerts', summary: result.foundInDatabase ? `Matched ${result.reportCount} report(s)` : 'Checked community database' },
        { tool: 'search_web_safety_news', summary: webSearch?.results?.length ? `Found ${webSearch.results.length} live web/news source(s)` : 'Searched live Ghana news & web' },
        { tool: 'inspect_label_heuristics', summary: `Evaluated ${result.signals?.length || 0} safety signals` },
        { tool: 'check_condition_interactions', summary: result.conditionGuidance ? `${result.conditionGuidance.severity.toUpperCase()} impact for ${result.conditionGuidance.conditionLabel}` : 'Assessed patient condition safeguards' },
        { tool: 'find_verified_partners', summary: `Matched ${result.recommendedProviders?.length || 0} pharmacy option(s)${location ? ` near ${location}` : ''}` }
      ];
    }
    sendJson(res, 200, result);
    return true;
  }

  // Check Medicine / Herbal / Ghana FDA Reg # (NDJSON stage-by-stage real server stream)
  if (req.method === 'POST' && lowerPathname === '/api/safemeds/check-stream') {
    const limit = checkRateLimit(req, 'medicine_check', 25, 15 * 60 * 1000);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many safety checks from this connection. Please pause a moment and try again.' },
        { 'Retry-After': String(limit.retryAfterSec) }
      );
      return true;
    }
    const body = await readJsonBody(req);
    const condition = body?.condition || 'heart';
    const location = String(body?.location || '').trim().slice(0, 80);
    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    const emit = (obj) => {
      res.write(`${JSON.stringify(obj)}\n`);
    };

    const incomingImages = Array.isArray(body?.images) && body.images.length > 0 ? body.images.slice(0, 3) : null;
    const hasPhotos = Boolean(incomingImages || body?.imageBase64);
    let effectiveInput = String(body?.identifier || '').trim();
    const agentTrace = [];
    const agentResult = await runBedrockSafetyAgent({
      query: effectiveInput,
      condition,
      location,
      images: incomingImages,
      imageBase64: body?.imageBase64 || null,
      imageMimeType: body?.imageMimeType || 'image/jpeg',
      onToolStep: (step) => {
        agentTrace.push(step);
      }
    });

    let visionData = null;
    if (agentResult?.usedBedrock) {
      if ((agentResult.photoQuality === 'blurry' || agentResult.photoQuality === 'no_medicine') && !effectiveInput) {
        emit({
          stage: 'validate',
          status: 'error',
          photoIssue: agentResult.photoQuality,
          error:
            agentResult.photoIssueMessage ||
            (agentResult.photoQuality === 'no_medicine'
              ? 'We could not spot a medicine in this photo. Place the pack on a flat surface and snap the label, or type the name instead.'
              : 'This photo looks blurry or too dark. Move into brighter light and snap a clearer photo, or type the name instead.')
        });
        res.end();
        return true;
      }
      if (!effectiveInput) {
        effectiveInput = agentResult.extractedName || '';
      }
      visionData = {
        usedVisionAi: hasPhotos,
        photoQuality: agentResult.photoQuality || 'clear',
        photoIssueMessage: agentResult.photoIssueMessage || null,
        fdaRegNumber: agentResult.fdaRegNumber,
        activeIngredients: agentResult.activeIngredients,
        visualWarnings: agentResult.visualWarnings,
        note: 'Verified with the SafeMeds Amazon Bedrock Safety Agent.'
      };
    } else if (hasPhotos) {
      visionData = await analyzeMedicinePhoto({
        images: incomingImages,
        imageBase64: body.imageBase64,
        imageMimeType: body.imageMimeType,
        imageName: body.imageName,
        userHint: effectiveInput
      });
      if ((visionData.photoQuality === 'blurry' || visionData.photoQuality === 'no_medicine') && !effectiveInput) {
        emit({
          stage: 'validate',
          status: 'error',
          photoIssue: visionData.photoQuality,
          error:
            visionData.photoIssueMessage ||
            'We could not read the medicine label clearly. Please retake a clearer photo or type the name.'
        });
        res.end();
        return true;
      }
      if (!effectiveInput) {
        effectiveInput = visionData.extractedName || '';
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
        ? 'Photo received — checking label details.'
        : normalized.fdaRegNumber
          ? `Found Ghana FDA number (${normalized.fdaRegNumber}).`
          : `Checking "${normalized.displayValue}".`
    });

    const existing = safeMedsStore.findMatchingIndicator(normalized);
    emit({
      stage: 'reports',
      status: 'done',
      detail: existing
        ? existing.confidenceStatus === 'official'
          ? 'Found an official Ghana FDA reference.'
          : `Found ${existing.reportCount} family & pharmacist ${existing.reportCount === 1 ? 'warning' : 'warnings'} on file.`
        : 'No family warnings on file yet.'
    });

    const webSearch =
      agentResult?.webSearch ||
      (await searchWebSafetyNews(normalized.displayValue || effectiveInput, { condition }));
    emit({
      stage: 'web_search',
      status: 'done',
      detail: webSearch?.results?.length
        ? `Found ${webSearch.results.length} recent news & safety ${webSearch.results.length === 1 ? 'mention' : 'mentions'}${webSearch.hasWarningNews ? ' — warning noticed' : ''}.`
        : webSearch?.drugReference
          ? `Found medicine details for ${webSearch.drugReference.title}.`
          : 'Checked recent Ghana health news.'
    });

    const heuristics = inspectStructuralHeuristics(normalized, visionData);
    emit({
      stage: 'intelligence',
      status: 'done',
      detail:
        heuristics.signals.length > 0
          ? `Reviewed ${heuristics.signals.length} important health & safety ${heuristics.signals.length === 1 ? 'point' : 'points'} for you.`
          : 'Checked how this medicine fits your health needs.'
    });

    const evaluation = evaluateThreatRisk(normalized, existing, { condition, visionData, webSearch });
    const recommendedProviders = safeMedsStore.getRecommendedProviders(3, location);
    const result = {
      ok: true,
      matchedLocation: location || null,
      query: {
        type: normalized.type,
        displayValue: normalized.displayValue,
        maskedValue: normalized.maskedValue,
        defanged: normalized.type === 'url'
      },
      foundInDatabase: Boolean(existing),
      indicatorId: existing?.id || null,
      isIllustrativeExample: Boolean(existing?.isIllustrativeExample),
      sourceLabel: existing?.sourceLabel || null,
      sourceUrl: existing?.sourceUrl || null,
      reportCount: existing?.reportCount || 0,
      categoryBreakdown: existing?.categoryBreakdown || {},
      channels: existing?.channels || [],
      region: existing?.region || 'Ghana & West Africa',
      lastReportedAt: existing?.lastReportedAt || null,
      lastReviewedAt: existing?.lastReviewedAt || null,
      reassessAfter: existing?.reassessAfter || null,
      summary: (agentResult?.usedBedrock && agentResult.agentSummary) || existing?.summary || null,
      fdaRegNumber: existing?.fdaRegNumber || normalized.fdaRegNumber || visionData?.fdaRegNumber || null,
      activeIngredients: existing?.activeIngredients || visionData?.activeIngredients || null,
      manufacturer: existing?.manufacturer || visionData?.manufacturer || null,
      batchNumber: existing?.batchNumber || visionData?.batchNumber || null,
      visionNote: visionData?.note || null,
      photoQuality: visionData?.photoQuality || 'clear',
      photoIssueMessage: visionData?.photoIssueMessage || null,
      visualContext: agentResult?.visualContext || null,
      drugClassAdvice: agentResult?.drugClassAdvice || null,
      communityReports: existing ? safeMedsStore.getRecentReportsForIndicator(existing.id, 4) : [],
      webSearchResults: webSearch?.results || [],
      drugReference: webSearch?.drugReference || null,
      agentMode: agentResult?.usedBedrock ? 'amazon-bedrock' : 'deterministic-fallback',
      agentTrace:
        agentResult?.usedBedrock && agentTrace.length > 0
          ? agentTrace
          : [
              { tool: 'lookup_community_alerts', summary: existing ? `Matched ${existing.reportCount} report(s)` : 'Checked community database' },
              { tool: 'search_web_safety_news', summary: webSearch?.results?.length ? `Found ${webSearch.results.length} live web/news source(s)` : 'Searched live Ghana news & web' },
              { tool: 'inspect_label_heuristics', summary: `Evaluated ${heuristics.signals.length} FDA & ingredient signals` },
              { tool: 'check_condition_interactions', summary: evaluation.conditionGuidance ? `${evaluation.conditionGuidance.severity.toUpperCase()} impact for ${evaluation.conditionGuidance.conditionLabel}` : 'Assessed patient condition safeguards' },
              { tool: 'find_verified_partners', summary: `Matched ${recommendedProviders.length} pharmacy option(s)${location ? ` near ${location}` : ''}` }
            ],
      recommendedProviders,
      disclaimer:
        'SafeMeds Africa provides community pharmacovigilance signals and educational risk guidance—not medical diagnosis or laboratory testing. Always consult a licensed pharmacist or doctor, and report unsafe products to Ghana FDA (0800 151 000).',
      fdaReferral: GHANA_FDA_CHANNELS,
      ...evaluation
    };
    if (existing?.sourceLabel) {
      result.sourceLabel = existing.sourceLabel;
    }
    if (existing?.sourceUrl) {
      result.sourceUrl = existing.sourceUrl;
    }
    if (agentResult?.usedBedrock && agentResult.agentSummary) {
      result.summary = agentResult.agentSummary;
    }
    if (agentResult?.usedBedrock && agentResult.nextStep) {
      result.recommendedAction = agentResult.nextStep;
    }
    emit({
      stage: 'assessment',
      status: 'done',
      result
    });
    res.end();
    return true;
  }

  // List Moderated Community Pharmacovigilance Records
  if (req.method === 'GET' && lowerPathname === '/api/safemeds/indicators') {
    const items = safeMedsStore.listPublicIndicators({
      type: url.searchParams.get('type') || 'all',
      status: url.searchParams.get('status') || 'all',
      category: url.searchParams.get('category') || 'all',
      q: url.searchParams.get('q') || ''
    });
    sendJson(res, 200, { indicators: items });
    return true;
  }

  // Submit Medicine Safety Report
  if (req.method === 'POST' && lowerPathname === '/api/safemeds/reports') {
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
    const result = safeMedsStore.submitReport(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeMedsStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // Submit Appeal / Batch Reassessment
  if (req.method === 'POST' && lowerPathname === '/api/safemeds/appeals') {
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
    const result = safeMedsStore.submitAppeal(body);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeMedsStore.flush();
    sendJson(res, 201, result);
    return true;
  }

  // Admin Auth & Moderation Routes
  if (req.method === 'GET' && lowerPathname === '/api/admin/auth-status') {
    sendJson(res, 200, safeMedsStore.getAuthStatus());
    return true;
  }

  if (req.method === 'POST' && lowerPathname === '/api/admin/bootstrap') {
    const body = await readJsonBody(req);
    const result = safeMedsStore.bootstrapAdminPasscode(body?.passcode);
    if (!result.ok) {
      sendJson(res, result.status || 400, { error: result.error });
      return true;
    }
    await safeMedsStore.flush();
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
    if (safeMedsStore.isAmplifyAuthConfigured() || body?.email) {
      const result = await safeMedsStore.loginAdminWithAmplifyAuth(body?.email, body?.password);
      if (!result.ok) {
        sendJson(res, result.status || 401, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, { token: result.token, user: result.user });
      return true;
    }
    const result = safeMedsStore.loginAdmin(body?.passcode);
    if (!result.ok) {
      sendJson(res, result.status || 401, { error: result.error });
      return true;
    }
    sendJson(res, 200, { token: result.token });
    return true;
  }

  if (lowerPathname.startsWith('/api/admin/')) {
    if (!safeMedsStore.verifyAdminToken(req.headers?.authorization)) {
      sendJson(res, 401, { error: 'Moderator authentication required.' });
      return true;
    }

    if (req.method === 'GET' && lowerPathname === '/api/admin/queue') {
      sendJson(res, 200, {
        ...safeMedsStore.getAdminQueue(),
        systemStatus: {
          storage: safeMedsStore.getStorageMode(),
          agent: getBedrockStatus()
        }
      });
      return true;
    }

    if (req.method === 'POST' && lowerPathname === '/api/admin/providers') {
      const body = await readJsonBody(req);
      const result = safeMedsStore.adminUpsertProvider(body);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 201, result);
      return true;
    }

    const editProvMatch = pathname.match(/^\/api\/admin\/providers\/([^/]+)$/i);
    if (req.method === 'PUT' && editProvMatch) {
      const body = await readJsonBody(req);
      const result = safeMedsStore.adminUpsertProvider({ ...body, id: editProvMatch[1] });
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === 'POST' && lowerPathname === '/api/admin/indicators') {
      const body = await readJsonBody(req);
      const result = safeMedsStore.adminCreateIndicator(body);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 201, result);
      return true;
    }

    if (req.method === 'POST' && lowerPathname === '/api/admin/academy/lessons') {
      const body = await readJsonBody(req);
      const result = safeMedsStore.adminSaveAcademyLesson(body);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const delLessonMatch = pathname.match(/^\/api\/admin\/academy\/lessons\/([^/]+)$/i);
    if (req.method === 'DELETE' && delLessonMatch) {
      const result = safeMedsStore.adminDeleteAcademyLesson(delLessonMatch[1]);
      if (!result.ok) {
        sendJson(res, result.status || 404, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modReportMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)\/moderate$/i);
    if (req.method === 'POST' && modReportMatch) {
      const body = await readJsonBody(req);
      const result = safeMedsStore.moderateReport(modReportMatch[1], body?.decision, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modIndMatch = pathname.match(/^\/api\/admin\/indicators\/([^/]+)\/status$/i);
    if (req.method === 'POST' && modIndMatch) {
      const body = await readJsonBody(req);
      const result = safeMedsStore.updateIndicatorStatus(modIndMatch[1], body?.status, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modAppealMatch = pathname.match(/^\/api\/admin\/appeals\/([^/]+)\/resolve$/i);
    if (req.method === 'POST' && modAppealMatch) {
      const body = await readJsonBody(req);
      const result = safeMedsStore.resolveAppeal(modAppealMatch[1], body?.outcome, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    const modProvMatch = pathname.match(/^\/api\/admin\/providers\/([^/]+)\/moderate$/i);
    if (req.method === 'POST' && modProvMatch) {
      const body = await readJsonBody(req);
      const result = safeMedsStore.moderateProvider(modProvMatch[1], body?.decision, body?.note);
      if (!result.ok) {
        sendJson(res, result.status || 400, { error: result.error });
        return true;
      }
      await safeMedsStore.flush();
      sendJson(res, 200, result);
      return true;
    }

    sendJson(res, 404, { error: 'Admin endpoint not found.' });
    return true;
  }

  return false;
}

export async function handleSafeMedsRequest(req, res) {
  try {
    const handled = await handleSafeMedsApiRequest(req, res);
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

export function startSafeMedsServer(port = PORT, host = HOST) {
  void ensureAngularBuild();
  const server = http.createServer(handleSafeMedsRequest);
  server.listen(port, host, () => {
    console.log(`[SafeMeds Africa] Server listening at http://${host}:${port}`);
  });

  const envPort = Number(process.env.PORT);
  if (!Number.isNaN(envPort) && envPort > 0 && envPort !== port) {
    const directServer = http.createServer(handleSafeMedsRequest);
    directServer.on('error', () => {});
    directServer.listen(envPort, host);
  }

  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startSafeMedsServer(PORT, HOST);
}
