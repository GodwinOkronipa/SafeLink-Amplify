import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  evaluateThreatRisk,
  normalizeIdentifier
} from './safemeds-engine.js';
import { getPgPool, getLastDbError, isPostgresConfigured } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'safemeds-store.json');

const SESSION_SECRET = process.env.SAFEMEDS_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export const GHANA_FDA_CHANNELS = {
  organization: 'Food and Drugs Authority (Ghana FDA)',
  phoneAndSms: '0800 151 000 (Toll-Free) · SMS 4015',
  whatsapp: '055 111 2224',
  email: 'fda@fda.gov.gh',
  website: 'https://fdaghana.gov.gh',
  dataProtectionAct: 'Public Health Act, 2012 (Act 851) & Data Protection Act (Act 843)'
};

// Keep alias export for backwards compatibility
export const GHANA_CSA_CHANNELS = GHANA_FDA_CHANNELS;

export const BUSINESS_PLANS = [
  {
    id: 'verified_pharmacy',
    name: 'Verified Pharmacy Listing',
    monthlyFeeGhs: 250,
    audience: 'Licensed retail pharmacies & OTCMS',
    highlight: false,
    features: [
      'Pharmacy Council / Ghana FDA license verification badge',
      'List up to 25 FDA-registered medicines & refills',
      'Appear as a safe verified alternative when nearby users scan unregistered drugs',
      'Direct phone & WhatsApp refill inquiries'
    ]
  },
  {
    id: 'featured_consult',
    name: 'Featured Pharmacist / Consultationist',
    monthlyFeeGhs: 600,
    audience: 'Tele-pharmacists, chronic-care pharmacies & clinics',
    highlight: true,
    features: [
      'Everything in Verified Pharmacy Listing',
      'Priority placement on Heart, Hypertension & Diabetes safety checks',
      'Offer paid 1-on-1 medication interaction & caregiver cabinet audits',
      'Monthly anonymized regional safety demand insights'
    ]
  },
  {
    id: 'enterprise_shield',
    name: 'Distributor & Brand Shield',
    monthlyFeeGhs: 2500,
    audience: 'Registered importers, manufacturers & hospital networks',
    highlight: false,
    features: [
      'Unlimited FDA-registered batch listings & official packaging references',
      'Real-time alerts when community users report suspected fakes of your batch',
      'Dedicated appeal & batch-clarification channel with moderators',
      'Regional pharmacovigilance & storage-degradation heatmaps'
    ]
  }
];

function daysAgoIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function daysFromNowIso(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function createInitialSeedData() {
  const indicators = [
    {
      id: 'med-omama-herbal',
      type: 'herbal',
      canonical: 'omama herbal mixture',
      domain: null,
      displayValue: 'Omama Herbal Mixture',
      maskedValue: 'Omama Herbal Mixture',
      confidenceStatus: 'verified',
      reportCount: 24,
      independentReporterCount: 19,
      categoryBreakdown: { adulterated_otc: 14, unregistered_herbal: 10 },
      primaryCategory: 'adulterated_otc',
      channels: ['Open Market', 'Commercial Bus', 'WhatsApp / Social Media'],
      region: 'Greater Accra & Ashanti Region',
      isIllustrativeExample: true,
      summary:
        'Subject of Ghana FDA enforcement action after lab tests found hidden orthodox prescription drugs (including diazepam and undisclosed analgesics) dissolved into a product marketed as pure herbal.',
      lastReportedAt: daysAgoIso(1),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(90),
      resolutionNote: 'Confirmed Ghana FDA safety recall — adulteration with undeclared orthodox drugs.',
      fdaRegNumber: 'UNREGISTERED / RECALLED',
      activeIngredients: 'Undeclared orthodox APIs (reported diazepam / analgesics)',
      manufacturer: 'Unlicensed producer',
      batchNumber: null,
      conditionRisks: {
        heart:
          'Dangerous for heart & blood-pressure patients: undeclared painkillers and sedatives can spike blood pressure, mask chest warning signs, and clash with prescribed cardiac drugs.',
        diabetes: 'Unmeasured hidden compounds can destabilize blood sugar and strain kidneys.',
        kidney: 'Adulterated herbal mixtures carry high risk of acute kidney and liver injury.',
        pregnancy: 'Strictly unsafe during pregnancy due to undeclared sedatives/pharmaceuticals.',
        general: 'Do not consume. Product has been flagged for undeclared prescription ingredients.'
      }
    },
    {
      id: 'med-nkoyo-tablets',
      type: 'herbal',
      canonical: 'nkoyo nnompe nnompe tablets',
      domain: null,
      displayValue: 'Nkoyo / Nnompe Nnompe (Street OTC Pain Tablets)',
      maskedValue: 'Nkoyo / Nnompe Nnompe',
      confidenceStatus: 'verified',
      reportCount: 18,
      independentReporterCount: 15,
      categoryBreakdown: { adulterated_otc: 11, unregistered_herbal: 7 },
      primaryCategory: 'adulterated_otc',
      channels: ['Street Peddler', 'Commercial Bus', 'Open Market'],
      region: 'Volta Region & Greater Accra',
      isIllustrativeExample: true,
      summary:
        'Frequently peddled on commercial buses and open markets for body pain and vitality without valid Ghana FDA registration. Street samples have repeatedly tested positive for undeclared potent prescription NSAIDs and steroids.',
      lastReportedAt: daysAgoIso(2),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(60),
      resolutionNote: 'Verified high-risk unregistered street OTC product — FDA Ghana public warning.',
      fdaRegNumber: 'NONE (Unregistered)',
      activeIngredients: 'Undeclared NSAIDs / steroids (variable street dosage)',
      manufacturer: 'Unknown / Street-peddled',
      batchNumber: null,
      conditionRisks: {
        heart:
          'CRITICAL CARDIAC RISK: Hidden NSAIDs and steroids cause fluid retention, sudden blood-pressure spikes, and can cancel out antihypertensives like amlodipine or lisinopril.',
        diabetes: 'Hidden steroids can cause dangerous blood-sugar surges.',
        kidney: 'Unmeasured NSAID doses severely stress kidney filtration, especially alongside BP meds.',
        pregnancy: 'Unsafe in pregnancy — hidden NSAIDs and steroids harm fetal development.',
        general: 'Avoid unlabelled street tablets sold on buses or markets; ask a licensed pharmacist for FDA-registered relief.'
      }
    },
    {
      id: 'med-amlodipine-batch',
      type: 'medicine',
      canonical: 'amlodipine 10mg batch am-409',
      domain: null,
      displayValue: 'Amlodipine 10mg (Suspected Batch #AM-409)',
      maskedValue: 'Amlodipine 10mg · Batch #AM-409',
      confidenceStatus: 'under_review',
      reportCount: 9,
      independentReporterCount: 8,
      categoryBreakdown: { counterfeit_suspected: 5, degraded_storage: 4 },
      primaryCategory: 'counterfeit_suspected',
      channels: ['Unlicensed Chemical Shop', 'Open Market'],
      region: 'Volta Region (Ho & Sogakope)',
      isIllustrativeExample: true,
      summary:
        'Community members and caregivers reported loose blister strips sold without outer cartons or moisture-barrier foil, accompanied by persistent uncontrolled blood pressure readings.',
      lastReportedAt: daysAgoIso(2),
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(30),
      resolutionNote: 'Under pharmacist & FDA referral review for suspected substandard/heat-degraded antihypertensive batch.',
      fdaRegNumber: 'Missing outer carton / unverified',
      activeIngredients: 'Amlodipine besylate 10mg (potency unverified)',
      manufacturer: 'Unverified distributor',
      batchNumber: 'AM-409',
      conditionRisks: {
        heart:
          'HIGH SILENT RISK: Under-dosed or heat-degraded amlodipine leaves blood pressure dangerously high even when you take every pill daily—raising stroke and heart-failure risk.',
        diabetes: 'Uncontrolled hypertension accelerates diabetic kidney and vascular damage.',
        kidney: 'High uncontrolled blood pressure directly damages kidney vessels.',
        pregnancy: 'Consult your doctor before taking any antihypertensive during pregnancy.',
        general: 'Only buy blood-pressure refills in sealed moisture-barrier packs from verified licensed pharmacies.'
      }
    },
    {
      id: 'med-miracle-bp-tea',
      type: 'herbal',
      canonical: 'miracle bp cure herbal bitters',
      domain: null,
      displayValue: 'Miracle BP Cure Herbal Bitters (WhatsApp Ad)',
      maskedValue: 'Miracle BP Cure Herbal Bitters',
      confidenceStatus: 'under_review',
      reportCount: 7,
      independentReporterCount: 6,
      categoryBreakdown: { unregistered_herbal: 5, adverse_reaction: 2 },
      primaryCategory: 'unregistered_herbal',
      channels: ['WhatsApp / Social Media', 'Phone Delivery'],
      region: 'Greater Accra & Eastern Region',
      isIllustrativeExample: true,
      summary:
        'Promoted on WhatsApp promising to permanently cure hypertension in 7 days and urging patients to stop taking hospital prescriptions. No Ghana FDA registration number listed on bottle.',
      lastReportedAt: daysAgoIso(3),
      lastReviewedAt: daysAgoIso(2),
      reassessAfter: daysFromNowIso(45),
      resolutionNote: null,
      fdaRegNumber: 'UNREGISTERED',
      activeIngredients: 'Unverified botanical blend + alcohol base',
      manufacturer: 'Unverified WhatsApp seller',
      batchNumber: null,
      conditionRisks: {
        heart:
          'EXTREME RISK: Stopping prescribed blood-pressure medication for an unregistered herbal cure can trigger rebound hypertensive crisis or stroke within days.',
        diabetes: 'Alcohol-based bitters can cause unpredictable hypoglycemia with diabetes medicines.',
        kidney: 'Unverified herbal extracts have caused acute kidney toxicity in chronic-care patients.',
        pregnancy: 'Contains unverified herbs and alcohol — avoid during pregnancy.',
        general: 'Never stop hospital prescriptions based on WhatsApp miracle-cure claims.'
      }
    },
    {
      id: 'med-norvasc-verified',
      type: 'fda_reg',
      canonical: 'fda/sd.233-04192',
      domain: null,
      displayValue: 'FDA/SD.233-04192 · Amlodipine 5mg (Licensed Pharmacy Pack)',
      maskedValue: 'FDA/SD.233-04192 · Amlodipine 5mg',
      confidenceStatus: 'official',
      reportCount: 0,
      independentReporterCount: 0,
      categoryBreakdown: {},
      primaryCategory: 'official',
      channels: ['Licensed Pharmacy'],
      region: 'National (Ghana FDA Registry)',
      isIllustrativeExample: true,
      summary:
        'Illustrative verified Ghana FDA allopathic registration format for sealed moisture-barrier Amlodipine 5mg dispensed through licensed pharmacies.',
      lastReportedAt: null,
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(365),
      resolutionNote: 'Matches Ghana FDA registration format; always confirm intact seal, expiry date, and pharmacist counseling.',
      fdaRegNumber: 'FDA/SD.233-04192',
      activeIngredients: 'Amlodipine besylate 5mg',
      manufacturer: 'Licensed Pharmaceutical Manufacturer',
      batchNumber: 'NV-2026-08',
      conditionRisks: {
        heart:
          'Standard first-line blood-pressure medicine when prescribed by a doctor and bought sealed from a licensed pharmacy. Never mix with unverified OTC painkillers without checking.',
        general: 'Verify intact blister foil, expiry date, and pharmacy receipt before use.'
      }
    },
    {
      id: 'med-fda-official',
      type: 'fda_reg',
      canonical: 'fdaghana.gov.gh',
      domain: 'fdaghana.gov.gh',
      displayValue: 'Food and Drugs Authority (Ghana FDA Official Portal)',
      maskedValue: 'fdaghana.gov.gh',
      confidenceStatus: 'official',
      reportCount: 0,
      independentReporterCount: 0,
      categoryBreakdown: {},
      primaryCategory: 'official',
      channels: ['Official Authority'],
      region: 'National (Ghana)',
      isIllustrativeExample: false,
      summary:
        'Official Food and Drugs Authority (Ghana) medicine registry and adverse-event reporting authority. Toll-free: 0800 151 000 · WhatsApp: 055 111 2224 · SMS: 4015.',
      lastReportedAt: null,
      lastReviewedAt: daysAgoIso(1),
      reassessAfter: daysFromNowIso(365),
      resolutionNote: 'Official national medicines regulatory authority under Public Health Act, 2012 (Act 851).',
      fdaRegNumber: 'OFFICIAL AUTHORITY',
      activeIngredients: 'National Regulatory Verification Portal',
      manufacturer: 'Food and Drugs Authority Ghana',
      batchNumber: null,
      conditionRisks: {
        heart: 'Use the official Ghana FDA hotline (0800 151 000) or WhatsApp (055 111 2224) to report suspected counterfeit cardiac drugs.',
        general: 'Official national authority for verifying registered allopathic and herbal medicines in Ghana.'
      }
    }
  ];

  const reports = [
    {
      id: 'rep-med-101',
      referenceCode: 'SM-2026-101',
      indicatorId: 'med-amlodipine-batch',
      identifierType: 'medicine',
      canonicalIdentifier: 'amlodipine 10mg batch am-409',
      displayIdentifier: 'Amlodipine 10mg · Batch #AM-409',
      category: 'degraded_storage',
      channel: 'Unlicensed Chemical Shop',
      region: 'Sogakope, Volta Region',
      summary:
        'Bought loose blister strips for my father without an outer box; tablets looked slightly discolored and his evening blood pressure stayed above 160/100.',
      evidenceTypes: ['Blister pack photo', 'Missing outer box', 'No FDA reg number'],
      isAnonymous: true,
      hasPrivateFollowUp: false,
      moderationStatus: 'pending',
      createdAt: daysAgoIso(1),
      reviewedAt: null,
      moderatorNote: null
    },
    {
      id: 'rep-med-102',
      referenceCode: 'SM-2026-102',
      indicatorId: 'med-miracle-bp-tea',
      identifierType: 'herbal',
      canonicalIdentifier: 'miracle bp cure herbal bitters',
      displayIdentifier: 'Miracle BP Cure Herbal Bitters',
      category: 'unregistered_herbal',
      channel: 'WhatsApp / Social Media',
      region: 'Greater Accra',
      summary:
        'Seller in a family WhatsApp group claimed this herbal bottle replaces hospital heart pills in 7 days. Bottle has no FDA registration number or ingredient list.',
      evidenceTypes: ['Label photo', 'No FDA reg number', 'WhatsApp claim'],
      isAnonymous: false,
      hasPrivateFollowUp: true,
      moderationStatus: 'pending',
      createdAt: daysAgoIso(2),
      reviewedAt: null,
      moderatorNote: null
    }
  ];

  const appeals = [
    {
      id: 'app-med-201',
      referenceCode: 'APL-2026-201',
      indicatorId: 'med-amlodipine-batch',
      identifierDisplay: 'Amlodipine 10mg · Batch #AM-409',
      reason:
        'Authorized regional distributor requests clarity that sealed cartons from licensed pharmacies are unaffected; issue appears restricted to loose open-air strips.',
      status: 'pending',
      createdAt: daysAgoIso(1),
      resolvedAt: null,
      resolutionNote: null
    }
  ];

  const providers = [
    {
      id: 'prov-accra-heart',
      businessName: 'Accra Heart & Care Pharmacy',
      providerType: 'pharmacy',
      licenseNumber: 'PCG-ACC-4821',
      licenseBody: 'Pharmacy Council Ghana',
      tier: 'featured_consult',
      monthlyFeeGhs: 600,
      region: 'Greater Accra',
      city: 'Osu, Accra',
      specialty: 'Cardiovascular & Chronic Disease Refills',
      services: [
        'Temperature-controlled BP & heart refills',
        '1-on-1 pharmacist interaction check',
        'Same-day family caregiver delivery'
      ],
      featuredProducts: [
        'Amlodipine 5mg/10mg (FDA Verified)',
        'Lisinopril 10mg (Sealed Foil)',
        'Atorvastatin 20mg',
        'Home BP Monitors'
      ],
      consultationFee: 'Free with refill · GHS 40 consult',
      contactPhone: '+233 30 278 4410',
      contactEmail: 'care@accraheartpharmacy.example',
      verificationStatus: 'verified',
      bio: 'Licensed retail & chronic-care pharmacy specializing in verified cold-chain cardiovascular, hypertension, and diabetes prescriptions.',
      createdAt: daysAgoIso(6),
      verifiedAt: daysAgoIso(5),
      moderatorNote: 'License verified against Pharmacy Council Ghana directory.'
    },
    {
      id: 'prov-dr-mensah',
      businessName: 'Pharm. Esi Mensah — Tele-Pharmacist',
      providerType: 'pharmacist',
      licenseNumber: 'PCG-RPH-9104',
      licenseBody: 'Pharmacy Council Ghana',
      tier: 'featured_consult',
      monthlyFeeGhs: 600,
      region: 'National (Remote & Accra)',
      city: 'Accra / WhatsApp Video',
      specialty: 'Drug-Herb Interaction & Elder Medication Review',
      services: [
        '15-min family medication cabinet audit',
        'Heart & hypertension OTC interaction review',
        'Twi, Ewe & English patient counseling'
      ],
      featuredProducts: ['Medication Reconciliation Plan', 'Caregiver Refill Verification Checklist'],
      consultationFee: 'GHS 50 / 15-min consult',
      contactPhone: '+233 24 550 8821',
      contactEmail: 'esi.mensah@safemedspartners.example',
      verificationStatus: 'verified',
      bio: 'Registered clinical pharmacist helping families audit parents’ prescription, OTC, and herbal medicines for hidden cardiac interactions.',
      createdAt: daysAgoIso(5),
      verifiedAt: daysAgoIso(4),
      moderatorNote: 'Registered Pharmacist credentials confirmed.'
    },
    {
      id: 'prov-volta-med',
      businessName: 'Volta Care Licensed Pharmacy',
      providerType: 'pharmacy',
      licenseNumber: 'PCG-VLT-2190',
      licenseBody: 'Pharmacy Council Ghana',
      tier: 'verified_pharmacy',
      monthlyFeeGhs: 250,
      region: 'Volta Region',
      city: 'Ho & Sogakope',
      specialty: 'Essential Medicines & Community Counseling',
      services: [
        'FDA-registered allopathic & certified herbal stock',
        'Blood pressure checks',
        'Sealed blister-pack verification'
      ],
      featuredProducts: ['Amlodipine 5mg', 'Losartan 50mg', 'Metformin 500mg', 'FDA-registered Antimalarials'],
      consultationFee: 'GHS 20 BP check · Free counseling',
      contactPhone: '+233 36 202 5184',
      contactEmail: 'info@voltacarepharm.example',
      verificationStatus: 'verified',
      bio: 'Community-trusted licensed pharmacy serving Ho, Sogakope, and surrounding Volta communities with verified essential medicines.',
      createdAt: daysAgoIso(4),
      verifiedAt: daysAgoIso(3),
      moderatorNote: 'Pharmacy Council license verified.'
    },
    {
      id: 'prov-korle-cardio',
      businessName: 'Korle-Bu Area Cardiac & Med Clinic',
      providerType: 'clinic',
      licenseNumber: 'HEFRA-ACC-1142',
      licenseBody: 'HeFRA & Ghana Medical & Dental Council',
      tier: 'featured_consult',
      monthlyFeeGhs: 600,
      region: 'Greater Accra',
      city: 'Korle-Bu, Accra',
      specialty: 'Hypertension & Heart Risk Management',
      services: [
        'Cardiology medication review',
        'ECG & blood-pressure optimization',
        'Post-adverse-reaction clinical triage'
      ],
      featuredProducts: ['Comprehensive Heart & Medication Review Package'],
      consultationFee: 'GHS 150 / specialist review',
      contactPhone: '+233 30 266 9033',
      contactEmail: 'clinic@korlecardio.example',
      verificationStatus: 'verified',
      bio: 'Outpatient cardiology and internal medicine practice helping hypertensive patients transition safely off unverified OTC products.',
      createdAt: daysAgoIso(3),
      verifiedAt: daysAgoIso(2),
      moderatorNote: 'HeFRA facility license verified.'
    },
    {
      id: 'prov-kumasi-pending',
      businessName: 'Ashanti Wellness Herbal & Pharmacy Hub',
      providerType: 'pharmacy',
      licenseNumber: 'PCG-ASH-7730',
      licenseBody: 'Pharmacy Council Ghana',
      tier: 'verified_pharmacy',
      monthlyFeeGhs: 250,
      region: 'Ashanti Region',
      city: 'Kumasi',
      specialty: 'FDA-Registered Herbal & Orthodox Medicines',
      services: ['FDA-registered herbal medicines only', 'Pharmacist screening before dispensing'],
      featuredProducts: ['FDA-Certified Herbal Bitters', 'Essential Hypertension Refills'],
      consultationFee: 'GHS 30 consult',
      contactPhone: '+233 32 204 8891',
      contactEmail: 'hello@ashantiwellness.example',
      verificationStatus: 'pending',
      bio: 'Application awaiting Pharmacy Council license verification by SafeMeds moderators.',
      createdAt: daysAgoIso(1),
      verifiedAt: null,
      moderatorNote: null
    }
  ];

  const auditLog = [
    {
      id: 'log-med-1',
      timestamp: daysAgoIso(1),
      action: 'verified_recall',
      target: 'Omama Herbal Mixture',
      note: 'Verified against Ghana FDA public alert for undeclared orthodox drug adulteration.'
    },
    {
      id: 'log-med-2',
      timestamp: daysAgoIso(1),
      action: 'verified_provider',
      target: 'Accra Heart & Care Pharmacy',
      note: 'Verified Pharmacy Council Ghana license PCG-ACC-4821 and approved Featured Consultationist listing.'
    }
  ];

  return {
    adminCredentialHash: null,
    indicators,
    reports,
    appeals,
    providers,
    auditLog
  };
}

class SafeMedsStore {
  constructor() {
    this.state = this.loadState();
    this.storageMode = isPostgresConfigured() ? 'postgres-pending' : 'json';
    this.pendingWrites = [];
    this.lastSyncAt = 0;
  }

  getStorageMode() {
    return {
      mode: this.storageMode,
      postgresConfigured: isPostgresConfigured(),
      lastError: getLastDbError()
    };
  }

  async syncFromDb(force = false) {
    if (!isPostgresConfigured()) {
      this.storageMode = 'json';
      return false;
    }
    const now = Date.now();
    if (!force && this.storageMode === 'postgres' && now - this.lastSyncAt < 3000) {
      return true;
    }
    const pool = await getPgPool();
    if (!pool) {
      this.storageMode = 'json-fallback';
      return false;
    }
    try {
      const [settingsRes, indRes, repRes, appRes, provRes, logRes] = await Promise.all([
        pool.query("select value from public.app_settings where key = 'admin_credential_hash'"),
        pool.query('select * from public.indicators order by created_at desc, id asc'),
        pool.query('select * from public.reports order by created_at desc'),
        pool.query('select * from public.appeals order by created_at desc'),
        pool.query('select * from public.business_providers order by created_at desc'),
        pool.query('select * from public.audit_log order by timestamp desc limit 200')
      ]);

      this.state = {
        adminCredentialHash: settingsRes.rows[0]?.value || null,
        indicators: indRes.rows.map((row) => ({
          id: row.id,
          type: row.type,
          canonical: row.canonical,
          domain: row.domain || null,
          displayValue: row.display_value,
          maskedValue: row.masked_value,
          confidenceStatus: row.confidence_status,
          reportCount: Number(row.report_count || 0),
          independentReporterCount: Number(row.independent_reporter_count || 0),
          categoryBreakdown: row.category_breakdown || {},
          primaryCategory: row.primary_category || 'unregistered_herbal',
          channels: Array.isArray(row.channels) ? row.channels : [],
          region: row.region || 'Greater Accra, Ghana',
          isIllustrativeExample: Boolean(row.is_illustrative_example),
          summary: row.summary || '',
          lastReportedAt: row.last_reported_at ? new Date(row.last_reported_at).toISOString() : null,
          lastReviewedAt: row.last_reviewed_at ? new Date(row.last_reviewed_at).toISOString() : null,
          reassessAfter: row.reassess_after ? new Date(row.reassess_after).toISOString() : null,
          resolutionNote: row.resolution_note || null,
          fdaRegNumber: row.fda_reg_number || null,
          activeIngredients: row.active_ingredients || null,
          manufacturer: row.manufacturer || null,
          batchNumber: row.batch_number || null,
          conditionRisks: row.condition_risks || {},
          sourceLabel: row.source_label || null,
          sourceUrl: row.source_url || null
        })),
        reports: repRes.rows.map((row) => ({
          id: row.id,
          referenceCode: row.reference_code,
          indicatorId: row.indicator_id,
          identifierType: row.identifier_type,
          canonicalIdentifier: row.canonical_identifier,
          displayIdentifier: row.display_identifier,
          category: row.category,
          channel: row.channel,
          region: row.region,
          summary: row.summary,
          evidenceTypes: Array.isArray(row.evidence_types) ? row.evidence_types : [],
          isAnonymous: Boolean(row.is_anonymous),
          hasPrivateFollowUp: Boolean(row.has_private_follow_up),
          moderationStatus: row.moderation_status,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
          moderatorNote: row.moderator_note || null
        })),
        appeals: appRes.rows.map((row) => ({
          id: row.id,
          referenceCode: row.reference_code,
          indicatorId: row.indicator_id || null,
          identifierDisplay: row.identifier_display,
          reason: row.reason,
          status: row.status,
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          resolvedAt: row.resolved_at ? new Date(row.resolved_at).toISOString() : null,
          resolutionNote: row.resolution_note || null
        })),
        providers: provRes.rows.map((row) => ({
          id: row.id,
          businessName: row.business_name,
          providerType: row.provider_type,
          licenseNumber: row.license_number,
          licenseBody: row.license_body,
          tier: row.tier,
          monthlyFeeGhs: Number(row.monthly_fee_ghs || 250),
          region: row.region,
          city: row.city,
          specialty: row.specialty,
          services: Array.isArray(row.services) ? row.services : [],
          featuredProducts: Array.isArray(row.featured_products) ? row.featured_products : [],
          consultationFee: row.consultation_fee,
          contactPhone: row.contact_phone,
          contactEmail: row.contact_email || null,
          verificationStatus: row.verification_status,
          bio: row.bio || '',
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : null,
          moderatorNote: row.moderator_note || null
        })),
        auditLog: logRes.rows.map((row) => ({
          id: row.id,
          timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
          action: row.action,
          target: row.target,
          note: row.note
        }))
      };

      this.storageMode = 'postgres';
      this.lastSyncAt = now;
      return true;
    } catch (err) {
      console.error('[SafeMeds DB] Failed to sync from Postgres:', err?.message || err);
      this.storageMode = 'json-fallback';
      return false;
    }
  }

  enqueueDbWrite(fn) {
    if (!isPostgresConfigured()) return;
    const p = (async () => {
      const pool = await getPgPool();
      if (!pool) return;
      await fn(pool);
    })();
    this.pendingWrites.push(p);
  }

  async flush() {
    if (this.pendingWrites.length === 0) return;
    const batch = this.pendingWrites.splice(0, this.pendingWrites.length);
    const results = await Promise.allSettled(batch);
    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length > 0) {
      for (const f of failures) {
        console.error('[SafeMeds DB] Write error:', f.reason?.message || f.reason);
      }
      throw failures[0].reason;
    }
    this.lastSyncAt = Date.now();
  }

  upsertIndicatorInDb(indicator) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.indicators (
          id, type, canonical, domain, display_value, masked_value, confidence_status,
          report_count, independent_reporter_count, category_breakdown, primary_category,
          channels, region, is_illustrative_example, summary,
          last_reported_at, last_reviewed_at, reassess_after, resolution_note,
          fda_reg_number, active_ingredients, manufacturer, batch_number, condition_risks
        ) values (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10::jsonb, $11,
          $12::jsonb, $13, $14, $15,
          $16, $17, $18, $19,
          $20, $21, $22, $23, $24::jsonb
        ) on conflict (id) do update set
          confidence_status = excluded.confidence_status,
          report_count = excluded.report_count,
          independent_reporter_count = excluded.independent_reporter_count,
          category_breakdown = excluded.category_breakdown,
          channels = excluded.channels,
          last_reported_at = excluded.last_reported_at,
          last_reviewed_at = excluded.last_reviewed_at,
          reassess_after = excluded.reassess_after,
          resolution_note = excluded.resolution_note,
          fda_reg_number = excluded.fda_reg_number,
          active_ingredients = excluded.active_ingredients,
          manufacturer = excluded.manufacturer,
          batch_number = excluded.batch_number,
          condition_risks = excluded.condition_risks`,
        [
          indicator.id,
          indicator.type,
          indicator.canonical,
          indicator.domain || null,
          indicator.displayValue,
          indicator.maskedValue,
          indicator.confidenceStatus,
          indicator.reportCount,
          indicator.independentReporterCount,
          JSON.stringify(indicator.categoryBreakdown || {}),
          indicator.primaryCategory || 'unregistered_herbal',
          JSON.stringify(indicator.channels || []),
          indicator.region || 'Greater Accra, Ghana',
          Boolean(indicator.isIllustrativeExample),
          indicator.summary || '',
          indicator.lastReportedAt || null,
          indicator.lastReviewedAt || null,
          indicator.reassessAfter || null,
          indicator.resolutionNote || null,
          indicator.fdaRegNumber || null,
          indicator.activeIngredients || null,
          indicator.manufacturer || null,
          indicator.batchNumber || null,
          JSON.stringify(indicator.conditionRisks || {})
        ]
      )
    );
  }

  upsertReportInDb(report) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.reports (
          id, reference_code, indicator_id, identifier_type, canonical_identifier,
          display_identifier, category, channel, region, summary, evidence_types,
          is_anonymous, has_private_follow_up, moderation_status, created_at,
          reviewed_at, moderator_note
        ) values (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10, $11::jsonb,
          $12, $13, $14, $15,
          $16, $17
        ) on conflict (id) do update set
          moderation_status = excluded.moderation_status,
          reviewed_at = excluded.reviewed_at,
          moderator_note = excluded.moderator_note`,
        [
          report.id,
          report.referenceCode,
          report.indicatorId,
          report.identifierType,
          report.canonicalIdentifier,
          report.displayIdentifier,
          report.category,
          report.channel,
          report.region,
          report.summary,
          JSON.stringify(report.evidenceTypes || []),
          Boolean(report.isAnonymous),
          Boolean(report.hasPrivateFollowUp),
          report.moderationStatus,
          report.createdAt,
          report.reviewedAt || null,
          report.moderatorNote || null
        ]
      )
    );
  }

  upsertAppealInDb(appeal) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.appeals (
          id, reference_code, indicator_id, identifier_display, reason, status,
          created_at, resolved_at, resolution_note
        ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        on conflict (id) do update set
          status = excluded.status,
          resolved_at = excluded.resolved_at,
          resolution_note = excluded.resolution_note`,
        [
          appeal.id,
          appeal.referenceCode,
          appeal.indicatorId || null,
          appeal.identifierDisplay,
          appeal.reason,
          appeal.status,
          appeal.createdAt,
          appeal.resolvedAt || null,
          appeal.resolutionNote || null
        ]
      )
    );
  }

  upsertProviderInDb(provider) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.business_providers (
          id, business_name, provider_type, license_number, license_body, tier, monthly_fee_ghs,
          region, city, specialty, services, featured_products, consultation_fee,
          contact_phone, contact_email, verification_status, bio, created_at, verified_at, moderator_note
        ) values (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11::jsonb, $12::jsonb, $13,
          $14, $15, $16, $17, $18, $19, $20
        ) on conflict (id) do update set
          verification_status = excluded.verification_status,
          verified_at = excluded.verified_at,
          moderator_note = excluded.moderator_note`,
        [
          provider.id,
          provider.businessName,
          provider.providerType,
          provider.licenseNumber,
          provider.licenseBody,
          provider.tier,
          provider.monthlyFeeGhs,
          provider.region,
          provider.city,
          provider.specialty,
          JSON.stringify(provider.services || []),
          JSON.stringify(provider.featuredProducts || []),
          provider.consultationFee,
          provider.contactPhone,
          provider.contactEmail || null,
          provider.verificationStatus,
          provider.bio || '',
          provider.createdAt,
          provider.verifiedAt || null,
          provider.moderatorNote || null
        ]
      )
    );
  }

  insertAuditLogInDb(entry) {
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.audit_log (id, timestamp, action, target, note)
         values ($1, $2, $3, $4, $5) on conflict (id) do nothing`,
        [entry.id, entry.timestamp, entry.action, entry.target, entry.note]
      )
    );
  }

  loadState() {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.indicators)) {
          if (!Array.isArray(parsed.providers)) {
            parsed.providers = createInitialSeedData().providers;
          }
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh seed data
    }
    const seed = createInitialSeedData();
    this.persist(seed);
    return seed;
  }

  persist(nextState = this.state) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), 'utf-8');
      fs.renameSync(tmpPath, STORE_FILE);
    } catch {
      // Safe fallback in ephemeral environments
    }
  }

  // -------------------------------------------------------------------------
  // Admin Auth (scrypt + HMAC-SHA256 Bearer token)
  // -------------------------------------------------------------------------
  getAuthStatus() {
    const envPass = (process.env.SAFEMEDS_ADMIN_PASSCODE || '').trim();
    return {
      envConfigured: envPass.length > 0,
      bootstrapClaimed: Boolean(this.state.adminCredentialHash),
      requiresSetup: envPass.length === 0 && !this.state.adminCredentialHash
    };
  }

  hashPasscode(passcode) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  verifyScryptHash(passcode, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const actualBuf = crypto.scryptSync(passcode, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  }

  bootstrapAdminPasscode(passcode) {
    const status = this.getAuthStatus();
    if (status.envConfigured) {
      return { ok: false, status: 409, error: 'Moderator passcode is already managed by server configuration.' };
    }
    if (status.bootstrapClaimed) {
      return { ok: false, status: 409, error: 'First-run moderator passcode has already been claimed.' };
    }
    const trimmed = String(passcode || '').trim();
    if (trimmed.length < 8 || trimmed.length > 128) {
      return { ok: false, status: 400, error: 'Passcode must be between 8 and 128 characters.' };
    }
    this.state.adminCredentialHash = this.hashPasscode(trimmed);
    this.enqueueDbWrite((pool) =>
      pool.query(
        `insert into public.app_settings (key, value, updated_at)
         values ('admin_credential_hash', $1, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [this.state.adminCredentialHash]
      )
    );
    this.persist();
    return { ok: true, token: this.issueAdminToken() };
  }

  loginAdmin(passcode) {
    const trimmed = String(passcode || '').trim();
    if (!trimmed) {
      return { ok: false, status: 400, error: 'Please enter the moderator passcode.' };
    }
    const envPass = (process.env.SAFEMEDS_ADMIN_PASSCODE || '').trim();
    if (envPass) {
      const a = Buffer.from(trimmed);
      const b = Buffer.from(envPass);
      const match = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!match) {
        return { ok: false, status: 401, error: 'Invalid moderator passcode.' };
      }
      return { ok: true, token: this.issueAdminToken() };
    }
    if (!this.state.adminCredentialHash) {
      return { ok: false, status: 409, error: 'Moderator passcode has not been initialized yet.' };
    }
    if (!this.verifyScryptHash(trimmed, this.state.adminCredentialHash)) {
      return { ok: false, status: 401, error: 'Invalid moderator passcode.' };
    }
    return { ok: true, token: this.issueAdminToken() };
  }

  issueAdminToken() {
    const payload = {
      role: 'moderator',
      iat: Date.now(),
      exp: Date.now() + 8 * 60 * 60 * 1000
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyAdminToken(authHeader) {
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return false;
    }
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [encoded, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
      return parsed && parsed.role === 'moderator' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
    } catch {
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // Medicine Lookup, Community Radar, Reports & Appeals
  // -------------------------------------------------------------------------
  findMatchingIndicator(normalized) {
    const needle = String(normalized?.canonical || '').toLowerCase();
    const regNeedle = String(normalized?.fdaRegNumber || '').toLowerCase();
    if (!needle && !regNeedle) return undefined;

    // 1. Exact canonical or FDA registration match
    const exact = this.state.indicators.find((ind) => {
      if (ind.canonical.toLowerCase() === needle) return true;
      if (regNeedle && ind.fdaRegNumber && ind.fdaRegNumber.toLowerCase() === regNeedle) return true;
      if (normalized.domain && ind.domain && ind.domain.toLowerCase() === normalized.domain.toLowerCase()) return true;
      return false;
    });
    if (exact) return exact;

    // 2. Fuzzy product/batch substring match (e.g., "Omama", "Nkoyo", "AM-409", "Amlodipine 10mg")
    if (needle.length >= 4) {
      const subMatch = this.state.indicators.find((ind) => {
        const hay = `${ind.canonical} ${ind.displayValue} ${ind.batchNumber || ''} ${ind.fdaRegNumber || ''}`.toLowerCase();
        return hay.includes(needle) || needle.includes(ind.canonical.toLowerCase());
      });
      if (subMatch) return subMatch;

      // 3. Distinctive token match so queries like "Nkoyo Tablets", "Omama Mixture",
      //    "Amlodipine #AM-409", or "Miracle BP Bitters" reliably hit the right alert
      //    without causing false positives on unrelated drugs like "Paracetamol".
      const STOP_TOKENS = new Set([
        'tablet', 'tablets', 'capsule', 'capsules', 'herbal', 'mixture', 'syrup',
        'pills', 'pill', 'bottle', 'pack', 'medicine', 'drug', 'drugs', 'product',
        'batch', 'suspected', 'street', 'pain', 'cure', 'bitters', 'drops', 'tonic',
        'tea', 'powder', 'cream', 'ointment', 'injection', 'official', 'portal',
        'licensed', 'pharmacy', 'ghana', 'food', 'authority', 'verified', 'reference',
        'whatsapp', 'report', 'alert', 'safety', 'oral', 'brand'
      ]);
      const tokenize = (str) =>
        String(str || '')
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, ' ')
          .split(/\s+/)
          .filter((t) => (t.length >= 4 || /\d/.test(t)) && !STOP_TOKENS.has(t));

      const queryTokens = tokenize(needle);
      if (queryTokens.length > 0) {
        let best = null;
        let bestScore = 0;

        for (const ind of this.state.indicators) {
          if (ind.id === 'med-fda-official') continue;
          const indHay = `${ind.canonical} ${ind.displayValue} ${ind.batchNumber || ''} ${ind.fdaRegNumber || ''}`.toLowerCase();
          const indTokens = new Set(tokenize(indHay));
          let hits = 0;
          let bonus = 0;

          for (const qt of queryTokens) {
            if (indTokens.has(qt)) {
              hits += 1;
              if (ind.batchNumber && ind.batchNumber.toLowerCase() === qt) bonus += 4;
              if (/\d+mg/.test(qt)) bonus += 2;
              if (qt.length >= 5 && !/\d+mg/.test(qt)) bonus += 1;
            }
          }

          // Skip generic dosage-only matches (e.g. "Paracetamol 5mg" must NOT match "Amlodipine 5mg")
          const nonDosageHits = queryTokens.filter((qt) => indTokens.has(qt) && !/^\d+(mg|ml|g)$/.test(qt)).length;
          if (hits === 0 || nonDosageHits === 0) continue;

          // Slightly prefer active alerts over official reference when ambiguous
          const statusBoost = ind.confidenceStatus === 'verified' ? 0.5 : ind.confidenceStatus === 'under_review' ? 0.25 : 0;
          const totalScore = hits * 2 + bonus + statusBoost;
          if (totalScore > bestScore) {
            bestScore = totalScore;
            best = ind;
          }
        }
        if (best) return best;
      }
    }
    return undefined;
  }

  toPublicIndicator(ind, includeFullValue = false) {
    const normalizedProxy = {
      type: ind.type,
      canonical: ind.canonical,
      domain: ind.domain,
      fdaRegNumber: ind.fdaRegNumber
    };
    const evaluation = evaluateThreatRisk(normalizedProxy, ind, { condition: 'heart' });
    return {
      id: ind.id,
      type: ind.type,
      displayIdentifier:
        ind.type === 'phone' && !includeFullValue ? ind.maskedValue : ind.displayValue,
      maskedIdentifier: ind.maskedValue,
      confidenceStatus: ind.confidenceStatus,
      riskLevel: evaluation.riskLevel,
      riskScore: evaluation.riskScore,
      statusLabel: evaluation.statusLabel,
      recommendedAction: evaluation.recommendedAction,
      reportCount: ind.reportCount,
      categoryBreakdown: ind.categoryBreakdown,
      primaryCategory: ind.primaryCategory,
      channels: ind.channels,
      region: ind.region,
      summary: ind.summary,
      fdaRegNumber: ind.fdaRegNumber || null,
      activeIngredients: ind.activeIngredients || null,
      manufacturer: ind.manufacturer || null,
      batchNumber: ind.batchNumber || null,
      isIllustrativeExample: Boolean(ind.isIllustrativeExample),
      sourceLabel: ind.sourceLabel || null,
      sourceUrl: ind.sourceUrl || null,
      lastReportedAt: ind.lastReportedAt,
      lastReviewedAt: ind.lastReviewedAt,
      reassessAfter: ind.reassessAfter,
      signals: evaluation.signals
    };
  }

  getRecommendedProviders(limit = 3) {
    return (this.state.providers || [])
      .filter((p) => p.verificationStatus === 'verified')
      .sort((a, b) => (b.monthlyFeeGhs || 0) - (a.monthlyFeeGhs || 0))
      .slice(0, limit);
  }

  checkIdentifier(rawInput, options = {}) {
    const normalized = normalizeIdentifier(rawInput);
    if (!normalized.valid) {
      return { ok: false, error: normalized.error };
    }

    const existing = this.findMatchingIndicator(normalized);
    const evaluation = evaluateThreatRisk(normalized, existing, options);

    return {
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
      sourceLabel: existing?.sourceLabel || null,
      sourceUrl: existing?.sourceUrl || null,
      reportCount: existing?.reportCount || 0,
      categoryBreakdown: existing?.categoryBreakdown || {},
      channels: existing?.channels || [],
      region: existing?.region || 'Ghana & West Africa',
      lastReportedAt: existing?.lastReportedAt || null,
      lastReviewedAt: existing?.lastReviewedAt || null,
      reassessAfter: existing?.reassessAfter || null,
      summary: existing?.summary || null,
      fdaRegNumber: existing?.fdaRegNumber || normalized.fdaRegNumber || options.visionData?.fdaRegNumber || null,
      activeIngredients: existing?.activeIngredients || options.visionData?.activeIngredients || null,
      manufacturer: existing?.manufacturer || options.visionData?.manufacturer || null,
      batchNumber: existing?.batchNumber || options.visionData?.batchNumber || null,
      visionNote: options.visionData?.note || null,
      recommendedProviders: this.getRecommendedProviders(2),
      disclaimer:
        'SafeMeds Africa provides community pharmacovigilance signals and educational risk guidance—not medical diagnosis or lab testing. Always consult a licensed pharmacist or doctor, and report unsafe products to the Ghana FDA (0800 151 000).',
      csaReferral: GHANA_FDA_CHANNELS,
      ...evaluation,
      ...(existing?.sourceLabel ? { sourceLabel: existing.sourceLabel } : {}),
      ...(existing?.sourceUrl ? { sourceUrl: existing.sourceUrl } : {})
    };
  }

  listPublicIndicators(filters = {}) {
    const type = (filters.type || 'all').toLowerCase();
    const status = (filters.status || 'all').toLowerCase();
    const category = (filters.category || 'all').toLowerCase();
    const query = (filters.q || '').trim().toLowerCase();

    return this.state.indicators
      .filter((ind) => {
        if (type !== 'all' && ind.type !== type) return false;
        if (status !== 'all' && ind.confidenceStatus !== status) return false;
        if (category !== 'all' && ind.primaryCategory !== category && !(ind.categoryBreakdown?.[category] > 0)) {
          return false;
        }
        if (query) {
          const hay = `${ind.displayValue} ${ind.summary} ${ind.region} ${ind.fdaRegNumber || ''} ${ind.activeIngredients || ''} ${ind.channels.join(' ')}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .map((ind) => this.toPublicIndicator(ind, false))
      .sort((a, b) => b.riskScore - a.riskScore || b.reportCount - a.reportCount);
  }

  listPublicProviders(filters = {}) {
    const type = (filters.type || 'all').toLowerCase();
    const region = (filters.region || 'all').toLowerCase();
    const q = (filters.q || '').trim().toLowerCase();

    return (this.state.providers || [])
      .filter((p) => p.verificationStatus === 'verified')
      .filter((p) => {
        if (type !== 'all' && p.providerType !== type) return false;
        if (region !== 'all' && !p.region.toLowerCase().includes(region)) return false;
        if (q) {
          const hay = `${p.businessName} ${p.specialty} ${p.city} ${p.region} ${p.licenseNumber} ${(p.services || []).join(' ')} ${(p.featuredProducts || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.monthlyFeeGhs || 0) - (a.monthlyFeeGhs || 0));
  }

  submitProviderApplication(payload) {
    const businessName = String(payload?.businessName || '').trim().slice(0, 120);
    const licenseNumber = String(payload?.licenseNumber || '').trim().slice(0, 60);
    const region = String(payload?.region || 'Greater Accra').trim().slice(0, 80);
    const city = String(payload?.city || '').trim().slice(0, 80);
    const specialty = String(payload?.specialty || '').trim().slice(0, 120);
    const contactPhone = String(payload?.contactPhone || '').trim().slice(0, 40);
    const contactEmail = String(payload?.contactEmail || '').trim().slice(0, 120);
    const bio = String(payload?.bio || '').trim().slice(0, 500);

    if (businessName.length < 3) {
      return { ok: false, status: 400, error: 'Please enter the registered pharmacy, clinic, or practitioner name.' };
    }
    if (licenseNumber.length < 4) {
      return { ok: false, status: 400, error: 'A valid Pharmacy Council Ghana, HeFRA, or Ghana FDA license number is required.' };
    }
    if (contactPhone.length < 7) {
      return { ok: false, status: 400, error: 'Please provide a valid business contact phone number.' };
    }

    const allowedTypes = new Set(['pharmacy', 'pharmacist', 'distributor', 'clinic']);
    const providerType = allowedTypes.has(payload?.providerType) ? payload.providerType : 'pharmacy';
    const plan = BUSINESS_PLANS.find((p) => p.id === payload?.tier) || BUSINESS_PLANS[0];

    const parseList = (val) => {
      if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean).slice(0, 8);
      return String(val || '')
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);
    };

    const provider = {
      id: `prov-${crypto.randomBytes(4).toString('hex')}`,
      businessName,
      providerType,
      licenseNumber: licenseNumber.toUpperCase(),
      licenseBody: String(payload?.licenseBody || 'Pharmacy Council Ghana').trim().slice(0, 80),
      tier: plan.id,
      monthlyFeeGhs: plan.monthlyFeeGhs,
      region,
      city: city || region,
      specialty: specialty || 'Essential & Chronic-Care Medicines',
      services: parseList(payload?.services),
      featuredProducts: parseList(payload?.featuredProducts),
      consultationFee: String(payload?.consultationFee || 'Contact for fee').trim().slice(0, 60),
      contactPhone,
      contactEmail: contactEmail || null,
      verificationStatus: 'pending',
      bio: bio || 'Pending license verification by SafeMeds Africa moderators.',
      createdAt: new Date().toISOString(),
      verifiedAt: null,
      moderatorNote: null
    };

    this.state.providers = this.state.providers || [];
    this.state.providers.unshift(provider);
    this.upsertProviderInDb(provider);
    this.persist();

    return { ok: true, provider };
  }

  getOverview() {
    const indicators = this.state.indicators;
    const providers = this.state.providers || [];
    const verifiedCount = indicators.filter((i) => i.confidenceStatus === 'verified').length;
    const underReviewCount = indicators.filter((i) => i.confidenceStatus === 'under_review').length;
    const totalReports = indicators.reduce((acc, i) => acc + (i.reportCount || 0), 0);
    const verifiedProvidersCount = providers.filter((p) => p.verificationStatus === 'verified').length;

    return {
      productName: 'SafeMeds Africa',
      tagline: 'Know before you take.',
      mission: 'Protecting families and heart patients from unregistered, adulterated, and substandard medicines through community vigilance and verified pharmacies.',
      pilotContext: 'Ghana-first rollout · Protecting Chronic-Care & Cardiovascular Patients',
      csaChannels: GHANA_FDA_CHANNELS,
      metrics: {
        moderatedIndicators: indicators.length,
        verifiedWarnings: verifiedCount,
        underReview: underReviewCount,
        totalCommunityReports: totalReports,
        pendingAppeals: this.state.appeals.filter((a) => a.status === 'pending').length,
        verifiedProviders: verifiedProvidersCount
      },
      trends: [
        {
          id: 'trend-herbal-adulteration',
          title: 'Herbal Mixtures Spiked with Hidden Prescription Drugs',
          region: 'Greater Accra, Ashanti & Volta',
          risk: 'Critical',
          detail: 'Unlicensed herbal bottles and bus-peddled pain tablets often hide steroids or NSAIDs that spike blood pressure and clash with cardiac meds.'
        },
        {
          id: 'trend-bp-degradation',
          title: 'Heat-Degraded & Loose Blood-Pressure Strips',
          region: 'Open Markets & Unlicensed Shops',
          risk: 'High',
          detail: 'Antihypertensives like amlodipine and captopril lose potency rapidly outside sealed moisture-barrier packs, leaving hypertension silently uncontrolled.'
        },
        {
          id: 'trend-whatsapp-cures',
          title: 'WhatsApp "7-Day Hypertension Cure" Claims',
          region: 'National (Family Groups)',
          risk: 'High',
          detail: 'Unregistered remedies promising permanent cures urge older adults to stop prescribed heart drugs—triggering rebound stroke and cardiac risk.'
        }
      ]
    };
  }

  submitReport(payload) {
    const normalized = normalizeIdentifier(payload?.identifier);
    if (!normalized.valid) {
      return { ok: false, status: 400, error: normalized.error };
    }

    const allowedCategories = new Set([
      'unregistered_herbal',
      'adulterated_otc',
      'counterfeit_suspected',
      'degraded_storage',
      'adverse_reaction',
      'expired_repackaged'
    ]);
    const category = allowedCategories.has(payload?.category) ? payload.category : 'unregistered_herbal';
    const channel = String(payload?.channel || 'Open Market').trim().slice(0, 60) || 'Open Market';
    const region = String(payload?.region || 'Greater Accra, Ghana').trim().slice(0, 80) || 'Greater Accra, Ghana';
    const summary = String(payload?.summary || '').trim().slice(0, 600);

    if (summary.length < 10) {
      return {
        ok: false,
        status: 400,
        error: 'Please briefly describe the packaging issue, where it was sold, or any side effects (at least 10 characters).'
      };
    }

    const evidenceTypes = Array.isArray(payload?.evidenceTypes)
      ? payload.evidenceTypes.map((e) => String(e).slice(0, 60)).slice(0, 5)
      : [];

    const isAnonymous = payload?.isAnonymous !== false;
    const hasPrivateFollowUp = !isAnonymous && Boolean(String(payload?.followUpContact || '').trim());

    let indicator = this.findMatchingIndicator(normalized);
    const nowIso = new Date().toISOString();

    if (!indicator) {
      indicator = {
        id: `med-${crypto.randomBytes(4).toString('hex')}`,
        type: normalized.type,
        canonical: normalized.canonical,
        domain: normalized.domain || null,
        displayValue: normalized.displayValue,
        maskedValue: normalized.maskedValue,
        confidenceStatus: 'under_review',
        reportCount: 1,
        independentReporterCount: 1,
        categoryBreakdown: { [category]: 1 },
        primaryCategory: category,
        channels: [channel],
        region,
        isIllustrativeExample: false,
        summary,
        lastReportedAt: nowIso,
        lastReviewedAt: null,
        reassessAfter: daysFromNowIso(30),
        resolutionNote: null,
        fdaRegNumber: normalized.fdaRegNumber || 'Unverified / Pending check',
        activeIngredients: null,
        manufacturer: null,
        batchNumber: null,
        conditionRisks: {}
      };
      this.state.indicators.unshift(indicator);
    } else if (indicator.confidenceStatus !== 'official') {
      indicator.reportCount += 1;
      indicator.independentReporterCount += 1;
      indicator.categoryBreakdown = indicator.categoryBreakdown || {};
      indicator.categoryBreakdown[category] = (indicator.categoryBreakdown[category] || 0) + 1;
      if (!indicator.channels.includes(channel)) {
        indicator.channels.push(channel);
      }
      indicator.lastReportedAt = nowIso;
      if (indicator.confidenceStatus === 'unverified') {
        indicator.confidenceStatus = 'under_review';
      }
    }

    const refNum = 100 + this.state.reports.length + 1;
    const reportRecord = {
      id: `rep-${crypto.randomBytes(4).toString('hex')}`,
      referenceCode: `SM-2026-${refNum}`,
      indicatorId: indicator.id,
      identifierType: normalized.type,
      canonicalIdentifier: normalized.canonical,
      displayIdentifier: normalized.displayValue,
      category,
      channel,
      region,
      summary,
      evidenceTypes,
      isAnonymous,
      hasPrivateFollowUp,
      moderationStatus: 'pending',
      createdAt: nowIso,
      reviewedAt: null,
      moderatorNote: null
    };

    this.state.reports.unshift(reportRecord);
    this.upsertIndicatorInDb(indicator);
    this.upsertReportInDb(reportRecord);
    this.persist();

    return {
      ok: true,
      report: reportRecord,
      indicator: this.toPublicIndicator(indicator, false),
      csaReferral: GHANA_FDA_CHANNELS
    };
  }

  submitAppeal(payload) {
    const normalized = normalizeIdentifier(payload?.identifier);
    if (!normalized.valid) {
      return { ok: false, status: 400, error: normalized.error };
    }
    const reason = String(payload?.reason || '').trim().slice(0, 600);
    if (reason.length < 10) {
      return { ok: false, status: 400, error: 'Please explain why this product or batch record should be reviewed or clarified.' };
    }

    const indicator = this.findMatchingIndicator(normalized);
    const refNum = 200 + this.state.appeals.length + 1;
    const appeal = {
      id: `app-${crypto.randomBytes(4).toString('hex')}`,
      referenceCode: `APL-2026-${refNum}`,
      indicatorId: indicator?.id || null,
      identifierDisplay: normalized.displayValue,
      reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
      resolutionNote: null
    };

    if (indicator && indicator.confidenceStatus !== 'official') {
      indicator.confidenceStatus = 'appealed';
      this.upsertIndicatorInDb(indicator);
    }

    this.state.appeals.unshift(appeal);
    this.upsertAppealInDb(appeal);
    this.persist();
    return { ok: true, appeal };
  }

  // -------------------------------------------------------------------------
  // Moderator Queue & Actions (Admin Only)
  // -------------------------------------------------------------------------
  getAdminQueue() {
    const countsByIndicator = new Map();
    for (const r of this.state.reports) {
      countsByIndicator.set(r.indicatorId, (countsByIndicator.get(r.indicatorId) || 0) + 1);
    }
    const reportsWithDuplicates = this.state.reports.map((r) => ({
      ...r,
      duplicateReportCount: Math.max(0, (countsByIndicator.get(r.indicatorId) || 1) - 1)
    }));
    return {
      reports: reportsWithDuplicates,
      indicators: this.state.indicators.map((ind) => this.toPublicIndicator(ind, true)),
      appeals: this.state.appeals,
      providers: this.state.providers || [],
      auditLog: this.state.auditLog.slice(0, 40)
    };
  }

  moderateReport(reportId, decision, note = '') {
    const report = this.state.reports.find((r) => r.id === reportId);
    if (!report) return { ok: false, status: 404, error: 'Report not found.' };

    const nowIso = new Date().toISOString();
    const indicator = this.state.indicators.find((i) => i.id === report.indicatorId);
    const cleanNote = String(note || '').trim().slice(0, 300);

    if (decision === 'verify') {
      report.moderationStatus = 'verified';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Verified safety alert by human moderator.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'verified';
        indicator.lastReviewedAt = nowIso;
        indicator.reassessAfter = daysFromNowIso(60);
        indicator.resolutionNote = report.moderatorNote;
      }
    } else if (decision === 'under_review') {
      report.moderationStatus = 'under_review';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Flagged for further FDA / pharmacist review.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'under_review';
        indicator.lastReviewedAt = nowIso;
      }
    } else if (decision === 'dismiss') {
      report.moderationStatus = 'dismissed';
      report.reviewedAt = nowIso;
      report.moderatorNote = cleanNote || 'Dismissed as duplicate, insufficient evidence, or inaccurate report.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.reportCount = Math.max(0, indicator.reportCount - 1);
        indicator.independentReporterCount = Math.max(0, indicator.independentReporterCount - 1);
        indicator.lastReviewedAt = nowIso;
        if (indicator.reportCount === 0) {
          indicator.confidenceStatus = 'cleared';
          indicator.resolutionNote = 'All pending reports dismissed upon review.';
        }
      }
    } else {
      return { ok: false, status: 400, error: 'Unsupported moderation decision.' };
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `report_${decision}`,
      target: report.displayIdentifier,
      note: report.moderatorNote
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertReportInDb(report);
    if (indicator) this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, report };
  }

  moderateProvider(providerId, decision, note = '') {
    const provider = (this.state.providers || []).find((p) => p.id === providerId);
    if (!provider) return { ok: false, status: 404, error: 'Business provider not found.' };

    const nowIso = new Date().toISOString();
    const cleanNote = String(note || '').trim().slice(0, 300);

    if (decision === 'verify') {
      provider.verificationStatus = 'verified';
      provider.verifiedAt = nowIso;
      provider.moderatorNote = cleanNote || 'Pharmacy Council / FDA license verified.';
    } else if (decision === 'suspend') {
      provider.verificationStatus = 'suspended';
      provider.moderatorNote = cleanNote || 'Listing suspended pending license re-verification.';
    } else {
      return { ok: false, status: 400, error: 'Unsupported provider moderation decision.' };
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `provider_${decision}`,
      target: provider.businessName,
      note: provider.moderatorNote
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertProviderInDb(provider);
    this.insertAuditLogInDb(auditEntry);
    this.persist();

    return { ok: true, provider };
  }

  updateIndicatorStatus(indicatorId, nextStatus, note = '') {
    const allowed = new Set(['verified', 'under_review', 'unverified', 'cleared', 'official']);
    if (!allowed.has(nextStatus)) {
      return { ok: false, status: 400, error: 'Invalid confidence status.' };
    }
    const indicator = this.state.indicators.find((i) => i.id === indicatorId);
    if (!indicator) return { ok: false, status: 404, error: 'Product record not found.' };

    const nowIso = new Date().toISOString();
    indicator.confidenceStatus = nextStatus;
    indicator.lastReviewedAt = nowIso;
    indicator.reassessAfter = daysFromNowIso(nextStatus === 'cleared' ? 90 : 30);
    if (note) {
      indicator.resolutionNote = String(note).trim().slice(0, 300);
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `medicine_${nextStatus}`,
      target: indicator.displayValue,
      note: indicator.resolutionNote || `Updated status to ${nextStatus}.`
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, indicator: this.toPublicIndicator(indicator, true) };
  }

  resolveAppeal(appealId, outcome, note = '') {
    const appeal = this.state.appeals.find((a) => a.id === appealId);
    if (!appeal) return { ok: false, status: 404, error: 'Appeal not found.' };

    const nowIso = new Date().toISOString();
    const cleanNote = String(note || '').trim().slice(0, 300);
    const indicator = appeal.indicatorId
      ? this.state.indicators.find((i) => i.id === appeal.indicatorId)
      : null;

    if (outcome === 'upheld_clear') {
      appeal.status = 'upheld_cleared';
      appeal.resolvedAt = nowIso;
      appeal.resolutionNote = cleanNote || 'Appeal upheld; record cleared after regulatory verification.';
      if (indicator && indicator.confidenceStatus !== 'official') {
        indicator.confidenceStatus = 'cleared';
        indicator.lastReviewedAt = nowIso;
        indicator.resolutionNote = appeal.resolutionNote;
      }
    } else if (outcome === 'declined') {
      appeal.status = 'declined';
      appeal.resolvedAt = nowIso;
      appeal.resolutionNote = cleanNote || 'Appeal reviewed; verified safety warning remains active.';
      if (indicator && indicator.confidenceStatus === 'appealed') {
        indicator.confidenceStatus = 'under_review';
        indicator.lastReviewedAt = nowIso;
      }
    } else {
      return { ok: false, status: 400, error: 'Invalid appeal resolution outcome.' };
    }

    const auditEntry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      timestamp: nowIso,
      action: `appeal_${outcome}`,
      target: appeal.identifierDisplay,
      note: appeal.resolutionNote
    };
    this.state.auditLog.unshift(auditEntry);
    this.upsertAppealInDb(appeal);
    if (indicator) this.upsertIndicatorInDb(indicator);
    this.insertAuditLogInDb(auditEntry);

    this.persist();
    return { ok: true, appeal };
  }
}

