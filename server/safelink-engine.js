/**
 * SafeLink Africa — Identifier Normalization, Defanging & Rules-Based Risk Engine
 *
 * Security & Privacy Design:
 * - Never performs outbound HTTP requests or fetches user-supplied URLs.
 * - Defangs URLs and domains so links are never accidentally clickable in UI or reports.
 * - Transparent rules-based risk scoring (no unvalidated AI claims).
 */

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'work',
  'loan',
  'win',
  'club',
  'icu'
]);

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'shorturl.at'
]);

const BRAND_LURE_TOKENS = [
  'momo',
  'mtn',
  'telecel',
  'vodafone',
  'airteltigo',
  'ecobank',
  'gcb',
  'stanbic',
  'calbank',
  'fidelity',
  'prize',
  'claim',
  'reward',
  'bonus',
  'scholarship',
  'grant',
  'verify',
  'reversal',
  'unlock',
  'suspend',
  'urgent',
  'wallet',
  'gra-tax',
  'csa-alert'
];

const OFFICIAL_SAFE_DOMAINS = new Set([
  'csa.gov.gh',
  'www.csa.gov.gh',
  'dpc.gov.gh',
  'app.dpc.gov.gh',
  'mtn.com.gh',
  'telecel.com.gh',
  'police.gov.gh',
  'bog.gov.gh',
  'internetsociety.org'
]);

