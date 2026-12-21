-- 20261221231000_init_safelink_schema.sql
-- SafeLink Africa v2.0 PostgreSQL schema (server-side access via @aws-amplifygen3/db-js)
-- Row Level Security is enabled on every table with no anon/authenticated grants
-- until Amplify Auth is added in a later milestone.

create table if not exists public.app_settings (
  key        text primary key,
  value      text,
  updated_at timestamptz not null default now()
);

create table if not exists public.indicators (
  id                         text primary key,
  type                       text not null check (type in ('url', 'phone')),
  canonical                  text not null unique,
  domain                     text,
  display_value              text not null,
  masked_value               text not null,
  confidence_status          text not null check (confidence_status in ('verified', 'under_review', 'unverified', 'cleared', 'official', 'appealed')),
  report_count               integer not null default 0,
  independent_reporter_count integer not null default 0,
  category_breakdown         jsonb not null default '{}'::jsonb,
  primary_category           text not null default 'financial_scam',
  channels                   jsonb not null default '[]'::jsonb,
  region                     text not null default 'Volta Region, Ghana',
  is_illustrative_example    boolean not null default false,
  summary                    text not null default '',
  last_reported_at           timestamptz,
  last_reviewed_at           timestamptz,
  reassess_after             timestamptz,
  resolution_note            text,
  created_at                 timestamptz not null default now()
);

create index if not exists indicators_type_idx on public.indicators (type);
create index if not exists indicators_status_idx on public.indicators (confidence_status);
create index if not exists indicators_domain_idx on public.indicators (domain);

create table if not exists public.reports (
  id                    text primary key,
  reference_code        text not null unique,
  indicator_id          text not null references public.indicators (id) on delete cascade,
  identifier_type       text not null check (identifier_type in ('url', 'phone')),
  canonical_identifier  text not null,
  display_identifier    text not null,
  category              text not null,
  channel               text not null,
  region                text not null,
  summary               text not null,
  evidence_types        jsonb not null default '[]'::jsonb,
  is_anonymous          boolean not null default true,
  has_private_follow_up boolean not null default false,
  moderation_status     text not null default 'pending' check (moderation_status in ('pending', 'verified', 'under_review', 'dismissed')),
  created_at            timestamptz not null default now(),
  reviewed_at           timestamptz,
  moderator_note        text
);

create index if not exists reports_indicator_idx on public.reports (indicator_id);
create index if not exists reports_status_idx on public.reports (moderation_status);
create index if not exists reports_created_at_idx on public.reports (created_at desc);

create table if not exists public.appeals (
  id                 text primary key,
  reference_code     text not null unique,
  indicator_id       text references public.indicators (id) on delete set null,
  identifier_display text not null,
  reason             text not null,
  status             text not null default 'pending' check (status in ('pending', 'upheld_cleared', 'declined')),
  created_at         timestamptz not null default now(),
  resolved_at        timestamptz,
  resolution_note    text
);

create index if not exists appeals_indicator_idx on public.appeals (indicator_id);
create index if not exists appeals_status_idx on public.appeals (status);
create index if not exists appeals_created_at_idx on public.appeals (created_at desc);

create table if not exists public.audit_log (
  id        text primary key,
  timestamp timestamptz not null default now(),
  action    text not null,
  target    text not null,
  note      text not null
);

create index if not exists audit_log_timestamp_idx on public.audit_log (timestamp desc);

-- Enable Row Level Security on all tables (server connects via amplify_admin; no public Data API grants)
alter table public.app_settings enable row level security;
alter table public.indicators   enable row level security;
alter table public.reports      enable row level security;
alter table public.appeals      enable row level security;
alter table public.audit_log    enable row level security;