export const safeMedsStore = new SafeMedsStore();

export function getHealthAcademyCurriculum() {
  return {
    title: 'SafeMeds Health Academy',
    subtitle:
      'Plain-language medicine safety guides built for heart patients, older adults, and family caregivers across Ghana — available in English, Eʋegbe (Ewe), and Twi.',
    fellowshipAlignment: {
      track: 'Public Health & Community Pharmacovigilance',
      pilotArea: 'Greater Accra & Volta Region Caregiver Communities',
      targets: [
        'Help heart & hypertension patients spot hidden OTC/herbal interactions before taking',
        'Bridge the gap between rare lab inspections and everyday family medicine cabinets',
        'Connect households directly to Pharmacy Council-verified providers & Ghana FDA (0800 151 000)',
        'Deliver culturally grounded English, Twi, and Ewe medication safety education'
      ]
    },
    lessons: [
      {
        id: 'lesson-heart-otc',
        number: 1,
        title: 'Why non-FDA herbal & street painkillers silently harm heart patients',
        duration: '4 min',
        audience: 'Heart Patients & Family Caregivers',
        summary:
          'Understand why an unregistered herbal tonic or bus-peddled pain tablet that feels "fast-acting" can silently spike blood pressure or cancel out cardiac pills.',
        checklist: [
          'Unlicensed herbal mixtures in Ghana have been caught containing hidden orthodox steroids and painkillers (NSAIDs).',
          'NSAIDs and steroids cause fluid retention and can make blood-pressure pills like amlodipine or lisinopril stop working.',
          'Always scan or check the bottle in SafeMeds and ask a verified pharmacist before mixing OTC remedies with heart prescriptions.'
        ],
        localGuides: {
          ewe: 'Atike maɖoɖoɖiwo kple gbe-atike siwo dzraƒewo dzrana le mɔ dzi la tea ŋu kɔa ʋusɔgbɔ ɖe dzi eye wogblẽa dzi-atikewo ƒe dɔwɔwɔ. Kpɔ Ghana FDA xexlẽdzesi gbã.',
          twi: 'Abɔnten nnuro ne ahaban nnuro a Ghana FDA nnyee ntom tumi kura nnuro a wɔahunta mu a ɛma mogya mmorosoɔ kɔ soro prɛko pɛ na ɛsɛe wo akoma nnuro adwuma.'
        },
        quiz: {
          question:
            'Your father takes daily blood-pressure pills and buys an unregistered "fast pain relief" herbal bottle from a commercial bus because his knees ache. What is the biggest hidden risk?',
          options: [
            'The bottle simply tastes bitter with no medical effect',
            'It may contain undeclared NSAIDs or steroids that spike his blood pressure and clash with his heart meds',
            'Herbal bottles never interact with hospital prescriptions'
          ],
          correctIndex: 1,
          explanation:
            'Ghana FDA recalls have repeatedly found hidden orthodox painkillers and steroids inside unregistered herbal mixtures—posing a silent stroke and heart-failure hazard for hypertensive patients.'
        }
      },
      {
        id: 'lesson-fda-reg',
        number: 2,
        title: 'How to check a Ghana FDA registration number & packaging seal',
        duration: '4 min',
        audience: 'Everyone & Caregivers',
        summary:
          'Three 10-second physical checks every family should do before opening a medicine box or bottle.',
        checklist: [
          'Look for a printed Ghana FDA registration number (e.g. FDA/SD... for orthodox drugs, FDA/HD... for herbal products).',
          'Check that the blister foil, tamper seal, batch number, and expiry date are intact—avoid loose cut strips sold without boxes.',
          'Cross-check suspicious names or batches in SafeMeds or on fdaghana.gov.gh before taking.'
        ],
        localGuides: {
          ewe: 'Hafi nàno atike aɖeke la, kpɔ Ghana FDA ŋkɔŋlɔɖi xexlẽdzesi (abe FDA/SD alo FDA/HD ene), ŋkeke si dzi wòawu enu, kple be eƒe akpa meʋu o.',
          twi: 'Ansa na wobɛnom aduro biara no, hwɛ Ghana FDA nɔma (te sɛ FDA/SD anaa FDA/HD), berɛ a ɛbɛsɛe, ne sɛ adaka no mu mmueeɛ.'
        },
        quiz: {
          question:
            'Which detail on a medicine pack is a major warning sign of a substandard or unregistered product?',
          options: [
            'A sealed foil blister inside a box with an FDA/SD registration number and clear expiry date',
            'Loose unlabelled tablets cut from a sheet with no outer box, no FDA number, and no expiry date',
            'A pharmacy receipt showing the pharmacist’s license number'
          ],
          correctIndex: 1,
          explanation:
            'Loose, unboxed strips hide expiry dates and batch numbers and expose temperature-sensitive drugs to tropical heat and humidity.'
        }
      },
      {
        id: 'lesson-heat-bp',
        number: 3,
        title: 'Why heat and open-air stalls ruin blood-pressure medicines',
        duration: '5 min',
        audience: 'Hypertension & Chronic-Care Families',
        summary:
          'Even a real factory pill can become dangerously weak if stored in direct sun or humid open-air kiosks.',
        checklist: [
          'Studies across Sub-Saharan Africa (including the SEVEN Study) found high failure rates in heat-exposed amlodipine and captopril.',
          'Substandard heart pills look identical to good pills—so patients believe they are protected while blood pressure stays dangerously high.',
          'Buy chronic-care refills from climate-controlled, Pharmacy Council-verified pharmacies and store them away from kitchen heat or car dashboards.'
        ],
        localGuides: {
          ewe: 'Ŋdɔkuku kple yaƒoƒo gblẽa ʋusɔgbɔ-atikewo abe Amlodipine ene. Ƒle atike le atikedzraƒe si me fafɛ le eye dziɖuɖua da asi ɖo ko.',
          twi: 'Awia ne ɔhyew sɛe mogya mmorosoɔ nnuro te sɛ Amlodipine ntɛm. Tɔ wo nnuro firi pharmacy a wɔama wɔn kwan a ɛhɔ yɛ nwunu nko ara.'
        },
        quiz: {
          question:
            'Why can a blood-pressure medicine bought from a sunny roadside kiosk fail even if it wasn’t originally manufactured as a fake?',
          options: [
            'Heat and humidity break down the active ingredient, leaving the pill too weak to control blood pressure',
            'Roadside pills expire only after 10 years',
            'Blood-pressure tablets are unaffected by moisture'
          ],
          correctIndex: 0,
          explanation:
            'Moisture and high tropical temperatures degrade active pharmaceutical ingredients like captopril and amlodipine—turning genuine pills into substandard ones.'
        }
      },
      {
        id: 'lesson-caregiver-talk',
        number: 4,
        title: 'How to protect aging parents without conflict (Caregiver Guide)',
        duration: '5 min',
        audience: 'Adult Children & Family Caregivers',
        summary:
          'Practical ways to audit a parent’s medicine shelf together and replace risky OTC habits with trusted pharmacist support.',
        checklist: [
          'Do a calm monthly "medicine shelf check" together—snap photos of every bottle and strip in SafeMeds.',
          'Share the 1-tap SafeMeds Family Check Card in your family WhatsApp group so everyone stays aligned.',
          'Book a 15-minute medication interaction check with a Verified Tele-Pharmacist who speaks Twi or Ewe so your parent hears guidance from a trusted clinician.'
        ],
        localGuides: {
          ewe: 'Dzro dzilawo ƒe atikewo me kpli wo le ŋutifafa me ɣleti sia ɣleti. Zã SafeMeds tsɔ do atikewo kpɔ eye nàbia atikewɔla si dzi woda asi ɖo.',
          twi: 'Hwɛ w’awofoɔ nnuro mu bɔkɔɔ bosome biara. Fa SafeMeds hwɛ nnuro no mu na ma pharmacist a ɔka Twi anaa Ewe ne wɔn nkasa.'
        },
        quiz: {
          question:
            'What is the most effective way to help a parent who keeps buying unapproved herbal cures from WhatsApp ads?',
          options: [
            'Argue with them without offering a safe alternative',
            'Check the bottle together in SafeMeds (in Twi/Ewe), show the exact heart consequence, and connect them with a verified pharmacist',
            'Tell them to stop all medications completely'
          ],
          correctIndex: 1,
          explanation:
            'Combining plain-language consequence explanations in a parent’s own language with a warm licensed pharmacist consultation builds lasting trust.'
        }
      }
    ]
  };
}
