"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { getExchangeRate, getSymbols } from "@/lib/api";

type CurrencyItem = { code: string; description: string };

type Favorite = {
  id: string;
  from: string;
  to: string;
  label?: string;
  createdAt: number;
};

const STORAGE_KEY = "currency_favorites_v1";
const AUTO_DEBOUNCE_MS = 700;

export default function CurrencyForm() {
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([]);
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("PKR");
  const [amount, setAmount] = useState<number>(1);
  const [result, setResult] = useState<number | null>(null);
  const [rate, setRate] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [autoConvert, setAutoConvert] = useState(true);

  // -----------------------------
  // Load currencies from API
  // -----------------------------
  useEffect(() => {
    (async () => {
      try {
        const data = await getSymbols();
        const arr = Object.keys(data).map((code) => ({
          code,
          description: data[code],
        }));
        arr.sort((a, b) => a.code.localeCompare(b.code));
        setCurrencies(arr);

        // Ensure default selections exist
        if (!arr.find((c) => c.code === from)) setFrom(arr[0]?.code ?? "USD");
        if (!arr.find((c) => c.code === to))
          setTo(arr[1]?.code ?? arr[0]?.code ?? "PKR");
      } catch (err: unknown) {
        console.error(err);
        setError(err instanceof Error ? err.message : "Unable to load currency list.");
      }
    })();
  }, []);

  // -----------------------------
  // Load favorites from localStorage
  // -----------------------------
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setFavorites(JSON.parse(raw));
    } catch (err) {
      console.warn("Failed to load favorites", err);
    }
  }, []);

  // -----------------------------
  // Save favorites to localStorage
  // -----------------------------
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch (err) {
      console.warn("Failed to save favorites", err);
    }
  }, [favorites]);

  // -----------------------------
  // Format numbers
  // -----------------------------
  const formatNumber = (n: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n);

  // -----------------------------
  // Handle conversion
  // -----------------------------
  const handleConvert = useCallback(
    async (amt = amount) => {
      if (!from || !to || amt <= 0) return;
      setError(null);
      setLoading(true);
      setResult(null);
      setRate(null);
      try {
        const data = await getExchangeRate(from, to, amt);
        setResult(data.result);
        setRate(data.rate);
        setLastUpdated(data.date);
      } catch (err: unknown) {
        console.error(err);
        setError(err instanceof Error ? err.message : "Conversion failed");
      } finally {
        setLoading(false);
      }
    },
    [from, to, amount]
  );

  // -----------------------------
  // Swap currencies
  // -----------------------------
  const handleSwap = () => {
    setFrom(to);
    setTo(from);
    setTimeout(() => handleConvert(), 0);
  };

  // -----------------------------
  // Favorites
  // -----------------------------
  const addFavorite = () => {
    const id = `${from}_${to}`;
    if (favorites.some((f) => f.id === id)) return;
    const fav: Favorite = {
      id,
      from,
      to,
      label: `${from} → ${to}`,
      createdAt: Date.now(),
    };
    setFavorites((s) => [fav, ...s]);
  };

  const removeFavorite = (id: string) =>
    setFavorites((s) => s.filter((f) => f.id !== id));

  const applyFavorite = (f: Favorite) => {
    setFrom(f.from);
    setTo(f.to);
    setTimeout(() => handleConvert(), 0);
  };

  // -----------------------------
  // Auto-convert with debounce
  // -----------------------------
  useEffect(() => {
    if (!autoConvert || currencies.length === 0) return;
    const t = setTimeout(() => handleConvert(), AUTO_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [autoConvert, currencies, handleConvert]);

  // -----------------------------
  // Can convert check
  // -----------------------------
  const canConvert = useMemo(
    () => currencies.length > 0 && amount > 0 && from !== to,
    [currencies, amount, from, to]
  );

  // -----------------------------
  // JSX
  // -----------------------------
  return (
    <div className="max-w-2xl mx-auto px-4">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Currency Converter</h2>
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={autoConvert}
                onChange={() => setAutoConvert((v) => !v)}
              />
              Auto
            </label>
            <button
              className="text-xs text-gray-500"
              onClick={() => {
                setResult(null);
                setRate(null);
                setError(null);
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-3 text-sm text-red-700 bg-red-50 p-2 rounded">
            {error}
          </div>
        )}

        {/* Amount input */}
        <label className="block text-sm text-gray-600 mb-2">Amount</label>
        <input
          type="number"
          min={0}
          step="any"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full border rounded-md px-3 py-2 mb-4 focus:outline-none focus:ring-1 focus:ring-teal-300"
        />

        {/* Currency selectors */}
        <div className="flex gap-3 mb-4">
          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">From</label>
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full border rounded-md px-3 py-2"
            >
              {currencies.length === 0 ? (
                <option>Loading...</option>
              ) : (
                currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.description}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleSwap}
              type="button"
              className="px-3 py-2 bg-gray-100 border rounded-md"
            >
              ↔
            </button>
          </div>

          <div className="flex-1">
            <label className="block text-sm text-gray-600 mb-1">To</label>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full border rounded-md px-3 py-2"
            >
              {currencies.length === 0 ? (
                <option>Loading...</option>
              ) : (
                currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.description}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => handleConvert()}
            disabled={!canConvert || loading}
            className="flex-1 bg-teal-500 text-white py-2 rounded-md font-medium hover:bg-teal-600 disabled:opacity-50"
          >
            {loading ? "Converting..." : "Convert"}
          </button>

          <button
            onClick={addFavorite}
            disabled={!canConvert}
            className="flex-none bg-gray-100 border px-4 py-2 rounded-md text-sm"
          >
            Save Favorite
          </button>
        </div>

        {/* Results */}
        {result !== null && (
          <div className="mt-5 bg-gray-50 border border-gray-100 rounded-md p-4">
            <div className="text-sm text-gray-500">
              Rate:{" "}
              <span className="font-medium">{rate ? formatNumber(rate) : "—"}</span> (
              {from} → {to})
            </div>
            <div className="mt-2 text-lg font-semibold text-gray-900">
              {amount} {from} = <span className="text-teal-600">{formatNumber(result)}</span>{" "}
              {to}
            </div>
            {lastUpdated && (
              <div className="text-xs text-gray-400 mt-1">
                Last updated: {new Date(lastUpdated).toLocaleString()}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Favorites */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-gray-900">Favorites</h3>
          <div className="text-sm text-gray-500">{favorites.length} saved</div>
        </div>

        {favorites.length === 0 ? (
          <div className="text-sm text-gray-500">
            No favorites yet. Save a pair you use often.
          </div>
        ) : (
          <ul className="space-y-2">
            {favorites.map((f) => (
              <li key={f.id} className="flex items-center justify-between border rounded-md p-3">
                <div>
                  <div className="font-medium text-gray-800">{f.label ?? `${f.from} → ${f.to}`}</div>
                  <div className="text-xs text-gray-500">
                    Saved {new Date(f.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex gap-2 items-center">
                  <button
                    onClick={() => applyFavorite(f)}
                    className="px-3 py-1 bg-teal-500 text-white rounded-md text-sm"
                  >
                    Use
                  </button>
                  <button
                    onClick={() => removeFavorite(f.id)}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm border"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
