/**
 * functions/api/advise.js — Cloudflare Pages Function.
 * Sends ONLY the structured findings to an LLM and returns JSON {summary, do, dont}.
 * System prompt: "Use ONLY the findings provided. Do not invent data. Each item under 20 words."
 * Reads API key from env var — never in frontend code.
 * If the call fails or no key exists, silently falls back to rule-based.
 */

// Rule-based fallback (same logic as src/logic/advisor.js).
// Duplicated here because Pages Functions run in a separate worker context.
// and cannot import from src/.
function ruleBasedAdvise(findings) {
  const doList = [];
  const dontList = [];

  for (const f of findings) {
    switch (f.type) {
      case 'event-shortage':
        doList.push(`Find ${f.data.shortage} ${f.data.type} from another location or sub-rent.`);
        dontList.push(`Don't start the event without covering the ${f.data.shortage} ${f.data.type} gap.`);
        break;
      case 'unsafe-transfer':
        doList.push(`Use sub-rent for ${f.data.type} — transfer from ${f.data.fromId} is blocked.`);
        dontList.push(`Don't move ${f.data.type} from ${f.data.fromId} — would create a shortage there.`);
        break;
      case 'batch-not-scanned':
        doList.push(`Contact ${f.data.lastScannedBy} to re-scan batch ${f.data.batchId}.`);
        dontList.push(`Don't mark batch ${f.data.batchId} as lost — it may still be at the loading bay.`);
        break;
      case 'camera-mismatch':
        doList.push(`Re-scan batch ${f.data.batchId} — detected ${f.data.detected}, expected ${f.data.expected}.`);
        dontList.push(`Don't charge the client until crew confirms the missing items.`);
        break;
      case 'late-pickup':
        doList.push(`Confirm pickup time for batch ${f.data.batchId}.`);
        dontList.push(`Don't delay pickup — the event needs these items.`);
        break;
      case 'driver-overlap':
        doList.push(`Reassign one van — driver has ${f.data.vanIds.length} assignments.`);
        dontList.push(`Don't dispatch until driver assignment is resolved.`);
        break;
      default:
        break;
    }
  }

  const topFinding = findings[0];
  const summary = !topFinding
    ? 'All operations normal. No action needed.'
    : topFinding.severity === 'high'
      ? topFinding.message
      : `${findings.length} item(s) need attention. Top: ${topFinding.message}`;

  return { summary, do: doList.slice(0, 5), dont: dontList.slice(0, 5) };
}

// Try to parse the LLM response text into {summary, do, dont}.
function parseLLMResponse(text) {
  try {
    // The LLM might return JSON directly or wrapped in markdown.
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        summary: parsed.summary || 'Analysis complete.',
        do: Array.isArray(parsed.do) ? parsed.do.slice(0, 5) : [],
        dont: Array.isArray(parsed.dont) ? parsed.dont.slice(0, 5) : [],
      };
    }
  } catch {
    // Fall through to rule-based.
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  let findings;
  try {
    findings = await request.json();
  } catch {
    return Response.json(ruleBasedAdvise([]));
  }

  // No API key → fall back to rule-based silently.
  const apiKey = env?.LLM_API_KEY;
  if (!apiKey) {
    return Response.json(ruleBasedAdvise(findings));
  }

  // Try LLM call — Groq (Llama 3.1) is the default free option.
  // Also supports OpenAI-compatible endpoints.
  const apiUrl = env?.LLM_API_URL || 'https://api.groq.com/openai/v1/chat/completions';
  const model = env?.LLM_MODEL || 'llama-3.1-8b-instant';

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              'Use ONLY the findings provided. Do not invent data. ' +
              'Each item under 20 words. ' +
              'Return JSON {"summary": string, "do": string[], "dont": string[]}.',
          },
          {
            role: 'user',
            content: JSON.stringify(findings),
          },
        ],
        max_tokens: 500,
        temperature: 0.3,
      }),
    });

    if (!res.ok) throw new Error(`LLM API returned ${res.status}`);

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '';
    const parsed = parseLLMResponse(text);

    if (parsed) {
      return Response.json(parsed);
    }
    // Can't parse → fall back.
    return Response.json(ruleBasedAdvise(findings));
  } catch {
    // Silent fallback — demo never breaks.
    return Response.json(ruleBasedAdvise(findings));
  }
}

// Handle GET requests — return rule-based advice for testing.
export async function onRequestGet() {
  return Response.json({
    message: 'POST findings to /api/advise to get AI advice.',
    fallback: 'active',
  });
}
