-- 20261221234000_pivot_safemeds_and_businesses.sql
-- SafeMeds Africa v2.0 schema extension:
-- 1. Expand indicator/report types for medicines, herbal mixtures, and Ghana FDA registration numbers
-- 2. Add medicine metadata columns (FDA reg #, active ingredients, cardiac/condition risk notes)
-- 3. Add public.business_providers table for verified pharmacies, pharmacists & consultationists
-- 4. Seed authentic Ghana-first SafeMeds pilot records and verified business providers

alter table public.indicators drop constraint if exists indicators_type_check;
alter table public.indicators
  add constraint indicators_type_check
  check (type in ('medicine', 'herbal', 'fda_reg', 'url', 'phone'));

alter table public.reports drop constraint if exists reports_identifier_type_check;
alter table public.reports
  add constraint reports_identifier_type_check
  check (identifier_type in ('medicine', 'herbal', 'fda_reg', 'url', 'phone'));

alter table public.indicators add column if not exists fda_reg_number text;
alter table public.indicators add column if not exists active_ingredients text;
alter table public.indicators add column if not exists manufacturer text;
alter table public.indicators add column if not exists batch_number text;
alter table public.indicators add column if not exists condition_risks jsonb not null default '{}'::jsonb;

create table if not exists public.business_providers (
  id                  text primary key,
  business_name       text not null,
  provider_type       text not null check (provider_type in ('pharmacy', 'pharmacist', 'distributor', 'clinic')),
  license_number      text not null,
  license_body        text not null default 'Pharmacy Council Ghana',
  tier                text not null default 'verified_pharmacy' check (tier in ('verified_pharmacy', 'featured_consult', 'enterprise_shield')),
  monthly_fee_ghs     integer not null default 250,
  region              text not null,
  city                text not null,
  specialty           text not null,
  services            jsonb not null default '[]'::jsonb,
  featured_products   jsonb not null default '[]'::jsonb,
  consultation_fee    text not null default 'GHS 50 / consult',
  contact_phone       text not null,
  contact_email       text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'suspended')),
  bio                 text not null default '',
  created_at          timestamptz not null default now(),
  verified_at         timestamptz,
  moderator_note      text
);

create index if not exists business_providers_status_idx on public.business_providers (verification_status);
create index if not exists business_providers_type_idx on public.business_providers (provider_type);
create index if not exists business_providers_region_idx on public.business_providers (region);

alter table public.business_providers enable row level security;

-- Remove old v1 SafeLink illustrative seed rows so the public radar reflects SafeMeds Africa cleanly
delete from public.reports where id in ('rep-1001', 'rep-1002');
delete from public.appeals where id in ('app-201');
delete from public.audit_log where id in ('log-1', 'log-2');
delete from public.indicators where id in (
  'ind-prize-claim',
  'ind-momo-reversal',
  'ind-volta-scholarship',
  'ind-phone-impersonator',
  'ind-phone-romance',
  'ind-csa-official'
);

