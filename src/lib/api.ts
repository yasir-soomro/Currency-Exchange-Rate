// src/lib/api.ts

export type SymbolsResponse = Record<string, string>; 
// Example: { "USD": "US Dollar", "PKR": "Pakistani Rupee" }

export type ConvertResponse = {
  amount: number;
  base: string;
  date: string;
  rates: Record<string, number>;
};

/**
 * Fetch all available currency symbols
 */
export async function getSymbols(): Promise<SymbolsResponse> {
  try {
    const res = await fetch("https://api.frankfurter.app/currencies");
    const data = await res.json();

    if (!data || typeof data !== "object") {
      throw new Error("Invalid symbols response from API");
    }

    return data as SymbolsResponse;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch currency symbols";
    throw new Error(message);
  }
}

/**
 * Convert amount from one currency to another
 */
export async function getExchangeRate(
  from: string,
  to: string,
  amount: number
): Promise<{ result: number; rate: number; date: string }> {
  try {
    const res = await fetch(
      `https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`
    );
    const data: ConvertResponse = await res.json();

    if (!data.rates || !data.rates[to]) {
      throw new Error("Invalid exchange rate response from API");
    }

    return {
      result: data.rates[to],
      rate: data.rates[to] / amount,
      date: data.date,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Exchange API error";
    throw new Error(message);
  }
}
