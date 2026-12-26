/**
 * checkout-config.js
 * Centralized zero-broken-link store & checkout URL router for the Local Dev Tools Hub.
 *
 * Replace any 'CHECKOUT_URL_SLOT' string with your live Ko-fi, 面包多 (mbd.pub),
 * VS Code Marketplace, Open VSX, Edge Add-ons, Firefox AMO, or Obsidian listing URL.
 * Until replaced, every CTA resolves cleanly to its verified live platform portal
 * so zero 404 dead links ever reach visitors.
 */

export const CHECKOUT_PLACEHOLDER = 'CHECKOUT_URL_SLOT';

export const CHECKOUT_SLOTS = Object.freeze({
  inlinetrace_vscode: Object.freeze({
    label: 'VS Code Marketplace',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://marketplace.visualstudio.com/vscode',
    statusTag: 'Publishing Rollout (Free Core)',
  }),
  inlinetrace_openvsx: Object.freeze({
    label: 'Open VSX (Cursor / Windsurf)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://open-vsx.org/',
    statusTag: 'Publishing Rollout (Free Core)',
  }),
  inlinetrace_kofi: Object.freeze({
    label: 'Get Pro Key on Ko-fi ($15 Solo / $29 Team)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://ko-fi.com/',
    statusTag: 'Ko-fi Direct Checkout',
  }),
  inlinetrace_mbd: Object.freeze({
    label: '面包多买断 (¥88 个人 / ¥198 团队)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://mbd.pub/',
    statusTag: '面包多自动发货',
  }),
  formbolt_edge: Object.freeze({
    label: 'Microsoft Edge Add-ons',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://microsoftedge.microsoft.com/addons/Microsoft-Edge-Extensions-Home',
    statusTag: 'Edge MV3 Free Core',
  }),
  formbolt_firefox: Object.freeze({
    label: 'Firefox Add-ons (AMO)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://addons.mozilla.org/',
    statusTag: 'Firefox MV3 Free Core',
  }),
  formbolt_kofi: Object.freeze({
    label: 'FormBolt Pro Key on Ko-fi ($12 Lifetime)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://ko-fi.com/',
    statusTag: 'Ko-fi Direct Checkout',
  }),
  formbolt_mbd: Object.freeze({
    label: '面包多买断 (¥68 终身离线码)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://mbd.pub/',
    statusTag: '面包多自动发货',
  }),
  contextpack_obsidian: Object.freeze({
    label: 'Obsidian Community Plugins',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://obsidian.md/plugins',
    statusTag: 'MIT Free Plugin',
  }),
  contextpack_kofi: Object.freeze({
    label: 'ContextPack Pro CLI on Ko-fi ($9)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://ko-fi.com/',
    statusTag: 'Ko-fi Direct Checkout',
  }),
  contextpack_mbd: Object.freeze({
    label: '面包多买断 (¥39 插件+批量CLI)',
    liveUrl: CHECKOUT_PLACEHOLDER,
    fallbackUrl: 'https://mbd.pub/',
    statusTag: '面包多自动发货',
  }),
});

export function resolveCheckoutLink(slotId) {
  const slot = CHECKOUT_SLOTS[slotId];
  if (!slot) return null;
  const candidate = String(slot.liveUrl || '').trim();
  let isLiveDirect = false;
  if (candidate && candidate !== CHECKOUT_PLACEHOLDER) {
    try {
      const parsed = new URL(candidate);
      isLiveDirect = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      isLiveDirect = false;
    }
  }
  return {
    label: slot.label,
    href: isLiveDirect ? candidate : slot.fallbackUrl,
    isLiveDirect,
    statusTag: isLiveDirect ? 'Direct Listing Live' : slot.statusTag,
  };
}
