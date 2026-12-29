-- 20261229111500_partner_media_websites_and_academy.sql
-- SafeMeds Africa:
-- 1. Add logo_url, storefront_url, website_url, locality columns to public.business_providers
-- 2. Populate real downloaded partner logos/storefront photos, official websites, localities & free community-directory framing
-- 3. Create public.academy_lessons (RLS enabled, server-side only) and seed the 4 Health Academy lessons

alter table public.business_providers add column if not exists logo_url text;
alter table public.business_providers add column if not exists storefront_url text;
alter table public.business_providers add column if not exists website_url text;
alter table public.business_providers add column if not exists locality text;

-- Update all 15 real Accra pharmacies with verified media, websites, localities, and free social-project wording
update public.business_providers set
  locality = 'Osu',
  logo_url = null,
  storefront_url = null,
  website_url = 'https://palacepharmacy.org/',
  monthly_fee_ghs = 0,
  bio = 'Established Osu pharmacy at Danquah Circle. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-palace-osu';

update public.business_providers set
  locality = 'Osu',
  logo_url = '/assets/partners/complete-logo.png',
  storefront_url = '/assets/partners/complete-store.jpg',
  website_url = 'https://completechemistltd.com/',
  monthly_fee_ghs = 0,
  bio = 'Established pharmacy on Osu La Crescent serving central Accra families. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-complete-chemist';

update public.business_providers set
  locality = 'Osu',
  logo_url = null,
  storefront_url = null,
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Long-standing Ringway Estates / Osu pharmacy. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-angola-road';

update public.business_providers set
  locality = 'Osu',
  logo_url = null,
  storefront_url = '/assets/partners/healthplus-store.jpg',
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Conveniently located opposite The Trust Hospital in Osu. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-healthplus-osu';

update public.business_providers set
  locality = 'East Legon',
  logo_url = '/assets/partners/ecpl-logo.jpg',
  storefront_url = null,
  website_url = 'https://ecpl.com.gh/',
  monthly_fee_ghs = 0,
  bio = 'East Cantonments Pharmacy Ltd (ECPL) branch at American House, East Legon. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-ecpl-east-legon';

update public.business_providers set
  locality = 'Cantonments',
  logo_url = '/assets/partners/ecpl-logo.jpg',
  storefront_url = null,
  website_url = 'https://ecpl.com.gh/',
  monthly_fee_ghs = 0,
  bio = 'East Cantonments Pharmacy Ltd (ECPL) Cantonments branch on Giffard Road. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-ecpl-cantonments';

update public.business_providers set
  locality = 'West Airport',
  logo_url = '/assets/partners/ecpl-logo.jpg',
  storefront_url = null,
  website_url = 'https://ecpl.com.gh/',
  monthly_fee_ghs = 0,
  bio = 'East Cantonments Pharmacy Ltd (ECPL) West Airport branch. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-ecpl-airport';

update public.business_providers set
  locality = 'Labone',
  logo_url = '/assets/partners/ecpl-logo.jpg',
  storefront_url = null,
  website_url = 'https://ecpl.com.gh/',
  monthly_fee_ghs = 0,
  bio = 'East Cantonments Pharmacy Ltd (ECPL) North Labone branch. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-ecpl-labone';

update public.business_providers set
  locality = 'East Legon',
  logo_url = '/assets/partners/equity-logo.jpg',
  storefront_url = '/assets/partners/equity-store.jpg',
  website_url = 'https://equity-pharmacy.com/',
  monthly_fee_ghs = 0,
  bio = 'Community pharmacy along Jungle Road, East Legon. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-equity-east-legon';

update public.business_providers set
  locality = 'East Legon',
  logo_url = '/assets/partners/themall-logo.jpg',
  storefront_url = null,
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Located inside A&C Mall, East Legon (Ground Floor, Store 15A). Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-mall-pharmacy';

update public.business_providers set
  locality = 'East Legon',
  logo_url = null,
  storefront_url = null,
  website_url = 'https://unihealthrx.com/',
  monthly_fee_ghs = 0,
  bio = 'Community pharmacy on Boundary Road, East Legon. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-unihealth-east-legon';

update public.business_providers set
  locality = 'Labone',
  logo_url = null,
  storefront_url = '/assets/partners/medipoint-store.jpg',
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Neighborhood pharmacy on 4th Soula Street, North Labone. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-medipoint-labone';

