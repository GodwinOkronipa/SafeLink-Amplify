export type NavTab = 'check' | 'report' | 'radar' | 'businesses' | 'academy' | 'admin';

export type HealthConditionId = 'heart' | 'diabetes' | 'kidney' | 'pregnancy' | 'general';

export type ConfidenceStatus =
  | 'verified'
  | 'under_review'
  | 'unverified'
  | 'cleared'
  | 'official';

export type AssessmentState =
  | 'no_reports'
  | 'suspicious'
  | 'verified_threat'
  | 'insufficient_info'
  | 'official'
  | 'unable_to_check';

export type RiskLevel = 'high' | 'elevated' | 'low' | 'official' | 'unknown';

export type CheckStageKey = 'validate' | 'reports' | 'web_search' | 'intelligence' | 'assessment';

export interface CheckStageItem {
  key: CheckStageKey;
  label: string;
  status: 'pending' | 'active' | 'done' | 'error';
  detail?: string;
}

export interface RecentCheckItem {
  displayValue: string;
  rawInput: string;
  type: 'medicine' | 'herbal' | 'fda_reg' | 'url' | 'phone';
  statusLabel: string;
  assessmentState: AssessmentState;
  checkedAt: string;
}

export interface RiskSignal {
  rule: string;
  points: number;
  impact: 'danger' | 'warn' | 'neutral' | 'safe';
  detail: string;
}

export interface ConditionGuidance {
  conditionId: HealthConditionId;
  conditionLabel: string;
  severity: 'safe' | 'caution' | 'danger';
  headline: string;
  detail: string;
  localGuides: {
    twi: string;
    ewe: string;
  };
}

export interface GhanaFdaChannels {
  organization: string;
  phoneAndSms: string;
  whatsapp: string;
  email: string;
  website: string;
  dataProtectionAct: string;
}

export interface BusinessProvider {
  id: string;
  businessName: string;
  providerType: 'pharmacy' | 'pharmacist' | 'distributor' | 'clinic';
  licenseNumber: string;
  licenseBody: string;
  tier: 'verified_pharmacy' | 'featured_consult' | 'enterprise_shield';
  monthlyFeeGhs: number;
  region: string;
  city: string;
  locality?: string | null;
  specialty: string;
  services: string[];
  featuredProducts: string[];
  consultationFee: string;
  contactPhone: string;
  contactEmail?: string | null;
  logoUrl?: string | null;
  storefrontUrl?: string | null;
  websiteUrl?: string | null;
  verificationStatus: 'pending' | 'verified' | 'suspended';
  bio: string;
  createdAt: string;
  verifiedAt?: string | null;
  moderatorNote?: string | null;
}

export interface BusinessPlan {
  id: 'verified_pharmacy' | 'featured_consult' | 'enterprise_shield';
  name: string;
  monthlyFeeGhs: number;
  audience: string;
  highlight: boolean;
  features: string[];
}

export interface MedicineCheckResult {
  ok: boolean;
  assessmentState?: AssessmentState;
  sourceLabel?: string | null;
  query: {
    type: 'medicine' | 'herbal' | 'fda_reg' | 'url' | 'phone';
    displayValue: string;
    maskedValue: string;
    defanged: boolean;
  };
  foundInDatabase: boolean;
  indicatorId: string | null;
  isIllustrativeExample: boolean;
  sourceUrl?: string | null;
  reportCount: number;
  categoryBreakdown: Record<string, number>;
  channels: string[];
  region: string;
  lastReportedAt: string | null;
  lastReviewedAt: string | null;
  reassessAfter: string | null;
  summary: string | null;
  fdaRegNumber?: string | null;
  activeIngredients?: string | null;
  manufacturer?: string | null;
  batchNumber?: string | null;
  visionNote?: string | null;
  photoQuality?: 'clear' | 'blurry' | 'no_medicine' | 'needs_back_label';
  photoIssueMessage?: string | null;
  visualContext?: string | null;
  drugClassAdvice?: string | null;
  safetyPolicyNote?: string | null;
  communityReports?: {
    referenceCode: string;
    region: string;
    channel: string;
    category: string;
    summary: string;
    createdAt: string;
    moderationStatus: string;
  }[];
  webSearchResults?: {
    title: string;
    source: string;
    publishedAt: string | null;
    url: string;
    isWarningSignal: boolean;
  }[];
  drugReference?: {
    title: string;
    summary: string;
    url: string | null;
  } | null;
  agentMode?: 'amazon-bedrock' | 'deterministic-fallback';
  agentTrace?: { tool: string; summary: string }[];
  conditionGuidance?: ConditionGuidance;
  matchedLocation?: string | null;
  recommendedProviders?: BusinessProvider[];
  riskScore: number;
  riskLevel: RiskLevel;
  confidenceStatus: ConfidenceStatus;
  statusLabel: string;
  recommendedAction: string;
  signals: RiskSignal[];
  disclaimer: string;
  fdaReferral?: GhanaFdaChannels;
  csaReferral?: GhanaFdaChannels;
}

