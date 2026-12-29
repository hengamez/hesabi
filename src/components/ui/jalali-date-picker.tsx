"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { isValidJalaaliDate, jalaaliMonthLength, toGregorian, toJalaali } from "jalaali-js";
import { normalizeDigits } from "@/lib/transaction";

const monthNames = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const weekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const number = new Intl.NumberFormat("fa-IR");

function parseDate(value: string) {
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(normalizeDigits(value).replace(/-/g, "/"));
  if (!match) return null;
  const jy = Number(match[1]), jm = Number(match[2]), jd = Number(match[3]);
  return isValidJalaaliDate(jy, jm, jd) ? { jy, jm, jd } : null;
}

export function JalaliDatePicker({ id, name, defaultValue = "", placeholder = "مثلاً ۱۴۰۵/۰۱/۰۱" }: { id: string; name: string; defaultValue?: string; placeholder?: string }) {
  const [value, setValue] = useState(defaultValue);
  const selected = parseDate(value);
  const today = toJalaali(new Date());
  const [view, setView] = useState(() => selected ?? today);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); };
    const closeEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [open]);

  const days = useMemo(() => {
    const first = toGregorian(view.jy, view.jm, 1);
    const offset = (new Date(first.gy, first.gm - 1, first.gd).getDay() + 1) % 7;
    return [...Array(offset).fill(null), ...Array.from({ length: jalaaliMonthLength(view.jy, view.jm) }, (_, index) => index + 1)];
  }, [view.jy, view.jm]);

  function shiftMonth(amount: number) {
    const next = view.jm + amount;
    setView(next < 1 ? { jy: view.jy - 1, jm: 12, jd: 1 } : next > 12 ? { jy: view.jy + 1, jm: 1, jd: 1 } : { jy: view.jy, jm: next, jd: 1 });
  }

  function choose(day: number) {
    setValue(`${view.jy}/${String(view.jm).padStart(2, "0")}/${String(day).padStart(2, "0")}`);
    setOpen(false);
  }

  return <div className="relative" ref={root}>
    <input id={id} name={name} value={value} onChange={(event) => setValue(normalizeDigits(event.target.value))} inputMode="numeric" placeholder={placeholder} autoComplete="off" dir="ltr" className="h-11 w-full rounded-xl border border-input bg-white py-2.5 pl-4 pr-11 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/50 focus:ring-2 focus:ring-primary/10" />
    <button type="button" aria-label="باز کردن تقویم شمسی" aria-expanded={open} aria-controls={`${id}-calendar`} onClick={() => { if (!open) { const parsed = parseDate(value); if (parsed) setView(parsed); } setOpen((current) => !current); }} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <CalendarDays className="h-4 w-4" />
    </button>
    {open && <div id={`${id}-calendar`} role="dialog" aria-label="انتخاب تاریخ شمسی" dir="rtl" className="absolute right-0 top-[calc(100%+8px)] z-50 w-[292px] rounded-2xl border border-border bg-white p-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="ماه بعد" onClick={() => shiftMonth(1)} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ChevronLeft className="h-4 w-4" /></button>
        <div className="text-sm font-bold">{monthNames[view.jm - 1]} {number.format(view.jy)}</div>
        <button type="button" aria-label="ماه قبل" onClick={() => shiftMonth(-1)} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground">{weekdays.map((day, index) => <span key={`${day}-${index}`} className="py-2">{day}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">{days.map((day, index) => day === null ? <span key={`blank-${index}`} /> : <button key={day} type="button" onClick={() => choose(day)} aria-pressed={selected?.jy === view.jy && selected.jm === view.jm && selected.jd === day} className={`grid h-9 place-items-center rounded-lg text-xs transition ${selected?.jy === view.jy && selected.jm === view.jm && selected.jd === day ? "bg-primary font-bold text-white" : today.jy === view.jy && today.jm === view.jm && today.jd === day ? "bg-blue-50 font-bold text-primary" : "text-foreground hover:bg-muted"}`}>{number.format(day)}</button>)}</div>
      <div className="mt-2 border-t border-border pt-2"><button type="button" onClick={() => { setView(today); choose(today.jd); }} className="w-full rounded-lg py-2 text-xs font-semibold text-primary hover:bg-blue-50">امروز · {number.format(today.jd)} {monthNames[today.jm - 1]}</button></div>
    </div>}
  </div>;
}
