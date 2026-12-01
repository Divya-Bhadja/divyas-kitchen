export const menuImages: Record<string, string> = {
  'channa-paneer-salad': '/menu/channa-paneer-salad.jpg',
  'warm-zucchini-salad': '/menu/warm-zucchini-salad.jpg',
  'caprese-salad-avocado': '/menu/caprese-avocado-salad.jpg',
  'mexican-black-bean-salad': '/menu/mexican-black-bean-salad.jpg',
  'greek-quinoa-salad': '/menu/greek-quinoa-salad.jpg',
};

export const brandImages = {
  logo: '/branding/logo.svg',
  logoMark: '/branding/logo-mark.svg',
  favicon: '/branding/favicon.ico',
  ogImage: '/branding/og-image.jpg',
};

export const paymentImages = {
  upiQr: '/payment/upi-qr-placeholder.png',
};

export function getMenuImage(slug: string): string {
  return menuImages[slug] || '/menu/placeholder.jpg';
}