-- Seed SafeMeds Africa medicine, herbal, and Ghana FDA records (idempotent)
insert into public.indicators (
  id, type, canonical, domain, display_value, masked_value, confidence_status,
  report_count, independent_reporter_count, category_breakdown, primary_category,
  channels, region, is_illustrative_example, summary,
  last_reported_at, last_reviewed_at, reassess_after, resolution_note,
  fda_reg_number, active_ingredients, manufacturer, batch_number, condition_risks
) values
  (
    'med-omama-herbal', 'herbal', 'omama herbal mixture', null,
    'Omama Herbal Mixture', 'Omama Herbal Mixture', 'verified',
    24, 19, '{"adulterated_otc": 14, "unregistered_herbal": 10}'::jsonb, 'adulterated_otc',
    '["Open Market", "Commercial Bus", "WhatsApp / Social Media"]'::jsonb, 'Greater Accra & Ashanti Region', true,
    'Subject of Ghana FDA enforcement action after lab tests found hidden orthodox prescription drugs (including diazepam and undisclosed analgesics) dissolved into a product marketed as pure herbal.',
    now() - interval '1 day', now() - interval '1 day', now() + interval '90 days',
    'Confirmed Ghana FDA safety recall — adulteration with undeclared orthodox drugs.',
    'UNREGISTERED / RECALLED', 'Undeclared orthodox APIs (reported diazepam / analgesics)', 'Unlicensed producer', null,
    '{"heart":"Dangerous for heart & blood-pressure patients: undeclared painkillers and sedatives can spike blood pressure, mask chest warning signs, and clash with prescribed cardiac drugs.","diabetes":"Unmeasured hidden compounds can destabilize blood sugar and strain kidneys.","kidney":"Adulterated herbal mixtures carry high risk of acute kidney and liver injury.","pregnancy":"Strictly unsafe during pregnancy due to undeclared sedatives/pharmaceuticals.","general":"Do not consume. Product has been flagged for undeclared prescription ingredients."}'::jsonb
  ),
  (
    'med-nkoyo-tablets', 'herbal', 'nkoyo nnompe nnompe tablets', null,
    'Nkoyo / Nnompe Nnompe (Street OTC Pain Tablets)', 'Nkoyo / Nnompe Nnompe', 'verified',
    18, 15, '{"adulterated_otc": 11, "unregistered_herbal": 7}'::jsonb, 'adulterated_otc',
    '["Street Peddler", "Commercial Bus", "Open Market"]'::jsonb, 'Volta Region & Greater Accra', true,
    'Frequently peddled on commercial buses and open markets for body pain and vitality without valid Ghana FDA registration. Street samples have repeatedly tested positive for undeclared potent prescription NSAIDs and steroids.',
    now() - interval '2 days', now() - interval '1 day', now() + interval '60 days',
    'Verified high-risk unregistered street OTC product — FDA Ghana public warning.',
    'NONE (Unregistered)', 'Undeclared NSAIDs / steroids (variable street dosage)', 'Unknown / Street-peddled', null,
    '{"heart":"CRITICAL CARDIAC RISK: Hidden NSAIDs and steroids cause fluid retention, sudden blood-pressure spikes, and can cancel out antihypertensives like amlodipine or lisinopril.","diabetes":"Hidden steroids can cause dangerous blood-sugar surges.","kidney":"Unmeasured NSAID doses severely stress kidney filtration, especially alongside BP meds.","pregnancy":"Unsafe in pregnancy — hidden NSAIDs and steroids harm fetal development.","general":"Avoid unlabelled street tablets sold on buses or markets; ask a licensed pharmacist for FDA-registered relief."}'::jsonb
  ),
  (
    'med-amlodipine-batch', 'medicine', 'amlodipine 10mg batch am-409', null,
    'Amlodipine 10mg (Suspected Batch #AM-409)', 'Amlodipine 10mg · Batch #AM-409', 'under_review',
    9, 8, '{"counterfeit_suspected": 5, "degraded_storage": 4}'::jsonb, 'counterfeit_suspected',
    '["Unlicensed Chemical Shop", "Open Market"]'::jsonb, 'Volta Region (Ho & Sogakope)', true,
    'Community members and caregivers reported loose blister strips sold without outer cartons or moisture-barrier foil, accompanied by persistent uncontrolled blood pressure readings.',
    now() - interval '2 days', now() - interval '1 day', now() + interval '30 days',
    'Under pharmacist & FDA referral review for suspected substandard/heat-degraded antihypertensive batch.',
    'Missing outer carton / unverified', 'Amlodipine besylate 10mg (potency unverified)', 'Unverified distributor', 'AM-409',
    '{"heart":"HIGH SILENT RISK: Under-dosed or heat-degraded amlodipine leaves blood pressure dangerously high even when you take every pill daily—raising stroke and heart-failure risk.","diabetes":"Uncontrolled hypertension accelerates diabetic kidney and vascular damage.","kidney":"High uncontrolled blood pressure directly damages kidney vessels.","pregnancy":"Consult your doctor before taking any antihypertensive during pregnancy.","general":"Only buy blood-pressure refills in sealed moisture-barrier packs from verified licensed pharmacies."}'::jsonb
  ),
  (
    'med-miracle-bp-tea', 'herbal', 'miracle bp cure herbal bitters', null,
    'Miracle BP Cure Herbal Bitters (WhatsApp Ad)', 'Miracle BP Cure Herbal Bitters', 'under_review',
    7, 6, '{"unregistered_herbal": 5, "adverse_reaction": 2}'::jsonb, 'unregistered_herbal',
    '["WhatsApp / Social Media", "Phone Delivery"]'::jsonb, 'Greater Accra & Eastern Region', true,
    'Promoted on WhatsApp promising to permanently cure hypertension in 7 days and urging patients to stop taking hospital prescriptions. No Ghana FDA registration number listed on bottle.',
    now() - interval '3 days', now() - interval '2 days', now() + interval '45 days', null,
    'UNREGISTERED', 'Unverified botanical blend + alcohol base', 'Unverified WhatsApp seller', null,
    '{"heart":"EXTREME RISK: Stopping prescribed blood-pressure medication for an unregistered herbal cure can trigger rebound hypertensive crisis or stroke within days.","diabetes":"Alcohol-based bitters can cause unpredictable hypoglycemia with diabetes medicines.","kidney":"Unverified herbal extracts have caused acute kidney toxicity in chronic-care patients.","pregnancy":"Contains unverified herbs and alcohol — avoid during pregnancy.","general":"Never stop hospital prescriptions based on WhatsApp miracle-cure claims."}'::jsonb
  ),
  (
    'med-norvasc-verified', 'fda_reg', 'fda/sd.233-04192', null,
    'FDA/SD.233-04192 · Amlodipine 5mg (Licensed Pharmacy Pack)', 'FDA/SD.233-04192 · Amlodipine 5mg', 'official',
    0, 0, '{}'::jsonb, 'official',
    '["Licensed Pharmacy"]'::jsonb, 'National (Ghana FDA Registry)', true,
    'Illustrative verified Ghana FDA allopathic registration format for sealed moisture-barrier Amlodipine 5mg dispensed through licensed pharmacies.',
    null, now() - interval '1 day', now() + interval '365 days',
    'Matches Ghana FDA registration format; always confirm intact seal, expiry date, and pharmacist counseling.',
    'FDA/SD.233-04192', 'Amlodipine besylate 5mg', 'Licensed Pharmaceutical Manufacturer', 'NV-2026-08',
    '{"heart":"Standard first-line blood-pressure medicine when prescribed by a doctor and bought sealed from a licensed pharmacy. Never mix with unverified OTC painkillers without checking.","diabetes":"Generally compatible with diabetes therapy under physician supervision.","kidney":"Take at the prescribed daily dose and attend routine BP checks.","pregnancy":"Confirm dosing and suitability with your obstetrician.","general":"Verify intact blister foil, expiry date, and pharmacy receipt before use."}'::jsonb
  ),
  (
    'med-fda-official', 'fda_reg', 'fdaghana.gov.gh', 'fdaghana.gov.gh',
    'Food and Drugs Authority (Ghana FDA Official Portal)', 'fdaghana.gov.gh', 'official',
    0, 0, '{}'::jsonb, 'official',
    '["Official Authority"]'::jsonb, 'National (Ghana)', false,
    'Official Food and Drugs Authority (Ghana) medicine registry and adverse-event reporting authority. Toll-free: 0800 151 000 · WhatsApp: 055 111 2224 · SMS: 4015.',
    null, now() - interval '1 day', now() + interval '365 days',
    'Official national medicines regulatory authority under Public Health Act, 2012 (Act 851).',
    'OFFICIAL AUTHORITY', 'National Regulatory Verification Portal', 'Food and Drugs Authority Ghana', null,
    '{"heart":"Use the official Ghana FDA hotline (0800 151 000) or WhatsApp (055 111 2224) to report suspected counterfeit cardiac drugs.","general":"Official national authority for verifying registered allopathic and herbal medicines in Ghana."}'::jsonb
  )
