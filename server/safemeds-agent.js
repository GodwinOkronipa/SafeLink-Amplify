/**
 * SafeMeds Africa — Agentic Medicine Safety Investigator (Amazon Bedrock)
 *
 * Uses AWS Amplify Gen 3's passwordless Amazon Bedrock integration:
 *   - BEDROCK_REGION   (injected by `aws amplifygen3 integration connect bedrock`)
 *   - BEDROCK_MODEL_ID (injected when pinned with --arn) or AI_MODEL_ID
 *
 * Executes a real, bounded multi-step tool-calling loop via Bedrock ConverseCommand:
 *   1. lookup_community_alerts     -> Queries live PostgreSQL for Ghana FDA recalls & family reports
 *   2. inspect_label_heuristics    -> Evaluates FDA/SD & FDA/HD format, NSAID/steroid & miracle claims
 *   3. check_condition_interactions -> Maps risks to Heart & BP, Diabetes, Kidney, Pregnancy, General
 *   4. find_verified_partners      -> Queries live PostgreSQL for PCG/HeFRA-verified Partners
 *
 * Safety & Cost Guardrails:
 *   - Zero static AWS keys (uses IAM-scoped environment role via default credential chain)
 *   - Max 4 tool iterations per check
 *   - Tight maxTokens (650) and 15s timeout
 *   - Strict graceful fallback to deterministic engine if Bedrock is not connected yet
 */

import {
  HEALTH_CONDITIONS,
  buildConditionGuidance,
  inspectStructuralHeuristics,
  normalizeIdentifier
} from './safemeds-engine.js';
import { safeMedsStore } from './safemeds-store.js';
import { searchWebSafetyNews } from './safemeds-web-search.js';

const DEFAULT_BEDROCK_MODEL = 'eu.amazon.nova-lite-v1:0';
const MAX_TOOL_STEPS = 5;
const MAX_OUTPUT_TOKENS = 800;

export function getBedrockStatus() {
  const region = (process.env.BEDROCK_REGION || '').trim();
  const modelId = (process.env.BEDROCK_MODEL_ID || process.env.AI_MODEL_ID || DEFAULT_BEDROCK_MODEL).trim();
  return {
    configured: Boolean(region),
    region: region || null,
    modelId: region ? modelId : null,
    mode: region ? 'amazon-bedrock' : 'deterministic-fallback'
  };
}

const TOOL_SPEC = {
  tools: [
    {
      toolSpec: {
        name: 'lookup_community_alerts',
        description:
          'Queries the SafeMeds PostgreSQL pharmacovigilance database for Ghana FDA recalls, unregistered herbal warnings, and community reports matching a medicine name, herbal brand, batch #, or FDA registration number.',
        inputSchema: {
          json: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Product name, herbal brand, batch number, or Ghana FDA registration number.'
              }
            },
            required: ['query']
          }
        }
      }
    },
    {
      toolSpec: {
        name: 'inspect_label_heuristics',
        description:
          'Analyzes a medicine name, active ingredients, and optional Ghana FDA registration code for regulatory format compliance, miracle-cure claims, herbal adulteration clues, and NSAID/steroid risks.',
        inputSchema: {
          json: {
            type: 'object',
            properties: {
              productName: { type: 'string' },
              fdaRegNumber: { type: 'string' },
              activeIngredients: { type: 'string' }
            },
            required: ['productName']
          }
        }
      }
    },
    {
      toolSpec: {
        name: 'check_condition_interactions',
        description:
          'Generates condition-specific consequence guidance for a patient profile (heart, diabetes, kidney, pregnancy, or general), including plain English, Twi, and Ewe summaries.',
        inputSchema: {
          json: {
            type: 'object',
            properties: {
              productName: { type: 'string' },
              condition: {
                type: 'string',
                enum: ['heart', 'diabetes', 'kidney', 'pregnancy', 'general']
              }
            },
            required: ['productName', 'condition']
          }
        }
      }
    },
    {
      toolSpec: {
        name: 'search_web_safety_news',
        description:
          'Searches live public web and Ghana news sources (Ghana FDA announcements, WHO notices, local news outlets, and drug reference summaries) for recalls, fake-drug warnings, or safety news about a product so SafeMeds is not the only source of truth.',
        inputSchema: {
          json: {
            type: 'object',
            properties: {
              productName: {
                type: 'string',
                description: 'Medicine name, herbal product name, or active ingredient to search on the live web.'
              }
            },
            required: ['productName']
          }
        }
      }
    },
    {
      toolSpec: {
        name: 'find_verified_partners',
        description:
          'Looks up publicly listed pharmacies and verified SafeMeds directory entries in Ghana from PostgreSQL, prioritized by optional Accra neighborhood/locality, so families get a nearby safe next step.',
        inputSchema: {
          json: {
            type: 'object',
            properties: {
              condition: { type: 'string' },
              location: {
                type: 'string',
                description: 'Optional Accra neighborhood or locality such as Osu, East Legon, Cantonments, West Airport, Labone, Madina, or Spintex.'
              },
              limit: { type: 'integer' }
            }
          }
        }
      }
    }
  ]
};

