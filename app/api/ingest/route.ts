import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Treasury XML feed — returns all entries for current year by default.
// Docs: https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml
const TREASURY_XML_URL =
  'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=all';

// We only need the most recent entry from the feed, so we limit by current year.
function getTreasuryUrl(): string {
  const year = new Date().getFullYear();
  return `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=${year}`;
}

function parseValue(text: string | null | undefined): number | null {
  if (!text || text.trim() === '') return null;
  const n = parseFloat(text.trim());
  return isNaN(n) ? null : n;
}

function extractTag(xml: string, tag: string): string | null {
  // Match <d:TAG>value</d:TAG> or <TAG>value</TAG>
  const re = new RegExp(`<(?:d:)?${tag}[^>]*>([^<]*)<\\/(?:d:)?${tag}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : null;
}

interface ParsedEntry {
  curve_date: string;
  y_1m: number | null;
  y_2m: number | null;
  y_3m: number | null;
  y_4m: number | null;
  y_6m: number | null;
  y_1y: number | null;
  y_2y: number | null;
  y_3y: number | null;
  y_5y: number | null;
  y_7y: number | null;
  y_10y: number | null;
  y_20y: number | null;
  y_30y: number | null;
}

function parseEntries(xml: string): ParsedEntry[] {
  const entries: ParsedEntry[] = [];

  // Split on <entry> tags
  const entryMatches = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi);

  for (const match of entryMatches) {
    const chunk = match[1];

    // Extract the date — Treasury uses NEW_DATE or BC_DATE field
    const rawDate =
      extractTag(chunk, 'NEW_DATE') ||
      extractTag(chunk, 'BC_DATE');

    if (!rawDate) continue;

    // Dates come as "2026-05-02T00:00:00" or "2026-05-02"
    const curve_date = rawDate.substring(0, 10);

    const entry: ParsedEntry = {
      curve_date,
      y_1m:  parseValue(extractTag(chunk, 'BC_1MONTH')),
      y_2m:  parseValue(extractTag(chunk, 'BC_2MONTH')),
      y_3m:  parseValue(extractTag(chunk, 'BC_3MONTH')),
      y_4m:  parseValue(extractTag(chunk, 'BC_4MONTH')),
      y_6m:  parseValue(extractTag(chunk, 'BC_6MONTH')),
      y_1y:  parseValue(extractTag(chunk, 'BC_1YEAR')),
      y_2y:  parseValue(extractTag(chunk, 'BC_2YEAR')),
      y_3y:  parseValue(extractTag(chunk, 'BC_3YEAR')),
      y_5y:  parseValue(extractTag(chunk, 'BC_5YEAR')),
      y_7y:  parseValue(extractTag(chunk, 'BC_7YEAR')),
      y_10y: parseValue(extractTag(chunk, 'BC_10YEAR')),
      y_20y: parseValue(extractTag(chunk, 'BC_20YEAR')),
      y_30y: parseValue(extractTag(chunk, 'BC_30YEAR')),
    };

    entries.push(entry);
  }

  return entries;
}

export async function GET() {
  try {
    const url = getTreasuryUrl();
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CurveDesk/1.0' },
      // No cache — we want fresh data
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Treasury fetch failed: ${res.status} ${res.statusText}` },
        { status: 502 },
      );
    }

    const xml = await res.text();
    const entries = parseEntries(xml);

    if (entries.length === 0) {
      return NextResponse.json({ error: 'No entries parsed from Treasury XML' }, { status: 502 });
    }

    // Upsert all entries (idempotent)
    const { error } = await supabaseAdmin
      .from('yield_curves')
      .upsert(entries, { onConflict: 'curve_date' });

    if (error) {
      console.error('Supabase upsert error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Return latest entry for confirmation
    const latest = entries.sort((a, b) => b.curve_date.localeCompare(a.curve_date))[0];

    return NextResponse.json({
      ok: true,
      upserted: entries.length,
      latest_date: latest.curve_date,
    });
  } catch (err) {
    console.error('Ingest error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