on conflict (id) do nothing;

insert into public.reports (
  id, reference_code, indicator_id, identifier_type, canonical_identifier,
  display_identifier, category, channel, region, summary, evidence_types,
  is_anonymous, has_private_follow_up, moderation_status, created_at
) values
  (
    'rep-med-101', 'SM-2026-101', 'med-amlodipine-batch', 'medicine', 'amlodipine 10mg batch am-409',
    'Amlodipine 10mg · Batch #AM-409', 'degraded_storage', 'Unlicensed Chemical Shop', 'Sogakope, Volta Region',
    'Bought loose blister strips for my father without an outer box; tablets looked slightly discolored and his evening blood pressure stayed above 160/100.',
    '["Blister pack photo", "Missing outer box", "No FDA reg number"]'::jsonb, true, false, 'pending', now() - interval '1 day'
  ),
  (
    'rep-med-102', 'SM-2026-102', 'med-miracle-bp-tea', 'herbal', 'miracle bp cure herbal bitters',
    'Miracle BP Cure Herbal Bitters', 'unregistered_herbal', 'WhatsApp / Social Media', 'Greater Accra',
    'Seller in a family WhatsApp group claimed this herbal bottle replaces hospital heart pills in 7 days. Bottle has no FDA registration number or ingredient list.',
    '["Label photo", "No FDA reg number", "WhatsApp claim"]'::jsonb, false, true, 'pending', now() - interval '2 days'
  )
