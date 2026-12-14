import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { FeaturedRoute } from '../types/travel.ts';
import { formatCurrencyCents } from './CurrencyAmount.tsx';

const IMAGE_MAP: Record<FeaturedRoute['imageKey'], string> = {
  tokyo: '/src/assets/images/dest_tokyo_skyline_1797219908814.jpg',
  zurich: '/src/assets/images/dest_zurich_alps_1797219907876.jpg',
  london: '/src/assets/images/dest_london_terminal_1797219907459.jpg',
  singapore: '/src/assets/images/dest_singapore_bay_1797219909300.jpg',
};

export function DestinationCard({
  route,
  onSelectRoute,
}: {
  route: FeaturedRoute;
  onSelectRoute: (route: FeaturedRoute) => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300">
      <div>
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          {!imgError ? (
            <img
              src={IMAGE_MAP[route.imageKey]}
              alt={`${route.originCity} to ${route.destinationCity} travel corridor`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-sky-900 flex flex-col items-center justify-center text-white p-6">
              <Compass className="w-8 h-8 mb-2 opacity-80" />
              <span className="font-mono text-sm tracking-wide">
                {route.originCode} → {route.destinationCode}
              </span>
            </div>
          )}
          <div
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent flex items-end p-4"
            aria-hidden="true"
          >
            <span className="font-mono text-xs font-medium text-white tracking-wide">
              {route.originCode} → {route.destinationCode}
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span>{route.serviceType}</span>
            <span aria-hidden="true">·</span>
            <span>{route.durationLabel}</span>
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-1.5">
            {route.originCity} to {route.destinationCity}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
            {route.highlights}
          </p>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">{route.cabinOrTier}</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-slate-900">
            {formatCurrencyCents(route.typicalFareUsd * 100, 'USD')}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectRoute(route)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-sky-700 hover:text-sky-800 hover:bg-sky-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Reserve Route
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