update public.business_providers set
  locality = 'Madina',
  logo_url = '/assets/partners/enviro-logo.jpg',
  storefront_url = null,
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Community pharmacy on New Road, Madina. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-enviro-madina';

update public.business_providers set
  locality = 'Madina',
  logo_url = null,
  storefront_url = '/assets/partners/genesis-store.jpg',
  website_url = null,
  monthly_fee_ghs = 0,
  bio = 'Serving Madina New Road Market commuters and families. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-genesis-madina';

update public.business_providers set
  locality = 'Spintex',
  logo_url = '/assets/partners/ernest-logo.webp',
  storefront_url = '/assets/partners/ernest-store.jpg',
  website_url = 'https://ernestchemists.com.gh/',
  monthly_fee_ghs = 0,
  bio = 'Major Ghanaian pharmaceutical retailer branch at Coca-Cola Roundabout, Spintex. Listed free as part of SafeMeds Africa''s community pharmacy directory (not formally partnered yet — call directly to confirm stock and hours).'
where id = 'accra-ernest-spintex';

-- Health Academy Lessons table (admin-editable, RLS enabled, server-side only)
create table if not exists public.academy_lessons (
  id           text primary key,
  lesson_order integer not null default 1,
  title        text not null,
  duration     text not null default '4 min',
  audience     text not null default 'Everyone & Caregivers',
  summary      text not null,
  checklist    jsonb not null default '[]'::jsonb,
  local_guides jsonb not null default '{}'::jsonb,
  quiz         jsonb not null default '{}'::jsonb,
  updated_at   timestamptz not null default now()
);

create index if not exists academy_lessons_order_idx on public.academy_lessons (lesson_order asc);

alter table public.academy_lessons enable row level security;

