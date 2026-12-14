import type { CurrencyCode } from '../types/travel.ts';

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
  JPY: 'ja-JP',
  CHF: 'de-CH',
  SGD: 'en-SG',
};

export function formatCurrencyCents(amountCents: number, currency: CurrencyCode = 'USD'): string {
  const value = amountCents / 100;
  return new Intl.NumberFormat(CURRENCY_LOCALES[currency] || 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(value);
}

export function CurrencyAmount({
  amountCents,
  currency = 'USD',
  className = '',
}: {
  amountCents: number;
  currency?: CurrencyCode;
  className?: string;
}) {
  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {formatCurrencyCents(amountCents, currency)}
    </span>
  );
}
