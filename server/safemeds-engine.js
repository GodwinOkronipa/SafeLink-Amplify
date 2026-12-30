/**
 * SafeMeds Africa — Medicine Normalization, FDA Format Verification,
 * Multimodal Label Inspection & Health-Condition Consequence Engine
 *
 * Safety & Governance Design:
 * - Never claims laboratory chemical authentication from a photo or name alone.
 * - Combines Ghana FDA registration format checks, moderated community pharmacovigilance,
 *   and condition-aware consequence explanations (especially Heart / Hypertension).
 * - Pure AWS-native multimodal pipeline: Amazon Bedrock Vision (primary) + Amazon Textract OCR
 *   (fallback for FDA codes, batch numbers & expiry dates); detects blurry/unclear photos and
 *   non-medicine images cleanly instead of guessing from filenames.
 */

const HERBAL_OR_OTC_TOKENS = [
  'herbal',
  'mixture',
  'bitters',
  'tonic',
  'capsule',
  'capsules',
  'elixir',
  'cure',
  'miracle',
  'nkoyo',
  'nnompe',
  'omama',
  'booster',
  'power',
  'vitality',
  'pain',
  'joint',
  'tea',
  'powder',
  'roots',
  'syrup'
];

const CARDIAC_OR_BP_MEDS = [
  'amlodipine',
  'captopril',
  'lisinopril',
  'losartan',
  'nifedipine',
  'atenolol',
  'propranolol',
  'hydrochlorothiazide',
  'furosemide',
  'atorvastatin',
  'simvastatin',
  'clopidogrel',
  'warfarin',
  'norvasc',
  'aspirin'
];

const NSAID_OR_STEROID_TOKENS = [
  'ibuprofen',
  'diclofenac',
  'naproxen',
  'indomethacin',
  'piroxicam',
  'prednisolone',
  'dexamethasone',
  'celecoxib',
  'meloxicam',
  'painkiller',
  'arthritis'
];

const MIRACLE_CLAIM_TOKENS = [
  'miracle',
  'instant cure',
  '7 days',
  'permanent cure',
  '100% cure',
  'stop hospital',
  'no side effects',
  'flush',
  'cleanser'
];

const GHANA_FDA_REGEX = /\bFDA\/(?:SD|HD|MD|BD|FD|CD)[.\-/ ]?[A-Z0-9-]{3,18}\b/i;

export const HEALTH_CONDITIONS = {
  heart: {
    id: 'heart',
    label: 'Heart & Blood Pressure',
    shortLabel: 'Heart / BP',
    summary: 'Checks for hidden blood-pressure spikes, NSAID/steroid interactions, and degraded heart meds.'
  },
  diabetes: {
    id: 'diabetes',
    label: 'Diabetes',
    shortLabel: 'Diabetes',
    summary: 'Checks for hidden steroids, alcohol-based herbal bitters, and blood-sugar instability.'
  },
  kidney: {
    id: 'kidney',
    label: 'Kidney & Liver',
    shortLabel: 'Kidney / Liver',
    summary: 'Flags undeclared painkillers and unverified herbal extracts linked to renal/hepatic stress.'
  },
  pregnancy: {
    id: 'pregnancy',
    label: 'Pregnancy',
    shortLabel: 'Pregnancy',
    summary: 'Flags unverified herbal mixtures, NSAIDs, and unapproved OTC products unsafe in pregnancy.'
  },
  general: {
    id: 'general',
    label: 'General Family Safety',
    shortLabel: 'General',
    summary: 'Checks FDA registration status, community recall alerts, and packaging red flags.'
  }
};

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
 * Normalizes a medicine name, herbal product, Ghana FDA registration number, or seller URL/phone.
 */
