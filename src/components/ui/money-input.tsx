"use client";

import { useRef, useState, type ChangeEvent, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { normalizeDigits } from "@/lib/transaction";

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type"> & { defaultValue?: string; onDigitsChange?: (digits: string) => void };
const numberFormatter = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const digitPattern = /[0-9۰-۹]/;

function formatted(value: string) {
  const digits = normalizeDigits(value).replace(/\D/g, "");
  return digits ? numberFormatter.format(BigInt(digits)) : "";
}

function caretAfterDigits(value: string, count: number) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < value.length; index++) {
    if (digitPattern.test(value[index])) seen++;
    if (seen === count) return index + 1;
  }
  return value.length;
}

export function MoneyInput({ defaultValue = "", onDigitsChange, ...props }: MoneyInputProps) {
  const [value, setValue] = useState(() => formatted(defaultValue));
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const digitsBeforeCaret = normalizeDigits(input.value.slice(0, input.selectionStart ?? input.value.length)).replace(/\D/g, "").length;
    const digits = normalizeDigits(input.value).replace(/\D/g, "");
    const nextValue = formatted(digits);
    onDigitsChange?.(digits);
    setValue(nextValue);
    requestAnimationFrame(() => {
      if (document.activeElement === inputRef.current) {
        const caret = caretAfterDigits(nextValue, digitsBeforeCaret);
        inputRef.current?.setSelectionRange(caret, caret);
      }
    });
  }

  return <Input {...props} ref={inputRef} type="text" value={value} onChange={handleChange} inputMode="numeric" dir="ltr" />;
}