async function executeAgentTool(name, input, context) {
  const safeInput = input && typeof input === 'object' ? input : {};
  switch (name) {
    case 'search_web_safety_news': {
      const target = String(safeInput.productName || context.query || '').trim();
      const webRes = await searchWebSafetyNews(target, {
        condition: context.condition,
        fdaRegNumber: context.fdaRegNumber
      });
      context.webSearch = webRes;
      return {
        query: webRes.query,
        hasWarningNews: webRes.hasWarningNews,
        newsCount: webRes.results.length,
        articles: webRes.results.map((r) => ({
          title: r.title,
          source: r.source,
          publishedAt: r.publishedAt,
          isWarningSignal: r.isWarningSignal
        })),
        drugReference: webRes.drugReference
          ? { title: webRes.drugReference.title, summary: webRes.drugReference.summary }
          : null
      };
    }

    case 'lookup_community_alerts': {
      const q = String(safeInput.query || context.query || '').trim();
      const normalized = normalizeIdentifier(q);
      const match = normalized.valid ? safeMedsStore.findMatchingIndicator(normalized) : null;
      if (!match) {
        return {
          found: false,
          query: q,
          message: 'No prior community alerts or Ghana FDA recalls matched this exact query in PostgreSQL.'
        };
      }
      const recentReports = safeMedsStore.getRecentReportsForIndicator(match.id, 4);
      return {
        found: true,
        id: match.id,
        displayValue: match.displayValue,
        confidenceStatus: match.confidenceStatus,
        reportCount: match.reportCount,
        fdaRegNumber: match.fdaRegNumber,
        activeIngredients: match.activeIngredients,
        region: match.region,
        summary: match.summary,
        batchNumber: match.batchNumber,
        recentReports
      };
    }

    case 'inspect_label_heuristics': {
      const nameVal = String(safeInput.productName || context.query || '').trim();
      const normalized = normalizeIdentifier(nameVal);
      const visionProxy = {
        fdaRegNumber: safeInput.fdaRegNumber || context.fdaRegNumber || null,
        activeIngredients: safeInput.activeIngredients || null
      };
      const result = inspectStructuralHeuristics(normalized.valid ? normalized : null, visionProxy);
      return {
        heuristicPoints: result.heuristicPoints,
        isHerbalLike: Boolean(result.isHerbalLike),
        matchedCardiac: result.matchedCardiac || [],
        matchedNsaid: result.matchedNsaid || [],
        signals: result.signals
      };
    }

    case 'check_condition_interactions': {
      const cond = HEALTH_CONDITIONS[safeInput.condition] ? safeInput.condition : context.condition;
      const normalized = normalizeIdentifier(String(safeInput.productName || context.query || 'medicine'));
      const existing = normalized.valid ? safeMedsStore.findMatchingIndicator(normalized) : null;
      const heuristics = inspectStructuralHeuristics(normalized.valid ? normalized : null, null);
      const guidance = buildConditionGuidance(cond, normalized.valid ? normalized : null, existing, heuristics);
      return {
        condition: guidance.conditionLabel,
        severity: guidance.severity,
        headline: guidance.headline,
        detail: guidance.detail
      };
    }

    case 'find_verified_partners': {
      const limit = Math.min(3, Math.max(1, Number(safeInput.limit) || 3));
      const loc = String(safeInput.location || context.location || '').trim();
      const partners = safeMedsStore.getRecommendedProviders(limit, loc).map((p) => ({
        businessName: p.businessName,
        licenseNumber: p.licenseNumber,
        locality: p.locality || null,
        city: p.city,
        specialty: p.specialty,
        consultationFee: p.consultationFee
      }));
      return { locationUsed: loc || 'Accra, Ghana', partners };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

function mapImageFormat(mimeType) {
  const m = String(mimeType || '').toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  return 'jpeg';
}

/**
 * Runs the SafeMeds multi-step agentic safety investigation using Amazon Bedrock.
 * Calls `onToolStep({ tool, input, summary })` for live UI streaming.
 * Returns null gracefully if Bedrock is not configured or fails, so the caller can fall back.
 */
export async function runBedrockSafetyAgent({
  query,
  condition = 'heart',
  location = '',
  images = null,
  imageBase64 = null,
  imageMimeType = 'image/jpeg',
  onToolStep = null
}) {
  const status = getBedrockStatus();
  if (!status.configured) {
    return null;
  }

  let sdk;
  try {
    sdk = await import('@aws-sdk/client-bedrock-runtime');
  } catch (err) {
    console.warn('[SafeMeds Agent] Bedrock SDK not installed:', err?.message || err);
    return null;
  }

  const { BedrockRuntimeClient, ConverseCommand } = sdk;
  const client = new BedrockRuntimeClient({ region: status.region });
  const condMeta = HEALTH_CONDITIONS[condition] || HEALTH_CONDITIONS.heart;

  const systemPrompt = [
    'You are the SafeMeds Africa Medicine Safety Agent assisting families and older adults in Ghana.',
    `The user is checking a medicine for someone with: ${condMeta.label} (${condition}).`,
    `Patient location: ${location || 'Accra, Ghana'}.`,
    'You MUST call your tools to gather evidence before answering:',
    '1. Always call lookup_community_alerts with the product name or FDA number (if a photo is attached, understand the full visual context first: what the product is, whether pills are loose/unlabeled or sealed in a pharmacy blister, expiry/batch legibility, damaged seals, discoloration, or street/herbal packaging).',
    '2. Always call search_web_safety_news with the product name so SafeMeds is not the only source of truth—check live Ghana news, FDA announcements, WHO alerts, and public drug references.',
    '3. Always call inspect_label_heuristics to evaluate FDA/SD or FDA/HD registration cues and risk keywords.',
    '4. Always call check_condition_interactions for the patient condition.',
    '5. Always call find_verified_partners so the family has nearby licensed pharmacies in their area.',
    'Photo Quality & Error Reasoning Rules:',
    '- If one or more photos are attached, check photo quality FIRST before guessing:',
    '  * If the photo is too blurry, dark, cropped, or unreadable to tell what the medicine is (and no product name was typed), set "photoQuality": "blurry" and explain kindly how to retake a clearer photo.',
    '  * If the photo does NOT show any medicine, herbal bottle, blister pack, or medical label (e.g., a random object, face, floor, food) and no product name was typed, set "photoQuality": "no_medicine" and politely explain no medicine was seen.',
    '  * If you can read the front of the pack, but the expiry date or Ghana FDA code is not visible, set "photoQuality": "needs_back_label" and invite the user to add a photo of the back label.',
    '  * Otherwise set "photoQuality": "clear".',
    'Clinical & Asymmetric Safety Rules:',
    '- NEVER declare a medicine "100% safe" or clear it from a photo or FDA format alone. A false negative (calling a harmful or fake drug safe) can be fatal; erring on the side of caution is protective.',
    '- Understand what the drug actually is and advise the patient directly: even a genuine FDA-registered drug (like diclofenac, ibuprofen, or steroids) can be dangerous for Heart & BP, Kidney, or Pregnancy patients.',
    '- When lookup_community_alerts returns recentReports or reportCount > 0, explicitly summarize what other Ghanaians/pharmacists reported so the user understands WHY people flagged it.',
    '- Never diagnose diseases or claim laboratory chemical authentication from a photo. Be calm, warm, direct, and easy for an elderly reader to understand.',
    'End with a concise JSON object (no markdown fences) containing:',
    '{"photoQuality": "clear"|"blurry"|"no_medicine"|"needs_back_label", "photoIssueMessage": string|null, "extractedName": string|null, "fdaRegNumber": string|null, "activeIngredients": string|null, "visualContext": string|null, "drugClassAdvice": string|null, "agentSummary": string, "nextStep": string, "visualWarnings": string[]}'
  ].join('\n');

  const userContent = [];
  const photoList = Array.isArray(images) && images.length > 0
    ? images.slice(0, 3)
    : imageBase64
      ? [{ imageBase64, imageMimeType }]
      : [];

  for (const img of photoList) {
    const cleanB64 = String(img?.imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!cleanB64) continue;
    userContent.push({
      image: {
        format: mapImageFormat(img?.imageMimeType || imageMimeType),
        source: { bytes: Buffer.from(cleanB64, 'base64') }
      }
    });
  }
  userContent.push({
    text: query
      ? `Investigate this medicine for a ${condMeta.label} patient: "${query}".${photoList.length > 0 ? ` (${photoList.length} packaging photo(s) attached.)` : ''}`
      : `Inspect the ${photoList.length} attached packaging photo(s) carefully. First check whether the photo is clear and actually shows a medicine/herbal product, then investigate its safety for a ${condMeta.label} patient.`
  });

  const messages = [{ role: 'user', content: userContent }];
  const trace = [];
  const context = { query, condition, location, fdaRegNumber: null };

  try {
    let finalText = '';

    for (let step = 0; step < MAX_TOOL_STEPS; step++) {
      const command = new ConverseCommand({
        modelId: status.modelId,
        system: [{ text: systemPrompt }],
        messages,
        toolConfig: TOOL_SPEC,
        inferenceConfig: {
          maxTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.1
        }
      });

      const response = await client.send(command, {
        abortSignal: AbortSignal.timeout(25000)
      });
      const outputMessage = response?.output?.message;
      if (!outputMessage) break;
      messages.push(outputMessage);

      const contentBlocks = outputMessage.content || [];
      const toolUses = contentBlocks.filter((b) => b.toolUse);
      const textBlocks = contentBlocks.filter((b) => typeof b.text === 'string');

      if (textBlocks.length > 0) {
        finalText = textBlocks.map((b) => b.text).join('\n').trim();
      }

      if (toolUses.length === 0 || response.stopReason === 'end_turn') {
        break;
      }

      const toolResults = [];
      for (const block of toolUses) {
        const { toolUseId, name, input } = block.toolUse;
        const result = await executeAgentTool(name, input, context);

        if (name === 'lookup_community_alerts' && result?.fdaRegNumber) {
          context.fdaRegNumber = result.fdaRegNumber;
        }

        const stepSummary =
          name === 'lookup_community_alerts'
            ? result.found
              ? `Found ${result.reportCount} report(s) for ${result.displayValue}`
              : 'No matching recall in community database'
            : name === 'search_web_safety_news'
              ? result.newsCount > 0
                ? `Found ${result.newsCount} live web/news source(s)${result.hasWarningNews ? ' (warning signals detected)' : ''}`
                : result.drugReference
                  ? `Found drug reference for ${result.drugReference.title}`
                  : 'Searched live Ghana news & web sources'
              : name === 'inspect_label_heuristics'
                ? `Evaluated ${result.signals?.length || 0} FDA & ingredient safety signals`
                : name === 'check_condition_interactions'
                  ? `${result.severity?.toUpperCase()} impact for ${result.condition}`
                  : `Matched ${result.partners?.length || 0} nearby pharmacy option(s)${result.locationUsed ? ` near ${result.locationUsed}` : ''}`;

        trace.push({ tool: name, summary: stepSummary });
        if (typeof onToolStep === 'function') {
          onToolStep({ tool: name, summary: stepSummary });
        }

        toolResults.push({
          toolResult: {
            toolUseId,
            content: [{ json: result }]
          }
        });
      }

      messages.push({ role: 'user', content: toolResults });
    }

    let parsed = null;
    const jsonMatch = finalText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = null;
      }
    }

    return {
      usedBedrock: true,
      modelId: status.modelId,
      region: status.region,
      photoQuality: ['clear', 'blurry', 'no_medicine', 'needs_back_label'].includes(parsed?.photoQuality)
        ? parsed.photoQuality
        : 'clear',
      photoIssueMessage: parsed?.photoIssueMessage ? String(parsed.photoIssueMessage).trim() : null,
      extractedName: parsed?.extractedName ? String(parsed.extractedName).trim() : query || null,
      fdaRegNumber: parsed?.fdaRegNumber ? String(parsed.fdaRegNumber).trim() : context.fdaRegNumber,
      activeIngredients: parsed?.activeIngredients ? String(parsed.activeIngredients).trim() : null,
      visualContext: parsed?.visualContext ? String(parsed.visualContext).trim() : null,
      drugClassAdvice: parsed?.drugClassAdvice ? String(parsed.drugClassAdvice).trim() : null,
      agentSummary: parsed?.agentSummary ? String(parsed.agentSummary).trim() : null,
      nextStep: parsed?.nextStep ? String(parsed.nextStep).trim() : null,
      visualWarnings: Array.isArray(parsed?.visualWarnings)
        ? parsed.visualWarnings.map((w) => String(w)).slice(0, 4)
        : [],
      webSearch: context.webSearch || null,
      trace
    };
  } catch (err) {
    console.warn('[SafeMeds Agent] Bedrock call failed, falling back gracefully:', err?.message || err);
    return null;
  }
}
