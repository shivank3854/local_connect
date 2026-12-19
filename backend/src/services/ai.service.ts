import { env } from '../config/env';
import { ServiceCategory } from '../models/ServiceCategory.model';
import { Provider } from '../models/Provider.model';

export interface AiQueryAnalysis {
  categorySlug: string | null;
  categoryName: string | null;
  city: string | null;
  locality: string | null;
  keywords: string[];
  extractedRequirements: Record<string, string>;
  summary: string;
}

const CATEGORY_SYNONYMS: Array<{ slug: string; terms: string[] }> = [
  {
    slug: 'plumber',
    terms: ['tap', 'leaking', 'leak', 'pipe', 'sink', 'toilet', 'flush', 'bathroom', 'water', 'plumb', 'geyser', 'drain', 'नल', 'लीक', 'पाइप', 'प्लंबर'],
  },
  {
    slug: 'electrician',
    terms: ['electric', 'wiring', 'switch', 'socket', 'mcb', 'fan', 'light', 'short circuit', 'inverter', 'power', 'fuse', 'बिजली', 'पंखा', 'इलेक्ट्रिशियन'],
  },
  {
    slug: 'home-cleaning',
    terms: ['clean', 'cleaning', 'deep clean', 'sofa', 'kitchen', 'bathroom clean', 'maid', 'dust', 'sanitiz', 'सफाई'],
  },
  {
    slug: 'ac-repair',
    terms: ['ac', 'air conditioner', 'cooling', 'split ac', 'window ac', 'gas refill', 'hvac', 'एसी'],
  },
  {
    slug: 'appliance-repair',
    terms: ['fridge', 'refrigerator', 'washing machine', 'microwave', 'tv', 'ro', 'water purifier', 'chimney', 'appliance', 'फ्रिज', 'वाशिंग मशीन'],
  },
  {
    slug: 'carpenter',
    terms: ['carpenter', 'wood', 'door', 'furniture', 'cupboard', 'wardrobe', 'hinge', 'lock', 'bed', 'table', 'बढ़ई', 'लकड़ी'],
  },
  {
    slug: 'painter',
    terms: ['paint', 'painter', 'wall', 'whitewash', 'putty', 'waterproof', 'damp', 'पेंटर', 'रंग'],
  },
  {
    slug: 'tutoring',
    terms: ['tutor', 'tuition', 'teacher', 'math', 'mathematics', 'science', 'physics', 'chemistry', 'english', 'class', 'exam', 'cbse', 'coaching', 'ट्यूटर', 'पढ़ाई'],
  },
  {
    slug: 'cooking',
    terms: ['cook', 'chef', 'tiffin', 'meal', 'food', 'khana', 'catering', 'रसोइया', 'खाना'],
  },
  {
    slug: 'beauty',
    terms: ['salon', 'beauty', 'haircut', 'facial', 'makeup', 'mehndi', 'bridal', 'waxing', 'grooming', 'ब्यूटी'],
  },
  {
    slug: 'pandit',
    terms: ['pandit', 'puja', 'pooja', 'havan', 'griha pravesh', 'satyanarayan', 'wedding', 'ritual', 'astrology', 'पंडित', 'पूजा'],
  },
  {
    slug: 'events',
    terms: ['event', 'decoration', 'birthday', 'photographer', 'photography', 'dj', 'tent', 'party', 'wedding planner', 'इवेंट'],
  },
];

const KNOWN_CITIES = ['bhopal', 'indore', 'jabalpur', 'gwalior', 'ujjain', 'raipur', 'jaipur'];
const KNOWN_LOCALITIES = [
  'arera colony',
  'mp nagar',
  'kolar road',
  'shahpura',
  'new market',
  'bhel',
  'habibganj',
  'gulmohar',
  'indrapuri',
  'ayodhya bypass',
  'bairagarh',
  'tt nagar',
  'vijay nagar',
  'palasia',
];

