// src/app/currency/page.tsx
"use client";

import React from "react";
import CurrencyForm from "@/components/CurrencyForm";

export default function CurrencyPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-white via-gray-50 to-gray-100 py-20">
      <div className="max-w-4xl mx-auto px-4">
        <CurrencyForm />
      </div>
    </main>
  );
}
