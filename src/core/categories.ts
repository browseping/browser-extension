
import { rootOf } from './domain';

export type CategoryId = 'learning' | 'work' | 'reading' | 'social' | 'video' | 'shopping' | 'other';

export type FocusWeight = 'focus' | 'neutral' | 'distraction';

export interface Category {
  id: CategoryId;
  label: string;
  weight: FocusWeight;
  description: string;
}

export const CATEGORIES: Record<CategoryId, Category> = {
  learning: { id: 'learning', label: 'Learning', weight: 'focus', description: 'Courses, docs, practice' },
  work: { id: 'work', label: 'Work', weight: 'focus', description: 'Code, mail, docs, meetings' },
  reading: { id: 'reading', label: 'Reading', weight: 'neutral', description: 'News, blogs, forums' },
  social: { id: 'social', label: 'Social', weight: 'distraction', description: 'Feeds and chat' },
  video: { id: 'video', label: 'Video', weight: 'distraction', description: 'Streaming and clips' },
  shopping: { id: 'shopping', label: 'Shopping', weight: 'distraction', description: 'Stores and deals' },
  other: { id: 'other', label: 'Other', weight: 'neutral', description: 'Everything else' },
};

export const CATEGORY_ORDER: CategoryId[] = [
  'learning',
  'work',
  'reading',
  'social',
  'video',
  'shopping',
  'other',
];

export type CategoryOverrides = Record<string, CategoryId>;