export const fallbackAnalyzeQuery = (
  query: string,
  categories: Array<{ slug: string; name: string }>,
  defaultCity?: string
): AiQueryAnalysis => {
  const lower = query.toLowerCase();

  let matchedSlug: string | null = null;
  let bestScore = 0;

  for (const entry of CATEGORY_SYNONYMS) {
    let score = 0;
    for (const term of entry.terms) {
      if (lower.includes(term)) {
        score += term.includes(' ') ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      matchedSlug = entry.slug;
    }
  }

  // Also check direct category name match
  if (!matchedSlug) {
    for (const cat of categories) {
      if (lower.includes(cat.name.toLowerCase()) || lower.includes(cat.slug)) {
        matchedSlug = cat.slug;
        break;
      }
    }
  }

  const matchedCat = categories.find((c) => c.slug === matchedSlug) || null;

  let city: string | null = defaultCity || null;
  for (const c of KNOWN_CITIES) {
    if (lower.includes(c)) {
      city = c.charAt(0).toUpperCase() + c.slice(1);
      break;
    }
  }

  let locality: string | null = null;
  for (const loc of KNOWN_LOCALITIES) {
    if (lower.includes(loc)) {
      locality = loc
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      break;
    }
  }

  const extractedRequirements: Record<string, string> = {};
  const classMatch = lower.match(/class\s*(\d{1,2})/i);
  if (classMatch) extractedRequirements.class = `Class ${classMatch[1]}`;

  for (const subj of ['mathematics', 'math', 'physics', 'chemistry', 'science', 'english', 'hindi']) {
    if (lower.includes(subj)) {
      extractedRequirements.subject = subj === 'math' ? 'Mathematics' : subj.charAt(0).toUpperCase() + subj.slice(1);
      break;
    }
  }

  if (lower.includes('urgent') || lower.includes('today') || lower.includes('immediately')) {
    extractedRequirements.urgency = 'Immediate / Today';
  }

  const stopWords = new Set([
    'i', 'need', 'a', 'an', 'the', 'my', 'is', 'and', 'for', 'in', 'near', 'nearby',
    'someone', 'please', 'help', 'looking', 'find', 'want', 'service', 'to', 'me', 'with',
  ]);
  const keywords = lower
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w))
    .slice(0, 8);

  return {
    categorySlug: matchedCat ? matchedCat.slug : matchedSlug,
    categoryName: matchedCat ? matchedCat.name : null,
    city,
    locality,
    keywords,
    extractedRequirements,
    summary: matchedCat
      ? `Identified need for ${matchedCat.name}${city ? ` in ${city}` : ''}.`
      : 'Searching matching verified service professionals for your request.',
  };
};

const callGeminiAnalysis = async (
  query: string,
  categories: Array<{ slug: string; name: string }>,
  defaultCity?: string
): Promise<AiQueryAnalysis | null> => {
  if (!env.ai.geminiApiKey) return null;

  const categoryList = categories.map((c) => `${c.slug} (${c.name})`).join(', ');
  const prompt = `You are a local services assistant for Local Connect in India.
Analyze the user's request and extract JSON ONLY (no markdown).
Available categories: ${categoryList}.
Default city if not mentioned: ${defaultCity || 'Bhopal'}.
User request: "${query}"

Return JSON with exact keys:
{
  "categorySlug": string | null,
  "city": string | null,
  "locality": string | null,
  "keywords": string[],
  "extractedRequirements": { [key: string]: string },
  "summary": string
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        env.ai.geminiApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!response.ok) return null;
    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const parsed = JSON.parse(text) as Partial<AiQueryAnalysis>;
    const matchedCat = categories.find((c) => c.slug === parsed.categorySlug) || null;
    return {
      categorySlug: matchedCat ? matchedCat.slug : parsed.categorySlug || null,
      categoryName: matchedCat ? matchedCat.name : null,
      city: parsed.city || defaultCity || null,
      locality: parsed.locality || null,
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 8) : [],
      extractedRequirements: parsed.extractedRequirements || {},
      summary: parsed.summary || 'Analyzed your service request.',
    };
  } catch {
    return null;
  }
};

const callOpenAiAnalysis = async (
  query: string,
  categories: Array<{ slug: string; name: string }>,
  defaultCity?: string
): Promise<AiQueryAnalysis | null> => {
  if (!env.ai.openaiApiKey) return null;

  const categoryList = categories.map((c) => `${c.slug} (${c.name})`).join(', ');
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ai.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Extract service intent as JSON with keys: categorySlug (from ${categoryList} or null), city, locality, keywords (string[]), extractedRequirements (object), summary (string). Default city: ${
              defaultCity || 'Bhopal'
            }.`,
          },
          { role: 'user', content: query },
        ],
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (!text) return null;

    const parsed = JSON.parse(text) as Partial<AiQueryAnalysis>;
    const matchedCat = categories.find((c) => c.slug === parsed.categorySlug) || null;
    return {
      categorySlug: matchedCat ? matchedCat.slug : parsed.categorySlug || null,
      categoryName: matchedCat ? matchedCat.name : null,
      city: parsed.city || defaultCity || null,
      locality: parsed.locality || null,
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 8) : [],
      extractedRequirements: parsed.extractedRequirements || {},
      summary: parsed.summary || 'Analyzed your service request.',
    };
  } catch {
    return null;
  }
};

