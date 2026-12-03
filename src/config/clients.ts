/**
 * Client logo wall (files in public/assets/logos). Shown on the agency site as "brands we work with".
 * Logos whose brand could not be identified are intentionally excluded (see docs/data-request.md):
 * l33, l35, l36, l37, l38.
 */
export const clients: { file: string; name: string; industry?: string }[] = [
  { file: 'l06', name: 'Uzbekistan Airways' },
  { file: 'l18', name: 'Hyundai', industry: 'automotive' },
  { file: 'l10', name: 'BYD', industry: 'automotive' },
  { file: 'l04', name: 'Lukoil' },
  { file: 'l16', name: 'Oriflame', industry: 'retail' },
  { file: 'l17', name: 'Skechers', industry: 'retail' },
  { file: 'l09', name: 'Tenge Bank', industry: 'finance' },
  { file: 'l30', name: 'Honor', industry: 'retail' },
  { file: 'l13', name: 'ANTA', industry: 'retail' },
  { file: 'l00', name: 'OFB', industry: 'finance' },
  { file: 'l22', name: 'Dreamland Development', industry: 'real-estate' },
  { file: 'l19', name: 'Cinematica', industry: 'entertainment' },
  { file: 'l24', name: 'WEST', industry: 'food-and-hospitality' },
  { file: 'l26', name: 'Leapmotor', industry: 'automotive' },
  { file: 'l27', name: 'mybank', industry: 'finance' },
  { file: 'l07', name: 'Kapital Sug‘urta', industry: 'finance' },
  { file: 'l20', name: 'Splat', industry: 'retail' },
  { file: 'l05', name: 'Citymed' },
  { file: 'l01', name: 'UzDigital TV', industry: 'entertainment' },
  { file: 'l02', name: 'Qanot Sharq' },
  { file: 'l31', name: 'Hofmann' },
  { file: 'l25', name: 'Mission Foods', industry: 'food-and-hospitality' },
  { file: 'l14', name: 'BRB Tech', industry: 'finance' },
  { file: 'l21', name: 'IT Bilim' },
  { file: 'l28', name: 'aura' },
  { file: 'l03', name: 'Tary' },
  { file: 'l08', name: 'Bliss' },
  { file: 'l11', name: 'Solfy' },
  { file: 'l12', name: 'Alutex' },
  { file: 'l15', name: 'Saber' },
  { file: 'l23', name: 'Cakelab', industry: 'food-and-hospitality' },
  { file: 'l29', name: 'Merhaba Steakhouse', industry: 'food-and-hospitality' },
  { file: 'l32', name: 'Divan', industry: 'food-and-hospitality' },
  { file: 'l34', name: 'Reyhon', industry: 'food-and-hospitality' },
  { file: 'l39', name: 'Buka' },
];

export const clientByFile = (file: string) => clients.find((c) => c.file === file);
