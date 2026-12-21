// Business details shown across the website. Edit them here.

/** "012 753 7710" -> "+27127537710" for tel: and WhatsApp links. */
const intl = (phone: string) => `+${phone.replace(/\D/g, '').replace(/^0/, '27')}`;

const office = '012 753 7710';
const mobile = '083 771 1303';
const emergency = '+27 67 073 5351';

/**
 * Your FSP licence number, e.g. '12345'. The "Authorised Financial Services Provider" line in the footer and on printed
 * applications stays hidden until it is filled in, so no placeholder number is ever shown.
 */
const fspNumber = '';

export const site = {
  name: 'Astute Funerals',
  tagline: 'Class in Dignity',
  url: (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, ''),

  office,
  officeLink: `tel:${intl(office)}`,
  mobile,
  mobileLink: `tel:${intl(mobile)}`,
  emergency,
  emergencyLink: `tel:${intl(emergency)}`,
  whatsappLink: `https://wa.me/${intl(mobile).slice(1)}`,
  email: 'astutefunerals@morokagroup.co.za',

  street: '4 Sister Baumgarten Drive',
  suburb: 'Extension 10, Danville',
  city: 'Pretoria',
  postalCode: '0183',
  hoursLines: ['Mon – Fri 08:00 – 17:00', 'Sat 08:00 – 13:00'],
  hours: 'Mon – Fri 08:00 – 17:00 · Sat 08:00 – 13:00',
  fsp: fspNumber ? `Authorised Financial Services Provider · FSP No. ${fspNumber}` : '',

  // Who provides the cover. Shown in the footer, on Get Covered, in the privacy notice and on printed applications.
  scheme: 'Moroka Group Funeral Scheme',
  underwriter: 'Rand Mutual Administration (RMA)',
  coverNote: 'Funeral cover is provided through the Moroka Group Funeral Scheme, a member of Moroka Group, and underwritten by Rand Mutual Administration (RMA).',
} as const;

export const fullAddress = `${site.street}, ${site.suburb}, ${site.city}, ${site.postalCode}`;
export const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`;
