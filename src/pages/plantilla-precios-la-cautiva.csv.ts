import type { APIRoute } from 'astro';
import { MENU_ITEMS, EMPANADA_PRICING } from '../data/menu';

function escapeCsv(val: string | number | undefined): string {
  if (val === undefined || val === null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const GET: APIRoute = () => {
  const header = ['id', 'categoria', 'producto', 'precio_unico', 'precio_chica', 'precio_grande', 'disponible'];
  const rows: string[] = [header.join(',')];

  // Empanadas base prices
  rows.push(
    [
      EMPANADA_PRICING.unitId,
      'empanadas',
      'Empanada (Precio por Unidad)',
      EMPANADA_PRICING.unitPrice,
      '',
      '',
      'SI',
    ]
      .map(escapeCsv)
      .join(',')
  );
  rows.push(
    [
      EMPANADA_PRICING.dozenId,
      'empanadas',
      'Empanadas (Precio por Docena)',
      EMPANADA_PRICING.dozenPrice,
      '',
      '',
      'SI',
    ]
      .map(escapeCsv)
      .join(',')
  );

  for (const item of MENU_ITEMS) {
    rows.push(
      [
        item.id,
        item.category,
        item.name,
        item.price ?? '',
        item.priceCh ?? '',
        item.priceGr ?? '',
        'SI',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  // UTF-8 BOM so Excel / Google Sheets opens accents cleanly
  const csvContent = '\uFEFF' + rows.join('\n');

  return new Response(csvContent, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
    },
  });
};
