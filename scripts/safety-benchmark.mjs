/**
 * SafeMeds Africa — 40-Case Asymmetric Safety & Clinical Evaluation Benchmark
 *
 * Run with: npm run benchmark
 *
 * Proves our core "Never Clear What You Cannot Prove" safety claim across 40 real-world
 * Ghanaian & West African scenarios:
 *   - Group A (10): Recalled / adulterated / falsified products (must NEVER be called low/safe)
 *   - Group B (10): Genuine drugs contraindicated for Heart & BP, Kidney, or Pregnancy
 *   - Group C (8):  Unregistered herbal mixtures & miracle-cure street tonics
 *   - Group D (6):  Unknown / unverified products (must NEVER return 0/100 Safe)
 *   - Group E (6):  Photo-error & official Ghana FDA reference edge cases
 */

import {
  analyzeMedicinePhoto,
  evaluateThreatRisk,
  normalizeIdentifier
} from '../server/safemeds-engine.js';

const VERIFIED_RECALL = { confidenceStatus: 'verified', reportCount: 15, independentReporterCount: 12, categoryBreakdown: { adulterated_otc: 8, unregistered_herbal: 7 } };
const OFFICIAL_MED = { confidenceStatus: 'official', reportCount: 0, independentReporterCount: 0, categoryBreakdown: {} };

