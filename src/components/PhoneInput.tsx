"use client";

import React from "react";
import { Check } from "lucide-react";

interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (fullPhone: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}

function extractNineDigits(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("998") && digits.length > 9) {
    return digits.slice(3, 12);
  }
  return digits.slice(0, 9);
}

function formatLocalNine(digits: string): string {
  const parts: string[] = [];
  if (digits.length > 0) parts.push(digits.slice(0, 2));
  if (digits.length > 2) parts.push(digits.slice(2, 5));
  if (digits.length > 5) parts.push(digits.slice(5, 7));
  if (digits.length > 7) parts.push(digits.slice(7, 9));
  return parts.join(" ");
}

export function PhoneInput({
  id,
  value,
  onChange,
  placeholder = "90 123 45 67",
  disabled = false,
  required = false,
}: PhoneInputProps) {
  const localDigits = extractNineDigits(value);
  const displayValue = formatLocalNine(localDigits);
  const isComplete = localDigits.length === 9;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextDigits = extractNineDigits(e.target.value);
    onChange(nextDigits.length > 0 ? `+998${nextDigits}` : "");
  };

  return (
    <div className="flex items-stretch rounded-xl border border-border bg-surface transition-colors focus-within:border-clinic focus-within:ring-2 focus-within:ring-clinic-ring/40">
      <span className="flex items-center border-r border-border bg-subtle/70 px-3 font-mono text-sm font-medium text-ink select-none rounded-l-xl">
        +998
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        disabled={disabled}
        required={required}
        value={displayValue}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent px-3 py-2.5 font-mono text-sm text-ink placeholder:text-ink-faint focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />
      {isComplete && (
        <span className="flex items-center pr-3 text-clinic" aria-hidden="true">
          <Check className="h-4 w-4" />
        </span>
      )}
    </div>
  );
}
