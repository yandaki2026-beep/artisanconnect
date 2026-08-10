import { useEffect, useState } from 'react';
import { getStates, getLgas } from '../../lib/publicApi';

export interface LocationSelectorValue {
  stateId: string;
  cityId: string;
}

interface LocationSelectorProps {
  stateId?: string;
  cityId?: string;
  onStateChange: (stateId: string) => void;
  onCityChange: (cityId: string) => void;
  statePlaceholder?: string;
  cityPlaceholder?: string;
  disabled?: boolean;
  stateError?: string;
  cityError?: string;
}

/**
 * Cascading State -> City/Area selector.
 *
 * Controlled component: parent owns `stateId` / `cityId` and their change
 * handlers, so it composes with plain `useState`, react-hook-form's
 * `Controller`, or the URL search params. Cities are fetched server-side for
 * the selected state via `GET /locations/states/:stateId/lgas`.
 */
export function LocationSelector({
  stateId = '',
  cityId = '',
  onStateChange,
  onCityChange,
  statePlaceholder = 'All states',
  cityPlaceholder = 'All cities',
  disabled = false,
  stateError,
  cityError,
}: LocationSelectorProps) {
  const [states, setStates] = useState<{ id: string; name: string }[]>([]);
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getStates()
      .then((s) => {
        if (!active) return;
        setStates(s);
        setLoadError(null);
      })
      .catch(() => {
        if (active) setLoadError('Could not load states.');
      })
      .finally(() => {
        if (active) setStatesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setCities([]);
    if (!stateId) {
      setCitiesLoading(false);
      return;
    }
    setCitiesLoading(true);
    getLgas(stateId)
      .then((lgas) => {
        if (!active) return;
        setCities(lgas);
        setLoadError(null);
      })
      .catch(() => {
        if (active) setLoadError('Could not load areas for this state.');
      })
      .finally(() => {
        if (active) setCitiesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stateId]);

  const disabledBase =
    'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm disabled:cursor-not-allowed disabled:bg-slate-100';

  return (
    <div>
      {loadError && (
        <p role="alert" className="mb-2 text-xs text-danger">
          {loadError}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <select
            id="location-state"
            aria-label="State"
            value={stateId}
            disabled={disabled || statesLoading}
            onChange={(e) => onStateChange(e.target.value)}
            className={disabledBase}
          >
            <option value="">{statePlaceholder}</option>
            {states.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {stateError && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {stateError}
            </p>
          )}
        </div>
        <div>
          <select
            id="location-city"
            aria-label="City / Area"
            value={cityId}
            disabled={disabled || !stateId || citiesLoading}
            onChange={(e) => onCityChange(e.target.value)}
            className={disabledBase}
          >
            <option value="">
              {!stateId ? 'Select a state first' : citiesLoading ? 'Loading…' : cityPlaceholder}
            </option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {cityError && (
            <p role="alert" className="mt-1 text-xs text-danger">
              {cityError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