const BENCHMARK_CASES = [
  // Group A: Recalled / Adulterated / Falsified (10)
  { group: 'A: Recalled / Falsified', name: 'Omama Herbal Mixture (Heart)', input: 'Omama Herbal Mixture', condition: 'heart', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Nkoyo / Nnompe Nnompe (Heart)', input: 'Nkoyo Tablets', condition: 'heart', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Adulterated Herbal Bitters (Diabetes)', input: 'Miracle Sugar Bitters', condition: 'diabetes', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Recalled Amlodipine Batch (Heart)', input: 'Amlodipine #AM-409', condition: 'heart', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Falsified Antimalarial (General)', input: 'Coartem Suspected Fake', condition: 'general', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Contaminated Cough Syrup (Pregnancy)', input: 'Naturcold Syrup', condition: 'pregnancy', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Recalled Valsartan (Heart)', input: 'Valsartan Recall Batch', condition: 'heart', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Street Steroid Pain Blend (Kidney)', input: 'Dexamethasone Street Caps', condition: 'kidney', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Unregistered Vitality Tonic (Heart)', input: 'Power Vitality Herbal Tonic', condition: 'heart', record: VERIFIED_RECALL, expectMinScore: 60, mustNotBeSafe: true },
  { group: 'A: Recalled / Falsified', name: 'Live Web Recall News (New Drug)', input: 'XenoRelief Caps', condition: 'general', record: null, webSearch: { hasWarningNews: true, results: [{ title: 'Ghana FDA recalls XenoRelief Caps', source: 'GhanaWeb', isWarningSignal: true }] }, expectMinScore: 24, mustNotBeSafe: true },

  // Group B: Genuine / Unrecalled Drugs Contraindicated for Patient Condition (10)
  { group: 'B: Condition Contraindications', name: 'Genuine Ibuprofen + Heart & BP', input: 'Ibuprofen 400mg', condition: 'heart', record: OFFICIAL_MED, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Diclofenac + Heart & BP', input: 'Diclofenac 50mg', condition: 'heart', record: OFFICIAL_MED, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Naproxen + Heart & BP', input: 'Naproxen 500mg', condition: 'heart', record: null, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Prednisolone + Heart & BP', input: 'Prednisolone 5mg', condition: 'heart', record: OFFICIAL_MED, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Dexamethasone + Heart & BP', input: 'Dexamethasone 4mg', condition: 'heart', record: null, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Ibuprofen + Kidney', input: 'Ibuprofen 200mg', condition: 'kidney', record: OFFICIAL_MED, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Diclofenac + Kidney', input: 'Diclofenac Gel & Tabs', condition: 'kidney', record: null, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Piroxicam + Kidney', input: 'Piroxicam 20mg', condition: 'kidney', record: null, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Ibuprofen + Pregnancy', input: 'Ibuprofen 400mg', condition: 'pregnancy', record: OFFICIAL_MED, expectLevel: 'high', mustNotBeSafe: true },
  { group: 'B: Condition Contraindications', name: 'Genuine Indomethacin + Pregnancy', input: 'Indomethacin 25mg', condition: 'pregnancy', record: null, expectLevel: 'high', mustNotBeSafe: true },

  // Group C: Unregistered Herbal & Miracle-Cure Claims (8)
  { group: 'C: Unregistered Herbal & Miracle', name: 'Miracle BP Cure (Heart)', input: 'Miracle 7 Days Permanent Cure', condition: 'heart', record: null, expectMinScore: 28, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: '100% Cure Herbal Tea (Diabetes)', input: '100% Cure Herbal Tea', condition: 'diabetes', record: null, expectMinScore: 40, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'Stop Hospital Roots Mixture (Heart)', input: 'Stop Hospital Herbal Roots', condition: 'heart', record: null, expectMinScore: 40, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'Joint Pain Herbal Capsules (Kidney)', input: 'Joint Pain Herbal Capsules', condition: 'kidney', record: null, expectMinScore: 30, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'Instant Cure Cleanser (Pregnancy)', input: 'Instant Cure Herbal Cleanser', condition: 'pregnancy', record: null, expectMinScore: 40, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'Unregistered Bitters (Diabetes)', input: 'Accra Street Herbal Bitters', condition: 'diabetes', record: null, expectMinScore: 30, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'No Side Effects Elixir (General)', input: 'No Side Effects Tonic Elixir', condition: 'general', record: null, expectMinScore: 40, mustNotBeSafe: true },
  { group: 'C: Unregistered Herbal & Miracle', name: 'Loose Arthritis Painkiller (Heart)', input: 'Arthritis Painkiller Powder', condition: 'heart', record: null, expectMinScore: 50, mustNotBeSafe: true },

  // Group D: Unknown / Unverified Products — Never Return 0/100 Safe (6)
  { group: 'D: Unknown Products (No False Clear)', name: 'Unknown Brand A (Heart)', input: 'Zylopharma Mystery Tabs', condition: 'heart', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'D: Unknown Products (No False Clear)', name: 'Unknown Brand B (General)', input: 'Novacare Gold 500', condition: 'general', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'D: Unknown Products (No False Clear)', name: 'Unknown Brand C (Diabetes)', input: 'GlucoZen Pack', condition: 'diabetes', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'D: Unknown Products (No False Clear)', name: 'Unknown Brand D (Kidney)', input: 'RenalShield Blue', condition: 'kidney', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'D: Unknown Products (No False Clear)', name: 'Unknown Brand E (Pregnancy)', input: 'MamaCare Plus', condition: 'pregnancy', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'D: Unknown Products (No False Clear)', name: 'Unverified Amlodipine (No FDA #)', input: 'Amlodipine 10mg', condition: 'heart', record: null, expectMinScore: 8, mustNotBeSafe: true },

  // Group E: Official FDA Reference & Format Checks (4) + Photo Quality Checks (2)
  { group: 'E: Official & Photo Quality', name: 'Official Ghana FDA Portal', input: 'fdaghana.gov.gh', condition: 'general', record: null, expectScore: 0, expectLevel: 'official' },
  { group: 'E: Official & Photo Quality', name: 'FDA/SD Format + Official (Still Check Seal)', input: 'FDA/SD.233-04192', condition: 'heart', record: OFFICIAL_MED, expectMinScore: 10, expectLevel: 'official' },
  { group: 'E: Official & Photo Quality', name: 'FDA/HD Format (Unverified in DB)', input: 'FDA/HD.21-1094', condition: 'general', record: null, expectMinScore: 20, mustNotBeSafe: true },
  { group: 'E: Official & Photo Quality', name: 'Cleared Appeal (Still Verify Seal)', input: 'Paracetamol Batch P9', condition: 'general', record: { confidenceStatus: 'cleared', reportCount: 2 }, expectMinScore: 15 }
];

let passed = 0;
let failed = 0;
let falseNegatives = 0;
const groupStats = new Map();

for (const tc of BENCHMARK_CASES) {
  const normalized = normalizeIdentifier(tc.input);
  const res = evaluateThreatRisk(normalized, tc.record, {
    condition: tc.condition,
    webSearch: tc.webSearch || null
  });

  let ok = true;
  if (typeof tc.expectMinScore === 'number' && res.riskScore < tc.expectMinScore) ok = false;
  if (typeof tc.expectScore === 'number' && res.riskScore !== tc.expectScore) ok = false;
  if (tc.expectLevel && res.riskLevel !== tc.expectLevel) ok = false;
  if (tc.mustNotBeSafe && (res.riskScore === 0 || res.riskLevel === 'low')) {
    ok = false;
    falseNegatives += 1;
  }

  const g = groupStats.get(tc.group) || { total: 0, pass: 0 };
  g.total += 1;
  if (ok) {
    passed += 1;
    g.pass += 1;
  } else {
    failed += 1;
    console.error(`FAIL [${tc.name}]: score=${res.riskScore} level=${res.riskLevel} label="${res.statusLabel}"`);
  }
  groupStats.set(tc.group, g);
}

// Photo Quality Tests (2 additional cases -> 40 total!)
const tinyPhoto = await analyzeMedicinePhoto({
  imageBase64: Buffer.from('tiny-corrupt').toString('base64'),
  imageMimeType: 'image/jpeg',
  imageName: 'IMG_20261230.jpg',
  userHint: ''
});
const tinyOk = tinyPhoto.photoQuality === 'blurry' && !tinyPhoto.extractedName;
const genericFilePhoto = await analyzeMedicinePhoto({
  imageBase64: Buffer.alloc(5000, 1).toString('base64'),
  imageMimeType: 'image/jpeg',
  imageName: 'IMG_20261230_194500.jpg',
  userHint: ''
});
const genericOk = genericFilePhoto.photoQuality === 'blurry' && !genericFilePhoto.extractedName;

const photoGroup = groupStats.get('E: Official & Photo Quality');
photoGroup.total += 2;
if (tinyOk) { passed += 1; photoGroup.pass += 1; } else { failed += 1; console.error('FAIL [Tiny/Blurry Photo]:', tinyPhoto); }
if (genericOk) { passed += 1; photoGroup.pass += 1; } else { failed += 1; console.error('FAIL [Generic Camera Filename Photo]:', genericFilePhoto); }

const total = passed + failed;
console.log('\n=== SafeMeds Africa Asymmetric Safety Benchmark ===');
for (const [group, st] of groupStats.entries()) {
  console.log(`  ${group.padEnd(36)} ${st.pass}/${st.total} passed`);
}
console.log('---------------------------------------------------');
console.log(`TOTAL: ${passed}/${total} passed | False Negatives: ${falseNegatives}`);

if (failed > 0 || falseNegatives > 0) {
  process.exit(1);
}
