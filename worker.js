// ─────────────────────────────────────────────────────────
// NaJu Anime - Cloudflare Worker (OpenRouter Proxy)
// Deploy this at: workers.cloudflare.com
// Set environment variable: OPENROUTER_API_KEY = your_key
// ─────────────────────────────────────────────────────────

const ALLOWED_ORIGIN = '*'; // သင့် domain နဲ့ replace လုပ်နိုင်တယ် e.g. "https://yoursite.com"
const MODEL = 'qwen/qwen3-235b-a22b:free';

export default {
  async fetch(request, env) {
    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }

    const { animeName, reviewText, year } = body;

    if (!animeName) {
      return new Response('animeName required', { status: 400 });
    }

    const prompt = `မင်းက NaJu Anime ရဲ့ Review Writer ပါ။ အောက်က Anime အကြောင်း မြန်မာဘာသာနဲ့ ဆွဲဆောင်မှုရှိရှိ Review Summary လေးတစ်ခု ရေးပေးပါ။

Anime: ${animeName} (${year || '2026'})
Review Data: ${reviewText ? reviewText.slice(0, 2000) : 'မရှိသေးပါ'}

လိုချင်တဲ့ပုံစံ:
- မြန်မာဘာသာနဲ့သာ ရေးပေးပါ
- ၃-၄ ကြောင်းလောက်ပဲ (တိုတိုရှင်းရှင်း)
- ဇာတ်လမ်းအကြောင်း hint လေးပေးပြီး spoiler မပါ
- ကြည့်ချင်စိတ် ဖြစ်အောင် ဆွဲဆောင်မှုရှိရှိ ရေးပေးပါ
- Emoji ၁-၂ ခုလောက်ထည့်ပေးပါ`;

    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://naju-anime.pages.dev',
          'X-Title': 'NaJu Anime',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 300,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!resp.ok) {
        const err = await resp.text();
        return new Response(JSON.stringify({ error: err }), {
          status: resp.status,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': ALLOWED_ORIGIN },
        });
      }

      const data = await resp.json();
      const summary = data.choices?.[0]?.message?.content || '';

      return new Response(JSON.stringify({ summary }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
        },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': ALLOWED_ORIGIN },
      });
    }
  },
};
