/**
 * affiliate-config.js
 * Centralized, FTC-compliant B2B affiliate link configuration.
 *
 * HOW TO MONETIZE IN 60 SECONDS:
 * Replace any 'AFFILIATE_URL_SLOT' string below with your approved tracking URL
 * from the verified cash affiliate program listed in signupUrl.
 *
 * SAFETY GUARANTEE:
 * Whenever affiliateUrl is left as 'AFFILIATE_URL_SLOT' (or empty/invalid),
 * resolvePartnerLink() falls back cleanly to the official direct fallbackUrl
 * so ZERO broken links ever appear in production.
 */

export const AFFILIATE_PLACEHOLDER = 'AFFILIATE_URL_SLOT';

export const FTC_DISCLOSURE_SHORT =
  'FTC Disclosure: Some cloud & API partner links on this calculator are affiliate links. If you sign up through them, we may earn a commission at no extra cost to you. All pricing benchmarks are pulled from public rate cards and ranked strictly by math.';

export const FTC_DISCLOSURE_FULL =
  'Transparency & FTC Affiliate Disclosure: This calculator is independently maintained and funded by verified B2B software & cloud infrastructure affiliate partnerships (including Novita AI, ElevenLabs, DigitalOcean, and Cloudways). We never accept payment to alter pricing formulas or rankings. Providers without open cash partner programs (such as OpenRouter, OpenAI, Anthropic, Lambda Labs, Vast.ai, or gated referral tiers like RunPod) are included objectively via neutral direct links so every comparison reflects real engineering costs.';

export const AFFILIATE_SLOTS = Object.freeze({
  novita: Object.freeze({
    id: 'novita',
    name: 'Novita AI',
    category: 'Serverless LLM API & Cloud GPUs',
    badge: '10% Cash Partner · RTX 4090 from $0.33/hr',
    ctaLabel: 'Deploy on Novita AI',
    commissionSummary: '10% recurring cash on API & GPU spend for 180 days (60-day cookie, $5 min payout)',
    signupUrl: 'https://novitaai.tapfiliate.com/',
    affiliateUrl: 'AFFILIATE_URL_SLOT',
    fallbackUrl: 'https://docs.novita.ai/guides/introduction',
    payoutModel: 'cash-recurring'
  }),
  elevenlabs: Object.freeze({
    id: 'elevenlabs',
    name: 'ElevenLabs',
    category: 'AI Voice TTS & Real-Time Agents',
    badge: '22% Recurring Partner · v4 Turbo $0.04/1K chars',
    ctaLabel: 'Try ElevenLabs API',
    commissionSummary: '22% recurring cash for 12 months via PartnerStack (11% Business tier)',
    signupUrl: 'https://elevenlabs.io/affiliates',
    affiliateUrl: 'AFFILIATE_URL_SLOT',
    fallbackUrl: 'https://elevenlabs.io/pricing/api',
    payoutModel: 'cash-recurring'
  }),
  digitalocean: Object.freeze({
    id: 'digitalocean',
    name: 'DigitalOcean GPU Droplets',
    category: 'Managed Cloud GPUs & Inference Hosting',
    badge: '10% Recurring Partner · HGX H100 & RTX 6000 Ada',
    ctaLabel: 'Launch GPU Droplet',
    commissionSummary: '10% recurring cash monthly for 12 months via CJ Affiliate',
    signupUrl: 'https://www.digitalocean.com/affiliates',
    affiliateUrl: 'AFFILIATE_URL_SLOT',
    fallbackUrl: 'https://www.digitalocean.com/pricing/gpu-droplets',
    payoutModel: 'cash-recurring'
  }),
  cloudways: Object.freeze({
    id: 'cloudways',
    name: 'Cloudways',
    category: 'Managed App & Agent Backend Hosting',
    badge: 'Hybrid Partner · Managed Cloud Hosting',
    ctaLabel: 'Explore Cloudways',
    commissionSummary: '$30 upfront + 7% lifetime recurring cash (Hybrid) or up to $125 CPA (90-day cookie)',
    signupUrl: 'https://www.cloudways.com/en/affiliate.php',
    affiliateUrl: 'AFFILIATE_URL_SLOT',
    fallbackUrl: 'https://www.cloudways.com/',
    payoutModel: 'cash-hybrid-recurring'
  })
});

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed === AFFILIATE_PLACEHOLDER) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Resolves a partner slot to a live, safe HTTPS URL with proper FTC rel attributes.
 * Accepts an optional override map for unit testing.
 */
export function resolvePartnerLink(slotId, slotsMap = AFFILIATE_SLOTS) {
  const slot = slotsMap?.[slotId];
  if (!slot) return null;

  const isAffiliateConfigured = isValidHttpUrl(slot.affiliateUrl);
  return {
    id: slot.id,
    name: slot.name,
    category: slot.category,
    badge: slot.badge,
    ctaLabel: slot.ctaLabel,
    commissionSummary: slot.commissionSummary,
    signupUrl: slot.signupUrl,
    href: isAffiliateConfigured ? slot.affiliateUrl.trim() : slot.fallbackUrl,
    rel: isAffiliateConfigured ? 'sponsored noopener noreferrer' : 'noopener noreferrer',
    isAffiliateConfigured,
    disclosureTag: isAffiliateConfigured ? 'Partner Link (FTC Disclosed)' : 'Official Direct Link'
  };
}
