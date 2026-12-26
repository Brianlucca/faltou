import { plainText } from '@/domain/normalize';
import { variationAt, type ProductPrices } from '@/domain/prices';

import { trendOf } from './priceText';

export type Filter = 'all' | 'up' | 'down';

export function filterProducts(products: ProductPrices[], query: string, filter: Filter): ProductPrices[] {
  const wanted = plainText(query.trim());
  return products.filter(({ names, points }) => {
    if (!names.some(({ name }) => plainText(name).includes(wanted))) return false;
    if (filter === 'all') return true;
    const variation = variationAt(points);
    return !!variation && trendOf(variation) === filter;
  });
}