-- Seed initial pilot indicators (idempotent)
insert into public.indicators (
  id, type, canonical, domain, display_value, masked_value, confidence_status,
  report_count, independent_reporter_count, category_breakdown, primary_category,
  channels, region, is_illustrative_example, summary,
  last_reported_at, last_reviewed_at, reassess_after, resolution_note
) values
  (
    'ind-prize-claim', 'url', 'example-prize-claim.com', 'example-prize-claim.com',
    'example-prize-claim[.]com', 'example-prize-claim[.]com', 'under_review',
    12, 11, '{"phishing": 8, "financial_scam": 4}'::jsonb, 'phishing',
    '["WhatsApp", "SMS"]'::jsonb, 'Volta Region Pilot (Sogakope & Ho)', true,
    'Illustrative WhatsApp prize lure claiming recipients won GHS 5,000 and requesting Mobile Money verification fees.',
    now() - interval '1 day', now() - interval '1 day', now() + interval '45 days', null
  ),
  (
    'ind-momo-reversal', 'url', 'mtn-momo-reversal-gh.com', 'mtn-momo-reversal-gh.com',
    'mtn-momo-reversal-gh[.]com', 'mtn-momo-reversal-gh[.]com', 'verified',
    19, 16, '{"impersonation": 11, "financial_scam": 8}'::jsonb, 'impersonation',
    '["SMS", "WhatsApp"]'::jsonb, 'Volta Region & Greater Accra', true,
    'Verified lookalike domain impersonating Mobile Money reversal support to harvest PINs and one-time approval codes.',
    now() - interval '2 days', now() - interval '1 day', now() + interval '60 days',
    'Confirmed impersonation pattern; referred to Ghana CSA.'
  ),
  (
    'ind-volta-scholarship', 'url', 'volta-scholarship-portal.xyz', 'volta-scholarship-portal.xyz',
    'volta-scholarship-portal[.]xyz', 'volta-scholarship-portal[.]xyz', 'under_review',
    7, 6, '{"phishing": 4, "financial_scam": 3}'::jsonb, 'financial_scam',
    '["WhatsApp", "Facebook"]'::jsonb, 'Volta Region Pilot', true,
    'Targets senior high school and tertiary students with fake district bursary applications requiring an upfront processing transfer.',
    now() - interval '3 days', now() - interval '2 days', now() + interval '45 days', null
  ),
  (
    'ind-phone-impersonator', 'phone', '+233240004192', null,
    '+233 24 000 4192', '+233 24 *** 4192', 'verified',
    8, 7, '{"impersonation": 5, "financial_scam": 3}'::jsonb, 'impersonation',
    '["Phone Call", "WhatsApp"]'::jsonb, 'Volta Region Pilot', true,
    '5 reports relate to suspected impersonation of telecom agents; 3 relate to suspected Mobile Money reversal scams.',
    now() - interval '2 days', now() - interval '1 day', now() + interval '30 days',
    'Scheduled for 30-day reassessment due to phone number reassignment safeguards.'
  ),
  (
    'ind-phone-romance', 'phone', '+233500008314', null,
    '+233 50 000 8314', '+233 50 *** 8314', 'unverified',
    3, 3, '{"financial_scam": 2, "harassment_blackmail": 1}'::jsonb, 'financial_scam',
    '["WhatsApp", "Instagram"]'::jsonb, 'National (Ghana)', true,
    'Unverified community reports alleging fake investment pitches and pressure to move chats off-platform.',
    now() - interval '6 days', null, now() + interval '30 days', null
  ),
  (
    'ind-csa-official', 'url', 'csa.gov.gh', 'csa.gov.gh',
    'csa[.]gov[.]gh', 'csa[.]gov[.]gh', 'official',
    0, 0, '{}'::jsonb, 'official',
    '["Official Portal"]'::jsonb, 'National (Ghana)', false,
    'Official Cyber Security Authority (Ghana) incident reporting portal. Call/SMS 292 or WhatsApp 0501603111.',
    null, now() - interval '1 day', now() + interval '365 days',
    'Verified official national cybersecurity authority.'
  )
on conflict (id) do nothing;

insert into public.reports (
  id, reference_code, indicator_id, identifier_type, canonical_identifier,
  display_identifier, category, channel, region, summary, evidence_types,
  is_anonymous, has_private_follow_up, moderation_status, created_at
) values
  (
    'rep-1001', 'SL-2026-1001', 'ind-volta-scholarship', 'url', 'volta-scholarship-portal.xyz',
    'volta-scholarship-portal[.]xyz', 'financial_scam', 'WhatsApp', 'Sogakope, Volta Region',
    'Link shared in a student WhatsApp group asking applicants to pay GHS 45 Mobile Money registration fee.',
    '["Message text pattern", "Defanged link"]'::jsonb, true, false, 'pending', now() - interval '1 day'
  ),
  (
    'rep-1002', 'SL-2026-1002', 'ind-phone-romance', 'phone', '+233500008314',
    '+233 50 *** 8314', 'harassment_blackmail', 'WhatsApp', 'Ho, Volta Region',
    'Caller threatened to publish edited images unless a transfer was sent. Reporter advised to contact CSA on 292.',
    '["Call log metadata"]'::jsonb, false, true, 'pending', now() - interval '2 days'
  )
on conflict (id) do nothing;

insert into public.appeals (
  id, reference_code, indicator_id, identifier_display, reason, status, created_at
) values
  (
    'app-201', 'APL-2026-201', 'ind-phone-romance', '+233 50 *** 8314',
    'Number owner states SIM was recently reissued by telecom provider and requests reassessment.',
    'pending', now() - interval '1 day'
  )
on conflict (id) do nothing;

insert into public.audit_log (id, timestamp, action, target, note) values
  (
    'log-1', now() - interval '1 day', 'verified_indicator',
    'mtn-momo-reversal-gh[.]com',
    'Verified lookalike domain pattern and prepared CSA referral summary.'
  ),
  (
    'log-2', now() - interval '1 day', 'scheduled_reassessment',
    '+233 24 *** 4192',
    'Set 30-day expiry reassessment window per Act 843 data minimization policy.'
  )
on conflict (id) do nothing;
