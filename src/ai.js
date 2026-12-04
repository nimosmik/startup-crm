/**
 * Smart Note Parser & Optional Claude API Assistant.
 *
 * Works 100% offline using fast deterministic heuristics by default.
 * When ANTHROPIC_API_KEY is set, enhances deal summaries and follow-up
 * email drafting via the Claude Messages API.
 */

const INVESTOR_KEYWORDS = [
  'vc',
  'venture',
  'seed',
  'pre-seed',
  'series a',
  'term sheet',
  'diligence',
  'data room',
  'investor',
  'angel',
  'fundraising',
  'check size',
  'valuation',
  'safe',
  'pitch',
  '투자',
  '라운드',
  '시드',
  '밸류',
];

export function parseMeetingNoteOffline(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return {
      mode: 'offline',
      pipeline: 'sales',
      stage: 'lead',
      value: 0,
      currency: 'USD',
      emails: [],
      nextAction: '',
      nextActionDate: '',
      summary: '',
    };
  }

  const lower = text.toLowerCase();
  const isInvestor = INVESTOR_KEYWORDS.some((kw) => lower.includes(kw));
  const pipeline = isInvestor ? 'fundraising' : 'sales';

  // Detect stage heuristics
  let stage = isInvestor ? 'intro' : 'lead';
  if (isInvestor) {
    if (lower.includes('term sheet')) stage = 'termsheet';
    else if (lower.includes('diligence') || lower.includes('data room')) stage = 'diligence';
    else if (lower.includes('pitch') || lower.includes('partner meeting')) stage = 'pitch';
    else if (lower.includes('pass')) stage = 'passed';
  } else {
    if (lower.includes('redline') || lower.includes('contract') || lower.includes('procurement') || lower.includes('negotiat')) {
      stage = 'negotiation';
    } else if (lower.includes('proposal') || lower.includes('quote') || lower.includes('pricing')) {
      stage = 'proposal';
    } else if (lower.includes('demo') || lower.includes('trial') || lower.includes('qualified')) {
      stage = 'qualified';
    }
  }

  // Extract email addresses
  const emails = Array.from(
    new Set(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
  );

  // Extract monetary value ($25k, $1.5M, $18,000, 50000 USD)
  let value = 0;
  let currency = 'USD';
  const moneyMatch = text.match(/\$\s?(\d+(?:[.,]\d+)?)\s*([kKmMbB])?/);
  if (moneyMatch) {
    const rawNum = Number(moneyMatch[1].replace(/,/g, ''));
    const unit = (moneyMatch[2] || '').toLowerCase();
    if (Number.isFinite(rawNum)) {
      if (unit === 'k') value = Math.round(rawNum * 1_000);
      else if (unit === 'm') value = Math.round(rawNum * 1_000_000);
      else if (unit === 'b') value = Math.round(rawNum * 1_000_000_000);
      else value = Math.round(rawNum);
    }
  }

  // Extract ISO date YYYY-MM-DD or relative hint ("tomorrow", "next week")
  let nextActionDate = '';
  const isoDate = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoDate) {
    nextActionDate = isoDate[1];
  } else if (/\btomorrow\b|내일/i.test(text)) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    nextActionDate = d.toISOString().slice(0, 10);
  } else if (/\bnext week\b|다음\s*주/i.test(text)) {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    nextActionDate = d.toISOString().slice(0, 10);
  }

  // Extract next action sentence
  const sentences = text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const actionSentence =
    sentences.find((s) =>
      /\b(follow up|send|share|schedule|next step|todo|action|review|finalize|intro|보내|공유|팔로업|미팅)\b/i.test(s)
    ) || sentences[sentences.length - 1] || '';

  return {
    mode: 'offline',
    pipeline,
    stage,
    value,
    currency,
    emails,
    nextAction: actionSentence.slice(0, 180),
    nextActionDate,
    summary: sentences.slice(0, 2).join(' ').slice(0, 240),
  };
}

export function buildFollowupDraftOffline(deal) {
  const contactName = deal.contact_name || 'there';
  const company = deal.company ? ` at ${deal.company}` : '';
  const nextStep = deal.next_action || 'align on next steps for our conversation';
  const isFundraising = deal.pipeline === 'fundraising';

  const subject = isFundraising
    ? `Follow-up: ${deal.title} — Next Steps & Materials`
    : `Following up on ${deal.title}`;

  const body = isFundraising
    ? [
        `Hi ${contactName},`,
        '',
        `Thanks again for taking the time to connect about our round and what we are building.`,
        `As a quick follow-up, I wanted to ${nextStep.charAt(0).toLowerCase() + nextStep.slice(1)}.`,
        '',
        `Please let me know if any additional metrics, product context, or customer references would be helpful as your team reviews.`,
        '',
        `Best,`,
        `${deal.owner || 'Founder'}`,
      ].join('\n')
    : [
        `Hi ${contactName},`,
        '',
        `Great speaking with you${company} about ${deal.title}.`,
        `Following up on our discussion — next up on our side: ${nextStep}.`,
        '',
        `Let me know if you have any questions or if a quick 15-minute sync this week works well.`,
        '',
        `Best,`,
        `${deal.owner || 'Founder'}`,
      ].join('\n');

  return {
    mode: 'offline',
    subject,
    body,
  };
}

export async function draftFollowupWithClaude(deal, activities = []) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return buildFollowupDraftOffline(deal);
  }

  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';
  const recentActivityText = activities
    .slice(0, 5)
    .map((a) => `- [${a.type}] ${a.summary}${a.details ? `: ${a.details}` : ''}`)
    .join('\n');

  const prompt = [
    'You are helping an early-stage startup founder write a concise, natural, high-signal follow-up email.',
    'Return valid JSON with exactly two string keys: "subject" and "body".',
    '',
    `Pipeline: ${deal.pipeline}`,
    `Stage: ${deal.stage}`,
    `Deal Title: ${deal.title}`,
    `Company: ${deal.company || 'N/A'}`,
    `Contact: ${deal.contact_name || 'N/A'}`,
    `Value: ${deal.currency} ${deal.value}`,
    `Next Action: ${deal.next_action || 'N/A'}`,
    `Notes: ${deal.notes || 'N/A'}`,
    `Recent Activities:\n${recentActivityText || 'None'}`,
  ].join('\n');

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      return {
        ...buildFollowupDraftOffline(deal),
        fallbackReason: `Claude API returned HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const raw = data?.content?.[0]?.text || '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return buildFollowupDraftOffline(deal);
    }
    const parsed = JSON.parse(jsonMatch[0]);
    if (!parsed.subject || !parsed.body) {
      return buildFollowupDraftOffline(deal);
    }
    return {
      mode: 'claude',
      model,
      subject: String(parsed.subject),
      body: String(parsed.body),
    };
  } catch (err) {
    return {
      ...buildFollowupDraftOffline(deal),
      fallbackReason: err.message,
    };
  }
}