export const suggestProvidersForQuery = async (params: {
  query: string;
  city?: string;
  locality?: string;
}) => {
  const categories = await ServiceCategory.find({ isActive: true }).select('slug name').lean();

  let aiMode: 'gemini' | 'openai' | 'fallback' = 'fallback';
  let analysis: AiQueryAnalysis | null = null;

  if (!env.isTest) {
    if (env.ai.provider === 'openai' && env.ai.openaiApiKey) {
      analysis = await callOpenAiAnalysis(params.query, categories, params.city);
      if (analysis) aiMode = 'openai';
    } else if (env.ai.geminiApiKey) {
      analysis = await callGeminiAnalysis(params.query, categories, params.city);
      if (analysis) aiMode = 'gemini';
    } else if (env.ai.openaiApiKey) {
      analysis = await callOpenAiAnalysis(params.query, categories, params.city);
      if (analysis) aiMode = 'openai';
    }
  }

  if (!analysis) {
    analysis = fallbackAnalyzeQuery(params.query, categories, params.city);
    aiMode = 'fallback';
  }

  const effectiveCity = params.city || analysis.city;
  const effectiveLocality = params.locality || analysis.locality;

  // Build strict database query — NEVER invent providers
  const baseFilter: Record<string, unknown> = {
    verificationStatus: 'approved',
    isAvailable: true,
  };

  if (analysis.categorySlug) {
    baseFilter.categorySlug = analysis.categorySlug;
  }

  const tryFindProviders = async (filterObj: Record<string, unknown>) => {
    return Provider.find(filterObj)
      .select('-verificationDocuments -rejectionReason')
      .populate('userId', 'fullName profileImage')
      .populate('categoryId', 'name slug')
      .sort({ averageRating: -1, completedBookings: -1 })
      .limit(5)
      .lean();
  };

  let matchedProviders = await tryFindProviders({
    ...baseFilter,
    ...(effectiveCity ? { city: new RegExp(`^${effectiveCity}$`, 'i') } : {}),
    ...(effectiveLocality ? { serviceAreas: new RegExp(effectiveLocality, 'i') } : {}),
  });

  // Fallback widening: city without strict locality
  if (matchedProviders.length === 0 && effectiveLocality) {
    matchedProviders = await tryFindProviders({
      ...baseFilter,
      ...(effectiveCity ? { city: new RegExp(`^${effectiveCity}$`, 'i') } : {}),
    });
  }

  // Fallback widening: category across cities if city had none
  if (matchedProviders.length === 0 && analysis.categorySlug && effectiveCity) {
    matchedProviders = await tryFindProviders({
      verificationStatus: 'approved',
      isAvailable: true,
      categorySlug: analysis.categorySlug,
    });
  }

  // Keyword search if no category matched
  if (matchedProviders.length === 0 && !analysis.categorySlug && analysis.keywords.length > 0) {
    const kwRegex = new RegExp(analysis.keywords.join('|'), 'i');
    matchedProviders = await tryFindProviders({
      verificationStatus: 'approved',
      isAvailable: true,
      $or: [{ profession: kwRegex }, { skills: kwRegex }, { description: kwRegex }],
    });
  }

  const recommendations = matchedProviders.map((prov) => {
    const userObj = prov.userId as unknown as { fullName?: string };
    const reasons: string[] = [];

    if (analysis?.categoryName) {
      reasons.push(`Verified ${analysis.categoryName} specialist`);
    } else {
      reasons.push(`Verified ${prov.profession}`);
    }

    if (prov.experienceYears > 0) {
      reasons.push(`${prov.experienceYears}+ years of experience`);
    }

    if (prov.averageRating > 0) {
      reasons.push(`Rated ${prov.averageRating}/5 (${prov.totalReviews} reviews)`);
    }

    if (
      effectiveLocality &&
      prov.serviceAreas.some((area) => area.toLowerCase().includes(effectiveLocality.toLowerCase()))
    ) {
      reasons.push(`Serves ${effectiveLocality} in ${prov.city}`);
    } else {
      reasons.push(`Available in ${prov.city} (${prov.serviceAreas.slice(0, 3).join(', ')})`);
    }

    const matchingSkills = prov.skills.filter((s) =>
      analysis!.keywords.some((kw) => s.toLowerCase().includes(kw))
    );
    if (matchingSkills.length > 0) {
      reasons.push(`Skilled in ${matchingSkills.join(', ')}`);
    }

    return {
      provider: prov,
      whyRecommended: `${userObj?.fullName || prov.profession} is recommended: ${reasons.join(' • ')}.`,
    };
  });

  const message =
    recommendations.length > 0
      ? `Found ${recommendations.length} verified ${
          analysis.categoryName || 'local'
        } professional(s) matching your request.`
      : `We couldn't find an available verified ${
          analysis.categoryName || 'matching'
        } provider${effectiveCity ? ` in ${effectiveCity}` : ''} right now. Try broadening your location or browsing all service categories.`;

  return {
    aiMode,
    analysis,
    message,
    recommendations,
  };
};