on conflict (id) do nothing;

insert into public.appeals (
  id, reference_code, indicator_id, identifier_display, reason, status, created_at
) values
  (
    'app-med-201', 'APL-2026-201', 'med-amlodipine-batch', 'Amlodipine 10mg · Batch #AM-409',
    'Authorized regional distributor requests clarity that sealed cartons from licensed pharmacies are unaffected; issue appears restricted to loose open-air strips.',
    'pending', now() - interval '1 day'
  )
on conflict (id) do nothing;

insert into public.audit_log (id, timestamp, action, target, note) values
  (
    'log-med-1', now() - interval '1 day', 'verified_recall',
    'Omama Herbal Mixture',
    'Verified against Ghana FDA public alert for undeclared orthodox drug adulteration.'
  ),
  (
    'log-med-2', now() - interval '1 day', 'verified_provider',
    'Accra Heart & Care Pharmacy',
    'Verified Pharmacy Council Ghana license PCG-ACC-4821 and approved Featured Consultationist listing.'
  )
on conflict (id) do nothing;

-- Seed Verified Business Providers (Pharmacies, Pharmacists, Clinics, Distributors)
insert into public.business_providers (
  id, business_name, provider_type, license_number, license_body, tier, monthly_fee_ghs,
  region, city, specialty, services, featured_products, consultation_fee,
  contact_phone, contact_email, verification_status, bio, verified_at, moderator_note
) values
  (
    'prov-accra-heart', 'Accra Heart & Care Pharmacy', 'pharmacy', 'PCG-ACC-4821', 'Pharmacy Council Ghana',
    'featured_consult', 600, 'Greater Accra', 'Osu, Accra', 'Cardiovascular & Chronic Disease Refills',
    '["Temperature-controlled BP & heart refills", "1-on-1 pharmacist interaction check", "Same-day family caregiver delivery"]'::jsonb,
    '["Amlodipine 5mg/10mg (FDA Verified)", "Lisinopril 10mg (Sealed Foil)", "Atorvastatin 20mg", "Home BP Monitors"]'::jsonb,
    'Free with refill · GHS 40 consult', '+233 30 278 4410', 'care@accraheartpharmacy.example',
    'verified', 'Licensed retail & chronic-care pharmacy specializing in verified cold-chain cardiovascular, hypertension, and diabetes prescriptions.',
    now() - interval '5 days', 'License verified against Pharmacy Council Ghana directory.'
  ),
  (
    'prov-dr-mensah', 'Pharm. Esi Mensah — Tele-Pharmacist', 'pharmacist', 'PCG-RPH-9104', 'Pharmacy Council Ghana',
    'featured_consult', 600, 'National (Remote & Accra)', 'Accra / WhatsApp Video', 'Drug-Herb Interaction & Elder Medication Review',
    '["15-min family medication cabinet audit", "Heart & hypertension OTC interaction review", "Twi, Ewe & English patient counseling"]'::jsonb,
    '["Medication Reconciliation Plan", "Caregiver Refill Verification Checklist"]'::jsonb,
    'GHS 50 / 15-min consult', '+233 24 550 8821', 'esi.mensah@safemedspartners.example',
    'verified', 'Registered clinical pharmacist helping families audit parents’ prescription, OTC, and herbal medicines for hidden cardiac interactions.',
    now() - interval '4 days', 'Registered Pharmacist credentials confirmed.'
  ),
  (
    'prov-volta-med', 'Volta Care Licensed Pharmacy', 'pharmacy', 'PCG-VLT-2190', 'Pharmacy Council Ghana',
    'verified_pharmacy', 250, 'Volta Region', 'Ho & Sogakope', 'Essential Medicines & Community Counseling',
    '["FDA-registered allopathic & certified herbal stock", "Blood pressure checks", "Sealed blister-pack verification"]'::jsonb,
    '["Amlodipine 5mg", "Losartan 50mg", "Metformin 500mg", "FDA-registered Antimalarials"]'::jsonb,
    'GHS 20 BP check · Free counseling', '+233 36 202 5184', 'info@voltacarepharm.example',
    'verified', 'Community-trusted licensed pharmacy serving Ho, Sogakope, and surrounding Volta communities with verified essential medicines.',
    now() - interval '3 days', 'Pharmacy Council license verified.'
  ),
  (
    'prov-korle-cardio', 'Korle-Bu Area Cardiac & Med Clinic', 'clinic', 'HEFRA-ACC-1142', 'HeFRA & Ghana Medical & Dental Council',
    'featured_consult', 600, 'Greater Accra', 'Korle-Bu, Accra', 'Hypertension & Heart Risk Management',
    '["Cardiology medication review", "ECG & blood-pressure optimization", "Post-adverse-reaction clinical triage"]'::jsonb,
    '["Comprehensive Heart & Medication Review Package"]'::jsonb,
    'GHS 150 / specialist review', '+233 30 266 9033', 'clinic@korlecardio.example',
    'verified', 'Outpatient cardiology and internal medicine practice helping hypertensive patients transition safely off unverified OTC products.',
    now() - interval '2 days', 'HeFRA facility license verified.'
  ),
  (
    'prov-kumasi-pending', 'Ashanti Wellness Herbal & Pharmacy Hub', 'pharmacy', 'PCG-ASH-7730', 'Pharmacy Council Ghana',
    'verified_pharmacy', 250, 'Ashanti Region', 'Kumasi', 'FDA-Registered Herbal & Orthodox Medicines',
    '["FDA-registered herbal medicines only", "Pharmacist screening before dispensing"]'::jsonb,
    '["FDA-Certified Herbal Bitters", "Essential Hypertension Refills"]'::jsonb,
    'GHS 30 consult', '+233 32 204 8891', 'hello@ashantiwellness.example',
    'pending', 'Application awaiting Pharmacy Council license verification by SafeMeds moderators.',
    null, null
  )
on conflict (id) do nothing;