export function defangText(value) {
  return String(value || '')
    .trim()
    .replace(/^https:\/\//i, 'hxxps://')
    .replace(/^http:\/\//i, 'hxxp://')
    .replace(/\./g, '[.]');
}

export function maskPhoneForPublic(normalizedPhone) {
  const digits = String(normalizedPhone || '').replace(/[^\d+]/g, '');
  if (digits.length < 8) return digits;
  const prefix = digits.slice(0, 6);
  const suffix = digits.slice(-4);
  return `${prefix} *** ${suffix}`;
}

export function formatPhoneReadable(normalizedPhone) {
  const cleaned = String(normalizedPhone || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+233') && cleaned.length === 13) {
    return `+233 ${cleaned.slice(4, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  }
  return cleaned;
}

/**
 * Normalizes a user-supplied URL, domain, or phone number without making network calls.
 */
export function normalizeIdentifier(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw || raw.length > 320) {
    return { valid: false, error: 'Please enter a URL, domain, or phone number (max 320 characters).' };
  }

  // Reject dangerous or non-network schemes immediately
  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return { valid: false, error: 'Unsupported or unsafe URI scheme.' };
  }

  // Check if input looks like a phone number (starts with +, or 0 followed by 9 digits, or mostly digits)
  const phoneCandidate = raw.replace(/[\s().-]/g, '');
  if (/^\+?\d{7,15}$/.test(phoneCandidate)) {
    let canonical = phoneCandidate;
    if (/^0[235]\d{8}$/.test(phoneCandidate)) {
      // Ghana national format -> E.164 +233
      canonical = `+233${phoneCandidate.slice(1)}`;
    } else if (/^233[235]\d{8}$/.test(phoneCandidate)) {
      canonical = `+${phoneCandidate}`;
    } else if (!canonical.startsWith('+')) {
      canonical = `+${canonical}`;
    }

    return {
      valid: true,
      type: 'phone',
      canonical,
      displayValue: formatPhoneReadable(canonical),
      maskedValue: maskPhoneForPublic(canonical),
      domain: null
    };
  }

  // Otherwise parse as URL or domain
  let candidateUrl = raw;
  // Re-fang if user pasted a defanged URL like hxxps://example[.]com
  candidateUrl = candidateUrl
    .replace(/^hxxps:\/\//i, 'https://')
    .replace(/^hxxp:\/\//i, 'http://')
    .replace(/\[\.\]/g, '.');

  if (!/^https?:\/\//i.test(candidateUrl)) {
    candidateUrl = `https://${candidateUrl}`;
  }

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return {
      valid: false,
      error: 'Enter a valid website link (e.g. example-prize-claim.com) or phone number (e.g. +233 24 000 4192).'
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only http:// and https:// web links can be checked.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (!host || (!host.includes('.') && !/^\d{1,3}(\.\d{1,3}){3}$/.test(host))) {
    return {
      valid: false,
      error: 'Please enter a full domain name (such as example.com) or a valid phone number.'
    };
  }

  const normalizedDomain = host.startsWith('www.') ? host.slice(4) : host;
  const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
  const canonical = `${normalizedDomain}${pathPart}`.slice(0, 220);

  return {
    valid: true,
    type: 'url',
    canonical,
    domain: normalizedDomain,
    displayValue: defangText(canonical),
    maskedValue: defangText(canonical),
    hasNonHttpsScheme: raw.toLowerCase().startsWith('http://'),
    rawPath: pathPart
  };
}

/**
 * Evaluates structural heuristics for URLs/domains (strictly offline string analysis).
 */
export function inspectStructuralHeuristics(normalized) {
  const signals = [];
  if (!normalized || normalized.type !== 'url' || !normalized.domain) {
    return { heuristicPoints: 0, signals };
  }

  const domain = normalized.domain;
  if (OFFICIAL_SAFE_DOMAINS.has(domain) || OFFICIAL_SAFE_DOMAINS.has(`www.${domain}`)) {
    return {
      heuristicPoints: 0,
      isOfficialSafeDomain: true,
      signals: [
        {
          rule: 'Official Verified Channel',
          points: 0,
          impact: 'safe',
          detail: `${domain} matches a verified public-interest or official Ghanaian institutional domain.`
        }
      ]
    };
  }

  let points = 0;

  // 1. IP literal host
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
    points += 24;
    signals.push({
      rule: 'IP-address web host',
      points: 24,
      impact: 'warn',
      detail: 'Uses a raw numeric IP address instead of a registered domain name.'
    });
  }

  // 2. Punycode lookalike
  if (domain.includes('xn--')) {
    points += 22;
    signals.push({
      rule: 'Internationalized lookalike (Punycode)',
      points: 22,
      impact: 'warn',
      detail: 'Domain uses xn-- encoding, sometimes used to mimic familiar brand spellings.'
    });
  }

  // 3. Suspicious / high-abuse TLD
  const parts = domain.split('.');
  const tld = parts[parts.length - 1] || '';
  if (SUSPICIOUS_TLDS.has(tld)) {
    points += 14;
    signals.push({
      rule: 'High-abuse top-level domain',
      points: 14,
      impact: 'warn',
      detail: `Uses the .${tld} extension, which appears frequently in short-lived phishing campaigns.`
    });
  }

  // 4. URL shortener masking destination
  if (URL_SHORTENERS.has(domain)) {
    points += 15;
    signals.push({
      rule: 'Shortened redirect link',
      points: 15,
      impact: 'warn',
      detail: 'Shortened URLs conceal the final destination website until opened.'
    });
  }

  // 5. Lookalike Ghana brand / lure keywords
  const fullTarget = normalized.canonical.toLowerCase();
  const matchedTokens = BRAND_LURE_TOKENS.filter((token) => fullTarget.includes(token));
  if (matchedTokens.length > 0) {
    const tokenPoints = Math.min(26, 12 + (matchedTokens.length - 1) * 7);
    points += tokenPoints;
    signals.push({
      rule: 'Impersonation or lure keywords',
      points: tokenPoints,
      impact: 'warn',
      detail: `Contains high-risk lure or impersonation terms (${matchedTokens.slice(0, 3).join(', ')}).`
    });
  }

  // 6. Excessive hyphens or subdomains
  const hyphenCount = (domain.match(/-/g) || []).length;
  if (hyphenCount >= 2 || parts.length >= 4) {
    points += 10;
    signals.push({
      rule: 'Complex hyphenated domain structure',
      points: 10,
      impact: 'warn',
      detail: 'Multiple hyphens or deep subdomains are commonly used to mimic trusted portals.'
    });
  }

  // 7. Cleartext HTTP
  if (normalized.hasNonHttpsScheme) {
    points += 8;
    signals.push({
      rule: 'Unencrypted HTTP link',
      points: 8,
      impact: 'warn',
      detail: 'Uses unencrypted http:// rather than https://.'
    });
  }

  return { heuristicPoints: Math.min(45, points), signals, isOfficialSafeDomain: false };
}

/**
 * Transparent Rules-Based Risk Classification Engine
 *
 * Factors weighed:
 * 1. Number of independent community reports
 * 2. Moderation / verification status
 * 3. Threat category severity
 * 4. Recency & reassessment window
 * 5. Structural URL heuristics
 */
export function evaluateThreatRisk(normalized, indicatorRecord) {
  const heuristics = inspectStructuralHeuristics(normalized);

  // Official verified domain override
  if (
    heuristics.isOfficialSafeDomain ||
    indicatorRecord?.confidenceStatus === 'official'
  ) {
    return {
      assessmentState: 'official',
      sourceLabel: 'SafeLink Verified Institutional Directory',
      riskScore: 0,
      riskLevel: 'official',
      confidenceStatus: 'official',
      statusLabel: 'Official verified channel',
      recommendedAction: 'Official resource — still verify URL spelling before entering sensitive details.',
      signals:
        heuristics.signals.length > 0
          ? heuristics.signals
          : [
              {
                rule: 'Official Verified Channel',
                points: 0,
                impact: 'safe',
                detail: 'Recognized public-interest or Ghanaian institutional support channel.'
              }
            ]
    };
  }

  if (indicatorRecord?.confidenceStatus === 'cleared') {
    return {
      assessmentState: 'no_reports',
      sourceLabel: 'SafeLink Moderation Review & Appeal Record',
      riskScore: Math.min(15, heuristics.heuristicPoints),
      riskLevel: 'low',
      confidenceStatus: 'cleared',
      statusLabel: 'No active warnings (Cleared after review)',
      recommendedAction:
        'Prior reports were cleared after review. Still avoid sharing PINs, OTPs, or Mobile Money approvals.',
      signals: [
        {
          rule: 'Moderator clearance',
          points: 0,
          impact: 'safe',
          detail: indicatorRecord.resolutionNote || 'An appeal or reassessment cleared prior community reports.'
        },
        ...heuristics.signals
      ]
    };
  }

  const signals = [];
  let score = 0;

  const reportCount = indicatorRecord?.reportCount || 0;
  const uniqueSources = indicatorRecord?.independentReporterCount || reportCount;
  const status = indicatorRecord?.confidenceStatus || 'unverified';
  const categories = indicatorRecord?.categoryBreakdown || {};

  // Factor 1: Independent reports
  if (reportCount > 0) {
    const reportPoints = Math.min(35, uniqueSources * 4 + (reportCount >= 5 ? 8 : 0));
    score += reportPoints;
    signals.push({
      rule: 'Independent community reports',
      points: reportPoints,
      impact: 'warn',
      detail: `${reportCount} community ${reportCount === 1 ? 'report' : 'reports'} recorded across ${uniqueSources} independent ${uniqueSources === 1 ? 'submission' : 'submissions'}.`
    });
  }

  // Factor 2: Moderation verification status
  if (status === 'verified') {
    score += 24;
    signals.push({
      rule: 'Moderator-verified threat pattern',
      points: 24,
      impact: 'danger',
      detail: 'Human moderators reviewed supporting details and verified recurring harm indicators.'
    });
  } else if (status === 'under_review') {
    score += 12;
    signals.push({
      rule: 'Active moderation review',
      points: 12,
      impact: 'warn',
      detail: 'Indicator is currently under human moderation review.'
    });
  } else if (status === 'appealed') {
    score += 6;
    signals.push({
      rule: 'Under appeal reassessment',
      points: 6,
      impact: 'neutral',
      detail: 'A dispute/appeal has been filed and is awaiting moderator reassessment.'
    });
  }

  // Factor 3: High-severity categories
  const severeCount =
    (categories.financial_scam || 0) +
    (categories.impersonation || 0) +
    (categories.harassment_blackmail || 0) +
    (categories.online_harassment || 0) +
    (categories.phishing || 0) +
    (categories.suspicious_website || 0);
  if (severeCount > 0) {
    const catPoints = Math.min(18, 8 + severeCount * 2);
    score += catPoints;
    signals.push({
      rule: 'Threat category severity',
      points: catPoints,
      impact: 'warn',
      detail: 'Reports involve high-harm patterns (financial/MoMo fraud, phishing, impersonation, or harassment).'
    });
  }

  // Factor 4: Recency of reports
  if (indicatorRecord?.lastReportedAt) {
    const ageDays = Math.max(
      0,
      (Date.now() - new Date(indicatorRecord.lastReportedAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (ageDays <= 30) {
      score += 10;
      signals.push({
        rule: 'Recent activity (within 30 days)',
        points: 10,
        impact: 'warn',
        detail: 'Reported recently; active threat campaigns tend to cluster in short windows.'
      });
    } else if (ageDays > 90) {
      score = Math.max(0, score - 12);
      signals.push({
        rule: 'Aging report window (> 90 days)',
        points: -12,
        impact: 'neutral',
        detail: 'Older report scheduled for periodic reassessment (numbers/domains can change hands).'
      });
    }
  }

  // Factor 5: Structural URL heuristics
  if (heuristics.heuristicPoints > 0) {
    score += heuristics.heuristicPoints;
    signals.push(...heuristics.signals);
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));

  if (!indicatorRecord && finalScore === 0) {
    return {
      assessmentState: 'no_reports',
      sourceLabel: 'SafeLink Moderated Database + Offline URL/Phone Check',
      riskScore: 0,
      riskLevel: 'unknown',
      confidenceStatus: 'unverified',
      statusLabel: 'No known reports found',
      recommendedAction:
        'No known reports does not mean this is guaranteed safe. Still avoid sharing PINs, OTPs, or Mobile Money approvals.',
      signals: [
        {
          rule: 'Database & format check',
          points: 0,
          impact: 'neutral',
          detail: 'No prior SafeLink community reports match this identifier, and no structural lookalike patterns were detected.'
        }
      ]
    };
  }

  let assessmentState = 'insufficient_info';
  let riskLevel = 'low';
  let statusLabel = 'Insufficient information';
  let recommendedAction =
    'Limited unverified information is available. Confirm identity independently via an official channel before engaging.';
  const sourceLabel = indicatorRecord
    ? 'SafeLink Moderated Community Reports' + (heuristics.heuristicPoints > 0 ? ' + URL Structure Check' : '')
    : 'Offline URL Structure Check (No community reports yet)';

  if (status === 'verified' || finalScore >= 65) {
    assessmentState = status === 'verified' ? 'verified_threat' : 'suspicious';
    riskLevel = 'high';
    statusLabel = status === 'verified' ? 'Verified threat indicator' : 'Suspicious activity reported';
    recommendedAction =
      normalized.type === 'url'
        ? 'Do not open or enter personal details, OTPs, or Mobile Money PINs.'
        : 'Do not send Mobile Money, share verification codes, or continue unverified calls.';
  } else if (finalScore >= 25 || status === 'under_review' || reportCount >= 2) {
    assessmentState = 'suspicious';
    riskLevel = 'elevated';
    statusLabel = 'Suspicious activity reported';
    recommendedAction =
      normalized.type === 'url'
        ? 'Do not open until independently verified through an official website.'
        : 'Treat requests for money, prizes, or urgent codes with caution.';
  } else if (status === 'appealed' || reportCount === 1 || finalScore > 0) {
    assessmentState = 'insufficient_info';
    riskLevel = 'low';
    statusLabel = 'Insufficient information';
    recommendedAction =
      'Only limited or appealed signals exist so far. Verify through an official source before trusting.';
  }

  return {
    assessmentState,
    sourceLabel,
    riskScore: finalScore,
    riskLevel,
    confidenceStatus: status,
    statusLabel,
    recommendedAction,
    signals
  };
}
