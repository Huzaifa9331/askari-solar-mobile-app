/**
 * Central Contact & Brand Configuration for Askari Solar Energy.
 *
 * OWNER TO-DO (Still to be filled in / updated by the business owner):
 * - address: Physical office / showroom / warehouse street address
 * - email: Official company support & inquiry email address
 * - hours: Official store / support working hours
 * - logo: Custom company logo asset/URL (currently using BrandLogo sun icon mark)
 */
export const CONTACT_INFO = {
  companyName: 'Askari Solar Energy',
  tagline: 'Clean Energy. Brighter Tomorrow.',

  // Verified phone & WhatsApp contact
  phoneDisplay: '0331 8169614',
  phoneTel: 'tel:+923318169614',
  whatsappDisplay: '+92 331 8169614',
  whatsappLink: 'https://wa.me/923318169614',

  // Verified social profiles
  tiktokUrl: 'https://www.tiktok.com/@askari.solarenergy',
  tiktokHandle: '@askari.solarenergy',
  facebookUrl: 'https://www.facebook.com/askarisolarenergy',
  facebookHandle: 'facebook.com/askarisolarenergy',

  // Placeholders — to be updated by the business owner
  address: 'Address coming soon — contact us on WhatsApp or phone for location details.',
  email: '', // Still to be filled in by owner
  hours: 'Working hours to be confirmed — message us on WhatsApp anytime.',
  logoNote: 'Official logo pending — currently using Askari Solar emblem.',
} as const;

export function buildWhatsAppUrl(message?: string): string {
  if (!message) return CONTACT_INFO.whatsappLink;
  return `${CONTACT_INFO.whatsappLink}?text=${encodeURIComponent(message)}`;
}