export interface MedicineIndicator {
  id: string;
  type: 'medicine' | 'herbal' | 'fda_reg' | 'url' | 'phone';
  displayIdentifier: string;
  maskedIdentifier: string;
  confidenceStatus: ConfidenceStatus | 'appealed';
  riskLevel: RiskLevel;
  riskScore: number;
  statusLabel: string;
  recommendedAction: string;
  reportCount: number;
  categoryBreakdown: Record<string, number>;
  primaryCategory: string;
  channels: string[];
  region: string;
  summary: string;
  fdaRegNumber?: string | null;
  activeIngredients?: string | null;
  manufacturer?: string | null;
  batchNumber?: string | null;
  isIllustrativeExample: boolean;
  sourceLabel?: string | null;
  sourceUrl?: string | null;
  lastReportedAt: string | null;
  lastReviewedAt: string | null;
  reassessAfter: string | null;
  signals: RiskSignal[];
}

export interface SafetyTrend {
  id: string;
  title: string;
  region: string;
  risk: string;
  detail: string;
}

export interface OverviewData {
  productName: string;
  tagline: string;
  mission: string;
  pilotContext: string;
  fdaChannels?: GhanaFdaChannels;
  csaChannels?: GhanaFdaChannels;
  metrics: {
    moderatedIndicators: number;
    verifiedWarnings: number;
    underReview: number;
    totalCommunityReports: number;
    pendingAppeals: number;
    verifiedProviders?: number;
  };
  trends: SafetyTrend[];
}

export interface MedicineReportRecord {
  id: string;
  referenceCode: string;
  indicatorId: string;
  identifierType: 'medicine' | 'herbal' | 'fda_reg' | 'url' | 'phone';
  canonicalIdentifier: string;
  displayIdentifier: string;
  category: string;
  channel: string;
  region: string;
  summary: string;
  evidenceTypes: string[];
  isAnonymous: boolean;
  hasPrivateFollowUp: boolean;
  duplicateReportCount?: number;
  moderationStatus: 'pending' | 'verified' | 'under_review' | 'dismissed';
  createdAt: string;
  reviewedAt: string | null;
  moderatorNote: string | null;
}

export interface AppealRecord {
  id: string;
  referenceCode: string;
  indicatorId: string | null;
  identifierDisplay: string;
  reason: string;
  status: 'pending' | 'upheld_cleared' | 'declined';
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  target: string;
  note: string;
}

export interface AcademyLesson {
  id: string;
  number: number;
  title: string;
  duration: string;
  audience: string;
  summary: string;
  checklist: string[];
  localGuides: {
    ewe: string;
    twi: string;
  };
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface HealthAcademyData {
  title: string;
  subtitle: string;
  fellowshipAlignment: {
    track: string;
    pilotArea: string;
    targets: string[];
  };
  lessons: AcademyLesson[];
  fdaChannels?: GhanaFdaChannels;
}

export interface AdminAuthStatus {
  authMode?: 'amplify-auth' | 'passcode';
  envConfigured: boolean;
  bootstrapClaimed: boolean;
  requiresSetup: boolean;
}

export interface AdminQueueData {
  reports: MedicineReportRecord[];
  indicators: MedicineIndicator[];
  appeals: AppealRecord[];
  providers?: BusinessProvider[];
  academyLessons?: AcademyLesson[];
  auditLog: AuditLogEntry[];
  systemStatus?: {
    storage: { mode: string; postgresConfigured: boolean; lastError: string | null };
    agent: { configured: boolean; region: string | null; modelId: string | null; mode: string };
  };
}
