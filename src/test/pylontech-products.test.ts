import { describe, expect, it } from 'vitest';
import { findProduct, productsByCategory } from '@/lib/products-data';

describe('Uploaded Pylontech products', () => {
  it('includes M1D storage with both official document types', () => {
    const product = findProduct('pylontech-powercube-m1d');
    expect(product?.category).toBe('storage');
    expect(product?.files.map((file) => file.kind)).toEqual(['Datasheet', 'User Manual']);
    expect(productsByCategory('storage').some((item) => item.id === product?.id)).toBe(true);
  });

  it('preserves all nine ReefMagic capacity and voltage configurations', () => {
    const product = findProduct('pylontech-reefmagic');
    expect(product?.category).toBe('batteries');
    expect(product?.modelTable?.models).toEqual(['2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(product?.modelTable?.rows[1]?.values).toEqual(['15', '22.5', '30', '37.5', '45', '52.5', '60', '67.5', '75']);
    expect(product?.modelTable?.rows[2]?.values).toEqual(['147.2', '220.8', '294.4', '368', '441.6', '515.2', '588.8', '662.4', '736']);
  });
});