/** Subdomains inherit unless listed. */
export const DEFAULT_RULES: Record<string, CategoryId> = {
  // Learning
  'leetcode.com': 'learning',
  'geeksforgeeks.org': 'learning',
  'hackerrank.com': 'learning',
  'codeforces.com': 'learning',
  'codechef.com': 'learning',
  'atcoder.jp': 'learning',
  'coursera.org': 'learning',
  'udemy.com': 'learning',
  'edx.org': 'learning',
  'khanacademy.org': 'learning',
  'nptel.ac.in': 'learning',
  'swayam.gov.in': 'learning',
  'unacademy.com': 'learning',
  'byjus.com': 'learning',
  'physicswallah.live': 'learning',
  'pw.live': 'learning',
  'testbook.com': 'learning',
  'brilliant.org': 'learning',
  'duolingo.com': 'learning',
  'freecodecamp.org': 'learning',
  'theodinproject.com': 'learning',
  'w3schools.com': 'learning',
  'developer.mozilla.org': 'learning',
  'mdn.dev': 'learning',
  'wikipedia.org': 'learning',
  'arxiv.org': 'learning',
  'scholar.google.com': 'learning',
  'kaggle.com': 'learning',
  'roadmap.sh': 'learning',
  'exercism.org': 'learning',
  'neetcode.io': 'learning',
  'takeuforward.org': 'learning',
  'interviewbit.com': 'learning',
  'educative.io': 'learning',
  'frontendmasters.com': 'learning',
  'egghead.io': 'learning',
  'pluralsight.com': 'learning',
  'datacamp.com': 'learning',

  // Work
  'github.com': 'work',
  'gitlab.com': 'work',
  'bitbucket.org': 'work',
  'stackoverflow.com': 'work',
  'stackexchange.com': 'work',
  'docs.google.com': 'work',
  'drive.google.com': 'work',
  'sheets.google.com': 'work',
  'slides.google.com': 'work',
  'mail.google.com': 'work',
  'calendar.google.com': 'work',
  'meet.google.com': 'work',
  'cloud.google.com': 'work',
  'console.cloud.google.com': 'work',
  'outlook.com': 'work',
  'office.com': 'work',
  'live.com': 'work',
  'notion.so': 'work',
  'notion.site': 'work',
  'linear.app': 'work',
  'atlassian.net': 'work',
  'atlassian.com': 'work',
  'trello.com': 'work',
  'asana.com': 'work',
  'clickup.com': 'work',
  'monday.com': 'work',
  'figma.com': 'work',
  'miro.com': 'work',
  'slack.com': 'work',
  'zoom.us': 'work',
  'vercel.com': 'work',
  'netlify.com': 'work',
  'aws.amazon.com': 'work',
  'console.aws.amazon.com': 'work',
  'portal.azure.com': 'work',
  'supabase.com': 'work',
  'firebase.google.com': 'work',
  'npmjs.com': 'work',
  'pypi.org': 'work',
  'docker.com': 'work',
  'postman.com': 'work',
  'chatgpt.com': 'work',
  'claude.ai': 'work',
  'gemini.google.com': 'work',
  'perplexity.ai': 'work',
  'codepen.io': 'work',
  'codesandbox.io': 'work',
  'stackblitz.com': 'work',
  'replit.com': 'work',
  'localhost': 'work',
  'overleaf.com': 'work',
  'canva.com': 'work',

  // Reading
  'medium.com': 'reading',
  'dev.to': 'reading',
  'hashnode.com': 'reading',
  'substack.com': 'reading',
  'news.ycombinator.com': 'reading',
  'ycombinator.com': 'reading',
  'reddit.com': 'reading',
  'quora.com': 'reading',
  'thehindu.com': 'reading',
  'indianexpress.com': 'reading',
  'hindustantimes.com': 'reading',
  'timesofindia.indiatimes.com': 'reading',
  'indiatimes.com': 'reading',
  'ndtv.com': 'reading',
  'livemint.com': 'reading',
  'moneycontrol.com': 'reading',
  'bbc.com': 'reading',
  'bbc.co.uk': 'reading',
  'nytimes.com': 'reading',
  'theguardian.com': 'reading',
  'reuters.com': 'reading',
  'theverge.com': 'reading',
  'techcrunch.com': 'reading',
  'arstechnica.com': 'reading',
  'wired.com': 'reading',
  'news.google.com': 'reading',
  'inshorts.com': 'reading',

  // Social
  'x.com': 'social',
  'twitter.com': 'social',
  'instagram.com': 'social',
  'facebook.com': 'social',
  'linkedin.com': 'social',
  'threads.net': 'social',
  'threads.com': 'social',
  'bsky.app': 'social',
  'snapchat.com': 'social',
  'pinterest.com': 'social',
  'tumblr.com': 'social',
  'discord.com': 'social',
  'web.whatsapp.com': 'social',
  'whatsapp.com': 'social',
  'web.telegram.org': 'social',
  'telegram.org': 'social',
  'messenger.com': 'social',
  'sharechat.com': 'social',
  'mastodon.social': 'social',

  // Video
  'youtube.com': 'video',
  'youtu.be': 'video',
  'netflix.com': 'video',
  'primevideo.com': 'video',
  'hotstar.com': 'video',
  'jiocinema.com': 'video',
  'jiohotstar.com': 'video',
  'sonyliv.com': 'video',
  'zee5.com': 'video',
  'twitch.tv': 'video',
  'kick.com': 'video',
  'vimeo.com': 'video',
  'tiktok.com': 'video',
  'disneyplus.com': 'video',
  'hulu.com': 'video',
  'max.com': 'video',
  'crunchyroll.com': 'video',
  'mxplayer.in': 'video',
  'spotify.com': 'video',
  'music.youtube.com': 'video',

  // Shopping
  'amazon.in': 'shopping',
  'amazon.com': 'shopping',
  'flipkart.com': 'shopping',
  'myntra.com': 'shopping',
  'ajio.com': 'shopping',
  'meesho.com': 'shopping',
  'nykaa.com': 'shopping',
  'swiggy.com': 'shopping',
  'zomato.com': 'shopping',
  'blinkit.com': 'shopping',
  'zeptonow.com': 'shopping',
  'bigbasket.com': 'shopping',
  'ebay.com': 'shopping',
  'etsy.com': 'shopping',
  'aliexpress.com': 'shopping',
  'walmart.com': 'shopping',
  'target.com': 'shopping',
  'bestbuy.com': 'shopping',
  'croma.com': 'shopping',
  'tatacliq.com': 'shopping',
};

/** Subdomains are separate products; tracked per hostname. */
export const DEFAULT_SPLIT_SITES = ['google.com', 'amazon.com', 'atlassian.net'];

/** Override, then exact rule, then parent domain rule. */
export function categorize(site: string, overrides: CategoryOverrides = {}): CategoryId {
  const override = overrides[site];
  if (override) return override;

  const exact = DEFAULT_RULES[site];
  if (exact) return exact;

  const parts = site.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    const rule = overrides[parent] ?? DEFAULT_RULES[parent];
    if (rule) return rule;
  }

  const root = rootOf(site);
  return overrides[root] ?? DEFAULT_RULES[root] ?? 'other';
}

export function weightOf(category: CategoryId): FocusWeight {
  return CATEGORIES[category].weight;
}