insert into public.academy_lessons (
  id, lesson_order, title, duration, audience, summary, checklist, local_guides, quiz
) values
  (
    'lesson-heart-otc', 1,
    'Why non-FDA herbal & street painkillers silently harm heart patients',
    '4 min',
    'Heart Patients & Family Caregivers',
    'Understand why an unregistered herbal tonic or bus-peddled pain tablet that feels "fast-acting" can silently spike blood pressure or cancel out cardiac pills.',
    '["Unlicensed herbal mixtures in Ghana have been caught containing hidden orthodox steroids and painkillers (NSAIDs).","NSAIDs and steroids cause fluid retention and can make blood-pressure pills like amlodipine or lisinopril stop working.","Always scan or check the bottle in SafeMeds and ask a verified pharmacist before mixing OTC remedies with heart prescriptions."]'::jsonb,
    '{"ewe":"Atike maɖoɖoɖiwo kple gbe-atike siwo dzraƒewo dzrana le mɔ dzi la tea ŋu kɔa ʋusɔgbɔ ɖe dzi eye wogblẽa dzi-atikewo ƒe dɔwɔwɔ. Kpɔ Ghana FDA xexlẽdzesi gbã.","twi":"Abɔnten nnuro ne ahaban nnuro a Ghana FDA nnyee ntom tumi kura nnuro a wɔahunta mu a ɛma mogya mmorosoɔ kɔ soro prɛko pɛ na ɛsɛe wo akoma nnuro adwuma."}'::jsonb,
    '{"question":"Your father takes daily blood-pressure pills and buys an unregistered fast pain relief herbal bottle from a commercial bus because his knees ache. What is the biggest hidden risk?","options":["The bottle simply tastes bitter with no medical effect","It may contain undeclared NSAIDs or steroids that spike his blood pressure and clash with his heart meds","Herbal bottles never interact with hospital prescriptions"],"correctIndex":1,"explanation":"Ghana FDA recalls have repeatedly found hidden orthodox painkillers and steroids inside unregistered herbal mixtures—posing a silent stroke and heart-failure hazard for hypertensive patients."}'::jsonb
  ),
  (
    'lesson-fda-reg', 2,
    'How to check a Ghana FDA registration number & packaging seal',
    '4 min',
    'Everyone & Caregivers',
    'Three 10-second physical checks every family should do before opening a medicine box or bottle.',
    '["Look for a printed Ghana FDA registration number (e.g. FDA/SD... for orthodox drugs, FDA/HD... for herbal products).","Check that the blister foil, tamper seal, batch number, and expiry date are intact—avoid loose cut strips sold without boxes.","Cross-check suspicious names or batches in SafeMeds or on fdaghana.gov.gh before taking."]'::jsonb,
    '{"ewe":"Hafi nàno atike aɖeke la, kpɔ Ghana FDA ŋkɔŋlɔɖi xexlẽdzesi (abe FDA/SD alo FDA/HD ene), ŋkeke si dzi wòawu enu, kple be eƒe akpa meʋu o.","twi":"Ansa na wobɛnom aduro biara no, hwɛ Ghana FDA nɔma (te sɛ FDA/SD anaa FDA/HD), berɛ a ɛbɛsɛe, ne sɛ adaka no mu mmueeɛ."}'::jsonb,
    '{"question":"Which detail on a medicine pack is a major warning sign of a substandard or unregistered product?","options":["A sealed foil blister inside a box with an FDA/SD registration number and clear expiry date","Loose unlabelled tablets cut from a sheet with no outer box, no FDA number, and no expiry date","A pharmacy receipt showing the pharmacist license number"],"correctIndex":1,"explanation":"Loose, unboxed strips hide expiry dates and batch numbers and expose temperature-sensitive drugs to tropical heat and humidity."}'::jsonb
  ),
  (
    'lesson-heat-bp', 3,
    'Why heat and open-air stalls ruin blood-pressure medicines',
    '5 min',
    'Hypertension & Chronic-Care Families',
    'Even a real factory pill can become dangerously weak if stored in direct sun or humid open-air kiosks.',
    '["Studies across Sub-Saharan Africa (including the SEVEN Study) found high failure rates in heat-exposed amlodipine and captopril.","Substandard heart pills look identical to good pills—so patients believe they are protected while blood pressure stays dangerously high.","Buy chronic-care refills from climate-controlled, Pharmacy Council-verified pharmacies and store them away from kitchen heat or car dashboards."]'::jsonb,
    '{"ewe":"Ŋdɔkuku kple yaƒoƒo gblẽa ʋusɔgbɔ-atikewo abe Amlodipine ene. Ƒle atike le atikedzraƒe si me fafɛ le eye dziɖuɖua da asi ɖo ko.","twi":"Awia ne ɔhyew sɛe mogya mmorosoɔ nnuro te sɛ Amlodipine ntɛm. Tɔ wo nnuro firi pharmacy a wɔama wɔn kwan a ɛhɔ yɛ nwunu nko ara."}'::jsonb,
    '{"question":"Why can a blood-pressure medicine bought from a sunny roadside kiosk fail even if it was not originally manufactured as a fake?","options":["Heat and humidity break down the active ingredient, leaving the pill too weak to control blood pressure","Roadside pills expire only after 10 years","Blood-pressure tablets are unaffected by moisture"],"correctIndex":0,"explanation":"Moisture and high tropical temperatures degrade active pharmaceutical ingredients like captopril and amlodipine—turning genuine pills into substandard ones."}'::jsonb
  ),
  (
    'lesson-caregiver-talk', 4,
    'How to protect aging parents without conflict (Caregiver Guide)',
    '5 min',
    'Adult Children & Family Caregivers',
    'Practical ways to audit a parent''s medicine shelf together and replace risky OTC habits with trusted pharmacist support.',
    '["Do a calm monthly medicine shelf check together—snap photos of every bottle and strip in SafeMeds.","Share the 1-tap SafeMeds Family Check Card in your family WhatsApp group so everyone stays aligned.","Book a 15-minute medication interaction check with a licensed pharmacist who speaks Twi or Ewe so your parent hears guidance from a trusted clinician."]'::jsonb,
    '{"ewe":"Dzro dzilawo ƒe atikewo me kpli wo le ŋutifafa me ɣleti sia ɣleti. Zã SafeMeds tsɔ do atikewo kpɔ eye nàbia atikewɔla si dzi woda asi ɖo.","twi":"Hwɛ w''awofoɔ nnuro mu bɔkɔɔ bosome biara. Fa SafeMeds hwɛ nnuro no mu na ma pharmacist a ɔka Twi anaa Ewe ne wɔn nkasa."}'::jsonb,
    '{"question":"What is the most effective way to help a parent who keeps buying unapproved herbal cures from WhatsApp ads?","options":["Argue with them without offering a safe alternative","Check the bottle together in SafeMeds (in Twi/Ewe), show the exact heart consequence, and connect them with a licensed pharmacist","Tell them to stop all medications completely"],"correctIndex":1,"explanation":"Combining plain-language consequence explanations in a parent''s own language with a warm licensed pharmacist consultation builds lasting trust."}'::jsonb
  )
on conflict (id) do nothing;