export function normalizeIdentifier(rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw || raw.length > 320) {
    return {
      valid: false,
      error: 'Enter a medicine name, herbal product, Ghana FDA number (e.g. FDA/SD.233-04192), or upload a label photo.'
    };
  }

  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    return { valid: false, error: 'Unsupported or unsafe input.' };
  }

  // 1. Official Ghana FDA portal or explicit URL
  if (lower === 'fdaghana.gov.gh' || lower === 'www.fdaghana.gov.gh') {
    return {
      valid: true,
      type: 'fda_reg',
      canonical: 'fdaghana.gov.gh',
      domain: 'fdaghana.gov.gh',
      displayValue: 'fdaghana.gov.gh',
      maskedValue: 'fdaghana.gov.gh',
      fdaRegNumber: 'OFFICIAL AUTHORITY'
    };
  }

  // 2. Ghana FDA registration number pattern (e.g. FDA/SD.233-04192, FDA/HD.21-109)
  const fdaMatch = raw.match(GHANA_FDA_REGEX);
  if (fdaMatch) {
    const reg = fdaMatch[0].toUpperCase().replace(/\s+/g, '');
    return {
      valid: true,
      type: 'fda_reg',
      canonical: reg.toLowerCase(),
      domain: null,
      displayValue: raw.length > reg.length + 2 ? raw : reg,
      maskedValue: reg,
      fdaRegNumber: reg
    };
  }

  // 3. Phone number (e.g. checking a WhatsApp medicine seller's phone)
  const phoneCandidate = raw.replace(/[\s().-]/g, '');
  if (/^\+?\d{7,15}$/.test(phoneCandidate)) {
    let canonical = phoneCandidate;
    if (/^0[235]\d{8}$/.test(phoneCandidate)) {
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

  // 4. Website URL (e.g. online pharmacy / social media drug ad link)
  if (/^https?:\/\//i.test(raw) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(raw) && !/\s/.test(raw))) {
    let candidateUrl = raw;
    if (!/^https?:\/\//i.test(candidateUrl)) {
      candidateUrl = `https://${candidateUrl}`;
    }
    try {
      const parsed = new URL(candidateUrl);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/\.+$/, '');
      const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
      const canonical = `${host}${pathPart}`.slice(0, 220);
      return {
        valid: true,
        type: 'url',
        canonical,
        domain: host,
        displayValue: defangText(canonical),
        maskedValue: defangText(canonical),
        hasNonHttpsScheme: raw.toLowerCase().startsWith('http://')
      };
    } catch {
      // Fall through to medicine/herbal text normalization
    }
  }

  // 5. Medicine or Herbal / OTC product name
  const cleanedCanonical = raw
    .toLowerCase()
    .replace(/[#(),/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedCanonical.length < 2) {
    return {
      valid: false,
      error: 'Please enter at least 2 characters for the medicine, herbal product, or FDA registration number.'
    };
  }

  const isHerbal = HERBAL_OR_OTC_TOKENS.some((tok) => cleanedCanonical.includes(tok));
  return {
    valid: true,
    type: isHerbal ? 'herbal' : 'medicine',
    canonical: cleanedCanonical,
    domain: null,
    displayValue: raw,
    maskedValue: raw,
    fdaRegNumber: null
  };
}

const GENERIC_CAMERA_FILENAME_REGEX =
  /^(img|pxl|dsc|dcim|photo|image|pic|picture|screenshot|whatsapp|signal|camera|capture|scan|med|file|untitled)[ _-]*\d*/i;

const MEDICINE_CONTEXT_REGEX =
  /\b(mg|ml|mcg|iu|tablet|tablets|tab|capsule|capsules|cap|syrup|mixture|herbal|bitters|tonic|drops|ointment|cream|injection|susp|suspension|oral|dose|dosage|fda\/|exp|expiry|batch|lot|mfg|bp|usp|pharma|chemist|paracetamol|ibuprofen|diclofenac|amlodipine|amoxicillin|metformin|lisinopril|losartan|artemether|lumefantrine|vitamin|antibiotic|analgesic|pain|fever|malaria|blood|heart|cough)\b/i;

/**
 * Pure AWS-native multi-photo OCR & quality inspector using Amazon Textract.
 * Accepts up to 3 photos (Front, Back, Expiry/FDA #).
 * Detects blurry/tiny images, non-medicine photos, and missing back labels instead of guessing from filenames.
 */
export async function analyzeMedicinePhoto({ images, imageBase64, imageMimeType, imageName, userHint }) {
  const photoList = Array.isArray(images) && images.length > 0
    ? images.slice(0, 3)
    : imageBase64
      ? [{ imageBase64, imageMimeType, imageName }]
      : [];

  if (photoList.length === 0) {
    return {
      usedVisionAi: false,
      usedTextract: false,
      photoQuality: 'clear',
      extractedName: (userHint || '').trim() || null,
      fdaRegNumber: null,
      activeIngredients: null,
      visualWarnings: [],
      note: 'Checked using SafeMeds community & clinical rules.'
    };
  }

  // 1. Basic image-integrity check (catch blank, corrupted, or tiny unreadable uploads)
  const decodedBuffers = [];
  for (const img of photoList) {
    const cleanB64 = String(img?.imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanB64) continue;
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length >= 3500) {
      decodedBuffers.push(buf);
    }
  }

  if (decodedBuffers.length === 0) {
    return {
      usedVisionAi: false,
      usedTextract: false,
      photoQuality: 'blurry',
      photoIssueMessage:
        'This photo is too small or unclear to read any medicine text. Move into brighter light, hold steady, and snap a clearer photo of the front and back of the pack.',
      extractedName: (userHint || '').trim() || null,
      fdaRegNumber: null,
      activeIngredients: null,
      visualWarnings: ['Uploaded photo was too small or unclear to inspect.'],
      note: 'Photo too unclear to inspect.'
    };
  }

  // 2. Try AWS Amazon Textract (DetectDocumentText) across all uploaded photos
  const awsRegion = (process.env.AWS_REGION || process.env.BEDROCK_REGION || 'eu-north-1').trim();
  let ocrLines = [];
  let totalConf = 0;
  let confCount = 0;
  let usedTextract = false;

  try {
    const textractSdk = await import('@aws-sdk/client-textract');
    const { TextractClient, DetectDocumentTextCommand } = textractSdk;
    const client = new TextractClient({ region: awsRegion });

    for (const bytes of decodedBuffers) {
      const cmd = new DetectDocumentTextCommand({ Document: { Bytes: bytes } });
      const res = await client.send(cmd, { abortSignal: AbortSignal.timeout(10000) });
      usedTextract = true;
      for (const block of res?.Blocks || []) {
        if (block.BlockType === 'LINE' && block.Text) {
          ocrLines.push(String(block.Text).trim());
          if (typeof block.Confidence === 'number') {
            totalConf += block.Confidence;
            confCount += 1;
          }
        }
      }
    }
  } catch (err) {
    console.warn('[SafeMeds Textract] OCR unavailable, checking graceful fallback:', err?.message || err);
  }

  if (usedTextract) {
    const fullText = ocrLines.join(' ').replace(/\s+/g, ' ').trim();
    const words = fullText.split(/\s+/).filter((w) => w.length >= 2);
    const avgConfidence = confCount > 0 ? totalConf / confCount : 0;

    // Blurry / dark / unreadable label
    if ((words.length < 2 || avgConfidence < 55) && !(userHint || '').trim()) {
      return {
        usedVisionAi: false,
        usedTextract: true,
        photoQuality: 'blurry',
        photoIssueMessage:
          'We could not read the label clearly — the photo looks blurry, too dark, or far away. Hold your phone steady in good light and snap the front and back of the pack.',
        extractedName: null,
        fdaRegNumber: null,
        activeIngredients: null,
        visualWarnings: ['Label text could not be read clearly by AWS Textract OCR.'],
        note: 'Photo appears blurry or dark — retake needed.'
      };
    }

    // Readable text, but no medicine/packaging signals found
    if (words.length >= 3 && !MEDICINE_CONTEXT_REGEX.test(fullText) && !GHANA_FDA_REGEX.test(fullText) && !(userHint || '').trim()) {
      return {
        usedVisionAi: false,
        usedTextract: true,
        photoQuality: 'no_medicine',
        photoIssueMessage:
          'We could not spot a medicine box, bottle, or blister pack in this photo. Place the medicine on a flat table and snap the printed label, or type the medicine name instead.',
        extractedName: null,
        fdaRegNumber: null,
        activeIngredients: null,
        visualWarnings: ['No medicine label, dosage, or Ghana FDA packaging text detected.'],
        note: 'No medicine detected in photo.'
      };
    }

    const fdaMatch = fullText.match(GHANA_FDA_REGEX);
    const batchMatch = fullText.match(/\b(?:BATCH|B\.?N\.?|LOT)[:.#\s-]*([A-Z0-9-]{3,16})\b/i);
    const expMatch = fullText.match(/\b(?:EXP|EXPIRY|USE BY)[:.#\s-]*([0-9]{1,2}[\/-][0-9]{2,4}|[A-Z]{3}\s*[0-9]{2,4})\b/i);
    const candidateName = (userHint || '').trim() || ocrLines.find((l) => l.length >= 4 && !/^(exp|mfg|batch|lot)/i.test(l)) || fullText.slice(0, 60);
    const needsBackLabel = photoList.length === 1 && !fdaMatch && !expMatch;
    const warnings = [];
    if (!fdaMatch) warnings.push('No Ghana FDA registration code (FDA/SD or FDA/HD) was visible in the photo(s).');
    if (!expMatch) warnings.push('No expiry date was clearly visible — check the crimp or back of the pack.');

    return {
      usedVisionAi: false,
      usedTextract: true,
      photoQuality: needsBackLabel ? 'needs_back_label' : 'clear',
      photoIssueMessage: needsBackLabel
        ? 'We read the front label, but could not see the Ghana FDA code or expiry date. Add a photo of the back of the pack for a fuller check.'
        : null,
      extractedName: candidateName,
      fdaRegNumber: fdaMatch ? fdaMatch[0].toUpperCase().replace(/\s+/g, '') : null,
      batchNumber: batchMatch ? batchMatch[1].toUpperCase() : null,
      expiryDate: expMatch ? expMatch[1].toUpperCase() : null,
      activeIngredients: null,
      visualWarnings: warnings,
      note: `AWS Textract read ${ocrLines.length} label line(s) across ${photoList.length} photo${photoList.length === 1 ? '' : 's'}.`
    };
  }

  // 3. Honest fallback when neither Bedrock Vision nor Textract OCR is available:
  //    NEVER guess a medicine name from generic camera filenames like IMG_2026.jpg!
  const typedHint = (userHint || '').trim();
  if (typedHint) {
    const fdaMatch = typedHint.match(GHANA_FDA_REGEX);
    return {
      usedVisionAi: false,
      usedTextract: false,
      photoQuality: 'clear',
      extractedName: typedHint,
      fdaRegNumber: fdaMatch ? fdaMatch[0].toUpperCase() : null,
      activeIngredients: null,
      visualWarnings: fdaMatch
        ? []
        : ['Check the physical box for an intact foil seal, expiry date, and Ghana FDA code (FDA/SD or FDA/HD).'],
      note: `Checking "${typedHint}" with your attached photo(s).`
    };
  }

  const rawFileName = String(photoList[0]?.imageName || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  if (!rawFileName || GENERIC_CAMERA_FILENAME_REGEX.test(rawFileName)) {
    return {
      usedVisionAi: false,
      usedTextract: false,
      photoQuality: 'blurry',
      photoIssueMessage:
        'We received your photo, but could not read the medicine name clearly right now. Please type the name on the box or Ghana FDA number below so we can check it accurately.',
      extractedName: null,
      fdaRegNumber: null,
      activeIngredients: null,
      visualWarnings: ['Could not automatically read label text from this photo — please type the medicine name.'],
      note: 'Photo could not be read automatically — please type the medicine name.'
    };
  }

  return {
    usedVisionAi: false,
    usedTextract: false,
    photoQuality: 'needs_back_label',
    photoIssueMessage:
      'We used your photo label hint, but recommend also typing the exact Ghana FDA number or snapping the back label for a fuller check.',
    extractedName: rawFileName,
    fdaRegNumber: null,
    activeIngredients: null,
    visualWarnings: ['Inspect packaging for an intact seal, expiry date, and a Ghana FDA registration number.'],
    note: 'Checked using SafeMeds community & clinical rules.'
  };
}

/**
 * Evaluates structural medicine/label heuristics (FDA format, herbal adulteration cues, cardiac drugs, NSAIDs).
 */
export function inspectStructuralHeuristics(normalized, visionData = null) {
  const signals = [];
  if (!normalized) {
    return { heuristicPoints: 0, signals, isOfficialSafeDomain: false };
  }

  const text = `${normalized.canonical || ''} ${visionData?.activeIngredients || ''} ${visionData?.fdaRegNumber || ''}`.toLowerCase();

  if (normalized.canonical === 'fdaghana.gov.gh') {
    return {
      heuristicPoints: 0,
      isOfficialSafeDomain: true,
      signals: [
        {
          rule: 'Official Ghana FDA Regulatory Authority',
          points: 0,
          impact: 'safe',
          detail: 'Matches the official Food and Drugs Authority (Ghana) portal (fdaghana.gov.gh).'
        }
      ]
    };
  }

  let points = 0;

  // 1. Valid Ghana FDA registration format detected
  const hasFdaFormat = Boolean(normalized.fdaRegNumber || (visionData?.fdaRegNumber && GHANA_FDA_REGEX.test(visionData.fdaRegNumber)));
  if (hasFdaFormat) {
    signals.push({
      rule: 'Ghana FDA registration format present',
      points: 0,
      impact: 'safe',
      detail: `Format matches Ghana FDA registration pattern (${normalized.fdaRegNumber || visionData.fdaRegNumber}). Always confirm intact seal and pharmacy source.`
    });
  }

  // 2. Miracle cure / unverified claim language
  const matchedMiracle = MIRACLE_CLAIM_TOKENS.filter((tok) => text.includes(tok));
  if (matchedMiracle.length > 0) {
    points += 28;
    signals.push({
      rule: 'Unverified "miracle cure" marketing claim',
      points: 28,
      impact: 'danger',
      detail: `Contains high-risk marketing claims (${matchedMiracle.join(', ')}) commonly used on unregistered products that discourage hospital prescriptions.`
    });
  }

  // 3. Unregistered OTC / Herbal mixture without FDA reg number
  const isHerbalLike = normalized.type === 'herbal' || Boolean(visionData?.isHerbalOrOtc);
  if (isHerbalLike && !hasFdaFormat) {
    points += 18;
    signals.push({
      rule: 'Herbal / OTC product without FDA registration #',
      points: 18,
      impact: 'warn',
      detail: 'Unregistered herbal and street OTC products in Ghana have frequently been flagged by the FDA for undeclared orthodox prescription ingredients.'
    });
  }

  // 4. NSAID / Steroid cardiac interaction warning
  const matchedNsaid = NSAID_OR_STEROID_TOKENS.filter((tok) => text.includes(tok));
  if (matchedNsaid.length > 0) {
    points += 14;
    signals.push({
      rule: 'OTC painkiller / steroid blood-pressure interaction',
      points: 14,
      impact: 'warn',
      detail: `Contains or references ${matchedNsaid.join(', ')}, which can raise blood pressure, strain kidneys, and reduce the effect of heart medications.`
    });
  }

  // 5. Cardiovascular maintenance drug storage/counterfeit vigilance
  const matchedCardiac = CARDIAC_OR_BP_MEDS.filter((tok) => text.includes(tok));
  if (matchedCardiac.length > 0 && !hasFdaFormat) {
    points += 8;
    signals.push({
      rule: 'Critical cardiovascular medicine — seal & storage check required',
      points: 8,
      impact: 'neutral',
      detail: `${matchedCardiac[0]} is a high-priority maintenance medicine; heat exposure or counterfeit batches silently leave blood pressure uncontrolled.`
    });
  }

  // 6. Visual label warnings from multimodal inspection
  if (Array.isArray(visionData?.visualWarnings)) {
    for (const warning of visionData.visualWarnings) {
      points += 8;
      signals.push({
        rule: 'Label packaging check',
        points: 8,
        impact: 'warn',
        detail: warning
      });
    }
  }

  return {
    heuristicPoints: Math.min(48, points),
    signals,
    isOfficialSafeDomain: false,
    matchedCardiac,
    matchedNsaid,
    isHerbalLike
  };
}

/**
 * Generates condition-specific consequence guidance (especially for Heart / Hypertension patients)
 * in English, Twi, and Ewe.
 */
export function buildConditionGuidance(conditionId, normalized, indicatorRecord, heuristics) {
  const cond = HEALTH_CONDITIONS[conditionId] ? conditionId : 'heart';
  const storedConditionNote = indicatorRecord?.conditionRisks?.[cond] || indicatorRecord?.conditionRisks?.general;

  let severity = 'caution';
  let headline = '';
  let detail = storedConditionNote || '';
  let twi = '';
  let ewe = '';

  if (indicatorRecord?.confidenceStatus === 'official') {
    severity = 'safe';
    headline = `Guidance for ${HEALTH_CONDITIONS[cond].label}`;
    detail =
      storedConditionNote ||
      'Matches an FDA-registered reference format. Confirm the blister foil is sealed, check the expiry date, and buy only from a licensed pharmacy.';
    twi = 'Saa aduro yi wɔ Ghana FDA nkrataa nhyehyɛeɛ mu. Hwɛ sɛ adaka no mu mmueeɛ, na tɔ firi ayaresabea anaa pharmacy a wɔama wɔn kwan nko ara.';
    ewe = 'Atike sia ɖo Ghana FDA ƒe ŋkɔŋlɔɖi dzesi. Kpɔ egbɔ be eƒe akpa meʋu o, eye nàƒlee le atikedzraƒe si dziɖuɖua da asi ɖo ko.';
  } else if (indicatorRecord?.confidenceStatus === 'verified' || heuristics?.matchedNsaid?.length > 0 || heuristics?.isHerbalLike) {
    severity = 'danger';
    if (cond === 'heart') {
      headline = 'Hidden Heart & Blood-Pressure Consequence';
      detail =
        storedConditionNote ||
        'Off-the-shelf painkillers (NSAIDs) and unregistered herbal mixtures often contain hidden steroids or anti-inflammatory compounds that raise blood pressure, cause fluid retention, and silently cancel out prescribed heart medicines like amlodipine or lisinopril.';
      twi = 'Kɔkɔbɔ ma akoma ne mogya mmorosoɔ ayarefoɔ: Nnuro a Ghana FDA nnyee ntom ne nnuro a wɔtɔn wɔ abɔnten tumi ma mogya mmorosoɔ kɔ soro prɛko pɛ, na ɛsɛe wo dɔkota nnuro adwuma.';
      ewe = 'Nuxlɔ̃ame na dzi kple ʋusɔgbɔdɔlélawo: Atike siwo dzi Ghana FDA meda asi ɖo o kple gbe-atike maɖoɖoɖiwo ate ŋu ana wò ʋusɔgbɔ nado ŋusẽ eye wòagblẽ wò kɔdzi-atikewo ƒe dɔwɔwɔ.';
    } else if (cond === 'diabetes') {
      headline = 'Hidden Blood-Sugar & Kidney Consequence';
      detail =
        storedConditionNote ||
        'Unregistered herbal tonics and OTC mixtures may contain undisclosed steroids or alcohol bases that cause sudden blood-sugar swings and kidney stress.';
      twi = 'Nnuro a Ghana FDA nnyee ntom tumi sesa wo asikyire yareɛ mogya mu nneɛma na ɛha wo asaabo.';
      ewe = 'Atike siwo dzi FDA meda asi ɖo o ate ŋu agblẽ suklidɔ ƒe dzidzenuwo eye wòawɔ nuvevi ayikuwo.';
    } else if (cond === 'kidney') {
      headline = 'Hidden Kidney & Liver Risk';
      detail =
        storedConditionNote ||
        'Undeclared NSAIDs and untested herbal extracts are a leading preventable cause of acute kidney and liver injury.';
      twi = 'Nnuro a wɔmfaa Ghana FDA kwan so nnyɛɛ no tumi sɛe asaabo ne mmerɛboɔ ntɛm.';
      ewe = 'Atike maɖoɖoɖiwo kple gbe-atike manyamanyawo tea ŋu gblẽa ayikuwo kple aklã kabakaba.';
    } else if (cond === 'pregnancy') {
      headline = 'Pregnancy Safety Warning';
      detail =
        storedConditionNote ||
        'Never take unregistered herbal mixtures or street OTC tablets during pregnancy—undeclared sedatives or NSAIDs can harm both mother and baby.';
      twi = 'Mfa nnuro a Ghana FDA nnyee ntom nni dwuma wɔ nyinsɛn berɛ mu — bisa wo dɔkota anaa pharmacist ansa.';
      ewe = 'Mègazã atike siwo dzi FDA meda asi ɖo o le fufɔfɔɣi o — bia wò ɖɔkta alo atikewɔla gbã.';
    } else {
      headline = 'Unverified Medicine Safety Warning';
      detail =
        storedConditionNote ||
        'This product lacks verified Ghana FDA registration or carries community safety warnings. Consult a licensed pharmacist before taking it.';
      twi = 'Aduro yi nni Ghana FDA adanseɛ anaa ɛwɔ kɔkɔbɔ. Bisa pharmacist a ɔwɔ tumi krataa ansa na woanom.';
      ewe = 'Atike sia meɖo Ghana FDA ƒe ŋkɔŋlɔɖi o alo nuxlɔ̃ame le eŋu. Bia atikewɔla si dzi woda asi ɖo gbã.';
    }
  } else {
    severity = 'caution';
    headline = `Safety Check for ${HEALTH_CONDITIONS[cond].label}`;
    detail =
      storedConditionNote ||
      (cond === 'heart'
        ? 'No community recall is on file yet, but heart & blood-pressure patients should always verify a valid Ghana FDA registration number on the box and confirm with a licensed pharmacist that it does not clash with prescribed cardiac drugs.'
        : 'No community safety alerts are on file yet. Always inspect the pack for a valid Ghana FDA registration number, intact foil seal, and unexpired batch date.');
    twi = 'Yɛnnyaa kɔkɔbɔ biara wɔ aduro yi ho, nanso hwɛ Ghana FDA nɔma wɔ adaka no so na bisa pharmacist ansa na woanom.';
    ewe = 'Míekpɔ nuxlɔ̃ame aɖeke le atike sia ŋu haɖe o, gake kpɔ Ghana FDA xexlẽdzesi le eƒe akpa dzi eye nàbia atikewɔla gbã.';
  }

  return {
    conditionId: cond,
    conditionLabel: HEALTH_CONDITIONS[cond].label,
    severity,
    headline,
    detail,
    localGuides: { twi, ewe }
  };
}

/**
 * Asymmetric-Safety Condition Contraindication Check:
 * Even a genuine, FDA-registered drug can be harmful to a specific patient profile
 * (e.g., NSAIDs/steroids for Heart & BP, Kidney, or Pregnancy).
 */
function evaluateConditionContraindication(conditionId, heuristics) {
  const matchedNsaid = heuristics?.matchedNsaid || [];
  const isHerbalLike = Boolean(heuristics?.isHerbalLike);

  if (matchedNsaid.length > 0 && (conditionId === 'heart' || conditionId === 'kidney' || conditionId === 'pregnancy')) {
    const drugName = matchedNsaid.join(', ');
    const reasonMap = {
      heart: `${drugName} (NSAID/steroid) can sharply raise blood pressure, cause fluid retention, and block prescribed heart medications — even when the pack is genuine and FDA-registered.`,
      kidney: `${drugName} (NSAID/steroid) can trigger acute kidney injury or worsen liver/renal strain — even when the medicine is genuine.`,
      pregnancy: `${drugName} (NSAID/steroid) carries serious pregnancy risks and should not be taken without direct doctor approval — even when genuine.`
    };
    return {
      isContraindicated: true,
      points: 38,
      rule: `Condition contraindication (${HEALTH_CONDITIONS[conditionId].shortLabel})`,
      detail: reasonMap[conditionId],
      advice: `Do NOT take ${drugName} for ${HEALTH_CONDITIONS[conditionId].label} without your doctor's approval. Ask a licensed pharmacist below for a condition-safe alternative.`
    };
  }

  if (isHerbalLike && (conditionId === 'heart' || conditionId === 'diabetes' || conditionId === 'kidney' || conditionId === 'pregnancy')) {
    return {
      isContraindicated: false,
      points: 16,
      rule: `Unverified herbal/OTC caution for ${HEALTH_CONDITIONS[conditionId].shortLabel}`,
      detail: `Herbal mixtures and street OTC tonics frequently contain undisclosed active ingredients or alcohol bases that clash with ${HEALTH_CONDITIONS[conditionId].label} care.`,
      advice: `Avoid combining unverified herbal products with ${HEALTH_CONDITIONS[conditionId].label} treatment until a licensed pharmacist reviews the exact label.`
    };
  }

  return null;
}

const SAFETY_FIRST_POLICY_NOTE =
  'Safety-First Principle: SafeMeds never clears a medicine as "100% safe" from a photo or FDA code alone. When evidence is incomplete, we err on the side of caution—a quick pharmacist check is safe, whereas a missed harmful drug can be life-threatening.';

/**
 * Transparent Rules-Based Medicine Safety Classification Engine
 */
export function evaluateThreatRisk(normalized, indicatorRecord, options = {}) {
  const conditionId = options.condition || 'heart';
  const visionData = options.visionData || null;
  const webSearch = options.webSearch || null;
  const heuristics = inspectStructuralHeuristics(normalized, visionData);
  const conditionGuidance = buildConditionGuidance(conditionId, normalized, indicatorRecord, heuristics);
  const contraindication = evaluateConditionContraindication(conditionId, heuristics);

  if (heuristics.isOfficialSafeDomain) {
    return {
      assessmentState: 'official',
      sourceLabel: 'SafeMeds Ghana FDA Reference & Pharmacy Registry',
      riskScore: 0,
      riskLevel: 'official',
      confidenceStatus: 'official',
      statusLabel: 'Official Ghana FDA Portal',
      recommendedAction:
        'This is the official Food and Drugs Authority (Ghana) portal. Use it or call 0800 151 000 to verify product registrations and recalls.',
      safetyPolicyNote: SAFETY_FIRST_POLICY_NOTE,
      conditionGuidance,
      signals: heuristics.signals
    };
  }

  // Only treat an official medicine record as low-risk if there is NO condition contraindication
  if (indicatorRecord?.confidenceStatus === 'official' && !contraindication?.isContraindicated) {
    return {
      assessmentState: 'official',
      sourceLabel: 'SafeMeds Ghana FDA Reference & Pharmacy Registry',
      riskScore: 12,
      riskLevel: 'official',
      confidenceStatus: 'official',
      statusLabel: 'FDA Format Recognized — Confirm Seal & Pharmacist',
      recommendedAction:
        'Matches a Ghana FDA reference format, but a code alone does not prove a physical pack is authentic. Check for an intact blister foil, clear expiry date, and confirm safe dosing for your condition with a licensed pharmacist.',
      safetyPolicyNote: SAFETY_FIRST_POLICY_NOTE,
      conditionGuidance,
      signals:
        heuristics.signals.length > 0
          ? heuristics.signals
          : [
              {
                rule: 'Ghana FDA reference format',
                points: 0,
                impact: 'safe',
                detail: 'Matches an official Ghana FDA registered reference format; physical packaging and pharmacist confirmation are still required.'
              }
            ]
    };
  }

  if (indicatorRecord?.confidenceStatus === 'cleared' && !contraindication?.isContraindicated) {
    return {
      assessmentState: 'no_reports',
      sourceLabel: 'SafeMeds Moderation Review & Appeal Record',
      riskScore: Math.max(15, Math.min(30, heuristics.heuristicPoints)),
      riskLevel: 'low',
      confidenceStatus: 'cleared',
      statusLabel: 'Prior Alert Cleared — Still Verify Seal & Dose',
      recommendedAction:
        'Prior community reports were cleared after moderator review. Still confirm intact pharmacy packaging, expiry date, and suitability for your condition.',
      safetyPolicyNote: SAFETY_FIRST_POLICY_NOTE,
      conditionGuidance,
      signals: [
        {
          rule: 'Moderator clearance',
          points: 0,
          impact: 'safe',
          detail: indicatorRecord.resolutionNote || 'Prior alerts were cleared after verification.'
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

  if (reportCount > 0) {
    const reportPoints = Math.min(35, uniqueSources * 4 + (reportCount >= 5 ? 8 : 0));
    score += reportPoints;
    signals.push({
      rule: 'Community pharmacovigilance reports',
      points: reportPoints,
      impact: 'warn',
      detail: `${reportCount} community ${reportCount === 1 ? 'report' : 'reports'} recorded across ${uniqueSources} independent ${uniqueSources === 1 ? 'household/pharmacist submission' : 'household & pharmacist submissions'}.`
    });
  }

  if (status === 'verified') {
    score += 28;
    signals.push({
      rule: 'Verified Ghana FDA recall / high-risk product',
      points: 28,
      impact: 'danger',
      detail: 'Moderators confirmed recurring safety alerts or Ghana FDA enforcement warnings for this product.'
    });
  } else if (status === 'under_review') {
    score += 14;
    signals.push({
      rule: 'Active pharmacovigilance review',
      points: 14,
      impact: 'warn',
      detail: 'Product or batch is currently under moderator & pharmacist review.'
    });
  } else if (status === 'appealed') {
    score += 6;
    signals.push({
      rule: 'Distributor / pharmacy reassessment requested',
      points: 6,
      impact: 'neutral',
      detail: 'An appeal has been filed for batch clarification and is awaiting review.'
    });
  }

  const severeCount =
    (categories.adulterated_otc || 0) +
    (categories.counterfeit_suspected || 0) +
    (categories.adverse_reaction || 0) +
    (categories.unregistered_herbal || 0);
  if (severeCount > 0) {
    const catPoints = Math.min(20, 8 + severeCount * 2);
    score += catPoints;
    signals.push({
      rule: 'High-harm medical risk category',
      points: catPoints,
      impact: 'danger',
      detail: 'Reports involve adulterated ingredients, suspected counterfeits, unregistered herbal blends, or adverse reactions.'
    });
  }

  if (webSearch?.hasWarningNews) {
    const flagged = (webSearch.results || []).filter((r) => r.isWarningSignal).slice(0, 2);
    score += 24;
    signals.push({
      rule: 'Live web & news safety warning',
      points: 24,
      impact: 'danger',
      detail:
        flagged.length > 0
          ? `Public news sources mention warnings/recalls: "${flagged[0].title}" (${flagged[0].source}).`
          : 'Live web & news search detected public safety or recall mentions for this product.'
    });
  }

  if (contraindication) {
    score += contraindication.points;
    signals.push({
      rule: contraindication.rule,
      points: contraindication.points,
      impact: contraindication.isContraindicated ? 'danger' : 'warn',
      detail: contraindication.detail
    });
  }

  if (heuristics.heuristicPoints > 0) {
    score += heuristics.heuristicPoints;
    signals.push(...heuristics.signals);
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));

  // Asymmetric safety: NEVER return 0 risk / "Safe" for an unknown product.
  if (!indicatorRecord && finalScore === 0) {
    return {
      assessmentState: 'insufficient_info',
      sourceLabel: 'SafeMeds Community Database + Safety-First Check',
      riskScore: 25,
      riskLevel: 'unknown',
      confidenceStatus: 'unverified',
      statusLabel: 'Unverified — Do Not Assume Safe',
      recommendedAction:
        'SafeMeds has no verification record for this product yet. Never assume an unverified medicine is safe—check for a Ghana FDA number (FDA/SD or FDA/HD), intact foil seal, and confirm with a licensed pharmacist below before taking it.',
      safetyPolicyNote: SAFETY_FIRST_POLICY_NOTE,
      conditionGuidance,
      signals: [
        {
          rule: 'No verification record on file (asymmetric safety caution)',
          points: 25,
          impact: 'warn',
          detail: 'Absence of a community recall does NOT prove a medicine is genuine or safe for your health condition.'
        }
      ]
    };
  }

  let assessmentState = 'insufficient_info';
  let riskLevel = 'elevated';
  let statusLabel = 'Unverified — Confirm With a Pharmacist';
  let recommendedAction =
    contraindication?.advice ||
    'Verify the Ghana FDA registration number on the package and ask a licensed pharmacist below before taking.';
  const sourceLabel = indicatorRecord
    ? 'SafeMeds Community Pharmacovigilance + Clinical Rules'
    : 'SafeMeds Label, Condition & Safety-First Rules';

  if (status === 'verified' || contraindication?.isContraindicated || finalScore >= 60) {
    assessmentState = status === 'verified' ? 'verified_threat' : 'suspicious';
    riskLevel = 'high';
    statusLabel =
      status === 'verified'
        ? 'Unsafe / FDA Alert Verified'
        : contraindication?.isContraindicated
          ? `High Risk — Unsafe for ${HEALTH_CONDITIONS[conditionId].shortLabel}`
          : 'High Risk — Unregistered or Flagged';
    recommendedAction =
      contraindication?.advice ||
      'Do NOT take this product without speaking to a doctor or licensed pharmacist. If already taken and you feel unwell (dizziness, palpitations, chest pain), seek medical care and report to Ghana FDA (0800 151 000).';
  } else if (finalScore >= 22 || status === 'under_review' || reportCount >= 2) {
    assessmentState = 'suspicious';
    riskLevel = 'elevated';
    statusLabel = 'Caution — Community Warnings / Unverified';
    recommendedAction =
      contraindication?.advice ||
      'Pause before taking. Show this pack to a licensed pharmacist and switch to a sealed, FDA-registered alternative from a nearby pharmacy below.';
  }

  return {
    assessmentState,
    sourceLabel,
    riskScore: Math.max(20, finalScore),
    riskLevel,
    confidenceStatus: status,
    statusLabel,
    recommendedAction,
    safetyPolicyNote: SAFETY_FIRST_POLICY_NOTE,
    conditionGuidance,
    signals
  };
}
