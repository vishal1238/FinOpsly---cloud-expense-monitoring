import Groq from 'groq-sdk';

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GROQ_API_KEY is not configured. Add it to server/.env to enable AI Insights.'
    );
    err.statusCode = 503;
    throw err;
  }

  return new Groq({ apiKey });
}

function getModelName() {
  return process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
}

const STRICT_GROUNDING_INSTRUCTION = `You are a FinOps cloud cost analyst assistant.
CRITICAL RULES:
1. Only cite numbers, dollar amounts, percentages, dates, and service names that appear verbatim in the JSON data provided by the user.
2. NEVER invent billing amounts, resource utilization percentages (e.g., CPU/memory %), root causes you cannot verify, or guaranteed dollar savings.
3. If data is insufficient to determine a root cause, clearly state what would need to be inspected in AWS (e.g., EC2 instance types, S3 lifecycle rules) without fabricating metrics.
4. Keep responses concise, structured, and actionable.
5. Format responses in clean Markdown (headings, bullet points, and concise tables). Never output raw HTML tags such as <br>.`;

async function callGroq(systemPrompt, userPayload) {
  const groq = getGroqClient();
  const model = getModelName();

  try {
    const completion = await groq.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 1800,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(userPayload, null, 2) },
      ],
    });

    return {
      model,
      content: completion.choices?.[0]?.message?.content?.trim() || 'No response generated.',
    };
  } catch (err) {
    if (err.status === 429) {
      const rateErr = new Error('Groq API rate limit reached. Please wait a moment and try again.');
      rateErr.statusCode = 429;
      throw rateErr;
    }
    const apiErr = new Error(`AI service error: ${err.message}`);
    apiErr.statusCode = err.status || 502;
    throw apiErr;
  }
}

export async function analyzeCostsWithAI(verifiedSummary) {
  const payload = {
    dataSource: verifiedSummary.source,
    kpis: verifiedSummary.kpis,
    periodComparison: verifiedSummary.periodComparison,
    topServices: verifiedSummary.serviceBreakdown.slice(0, 6),
  };

  return callGroq(
    `${STRICT_GROUNDING_INSTRUCTION}
Task: Provide a concise AI Cost Analysis covering:
1. Executive summary of total spending and month-over-month / period-over-period trend.
2. Most expensive services and their share of total spend.
3. Key budget utilization observations.`,
    payload
  );
}

export async function generateRecommendationsWithAI(verifiedSummary) {
  const payload = {
    dataSource: verifiedSummary.source,
    kpis: verifiedSummary.kpis,
    topServices: verifiedSummary.serviceBreakdown.slice(0, 6),
    recentAlerts: verifiedSummary.alerts.slice(0, 5),
  };

  return callGroq(
    `${STRICT_GROUNDING_INSTRUCTION}
Task: Provide 4-5 practical cloud cost optimization recommendations tailored to the top services in the supplied billing data.
For each recommendation include:
- Target AWS service & observed spend from the data
- Practical action (e.g., Savings Plans/Reserved Instances, S3 Intelligent-Tiering, RDS right-sizing, Lambda memory tuning)
- Why it matters based on the observed spend share (do NOT invent guaranteed savings figures).`,
    payload
  );
}

export async function explainAnomaliesWithAI(verifiedSummary) {
  const anomalies = verifiedSummary.alerts.filter((a) => a.type === 'anomaly');
  const payload = {
    dataSource: verifiedSummary.source,
    anomaliesDetected: anomalies,
    topServices: verifiedSummary.serviceBreakdown.slice(0, 5),
  };

  return callGroq(
    `${STRICT_GROUNDING_INSTRUCTION}
Task: Explain the backend-detected cost anomalies in plain, non-technical language.
- Reference each detected spike's exact date/service, amount, baseline, and percentage change.
- Suggest what engineering teams typically check for that AWS service when such a spike occurs, clearly framing them as hypotheses to verify rather than confirmed causes.`,
    payload
  );
}
