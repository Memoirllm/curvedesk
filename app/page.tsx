import { supabase } from '@/lib/supabase';
import { buildChartData, formatSettlementDate, isStale } from '@/lib/types';
import type { YieldCurveRow } from '@/lib/types';
import YieldCurveChart from '@/components/YieldCurveChart';

// Revalidate every 5 minutes so the page always shows fresh data without
// a full redeploy.
export const revalidate = 300;

async function getLatestCurve(): Promise<YieldCurveRow | null> {
  const { data, error } = await supabase
    .from('yield_curves')
    .select('*')
    .order('curve_date', { ascending: false })
    .limit(1)
    .single();

  if (error) {
    console.error('Supabase fetch error:', error.message);
    return null;
  }
  return data as YieldCurveRow;
}

export default async function Home() {
  const row = await getLatestCurve();
  const hasData = row !== null;
  const chartData = hasData ? buildChartData(row) : [];
  const stale = hasData ? isStale(row) : false;
  const settlementLabel = hasData ? formatSettlementDate(row.curve_date) : null;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#0F1117',
        fontFamily: '"Inter", "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Header */}
      <header
        style={{
          height: '56px',
          backgroundColor: '#0F1117',
          borderBottom: '1px solid #2A2E3D',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: '40px',
          paddingRight: '40px',
        }}
      >
        <span
          style={{
            color: '#E8EBF0',
            fontSize: '16px',
            fontWeight: 600,
            lineHeight: '24px',
            letterSpacing: '-0.01em',
          }}
        >
          CurveDesk
        </span>
        <span
          style={{
            color: '#6B7280',
            fontSize: '12px',
            fontWeight: 400,
            lineHeight: '18px',
          }}
        >
          US Treasury Daily Par Yield Curve Rates
        </span>
      </header>

      {/* Staleness banner */}
      {stale && hasData && (
        <div
          style={{
            backgroundColor: '#2B2000',
            borderBottom: '1px solid #7A5200',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            paddingLeft: '40px',
            paddingRight: '40px',
          }}
        >
          <span
            style={{
              color: '#F5A623',
              fontSize: '13px',
              fontWeight: 500,
              lineHeight: '20px',
            }}
          >
            · Showing prior close &mdash; today&apos;s data not yet published. Settlement date:{' '}
            {settlementLabel}
          </span>
        </div>
      )}

      {/* Main content */}
      <main
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          paddingLeft: '40px',
          paddingRight: '40px',
        }}
      >
        {/* Settlement date row */}
        {hasData && (
          <div
            style={{
              marginTop: '20px',
              marginBottom: '8px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                color: stale ? '#6B7280' : '#E8EBF0',
                fontSize: '13px',
                fontWeight: 400,
                lineHeight: '20px',
              }}
            >
              Settlement date: {settlementLabel}
            </span>
          </div>
        )}

        {/* Chart container */}
        <div
          style={{
            backgroundColor: '#181C27',
            border: '1px solid #2A2E3D',
            borderRadius: '8px',
            height: '580px',
            padding: '24px 32px',
            marginTop: hasData ? '0' : '20px',
          }}
        >
          {hasData ? (
            <YieldCurveChart data={chartData} />
          ) : (
            <div
              style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <p
                  style={{
                    color: '#6B7280',
                    fontSize: '14px',
                    fontWeight: 400,
                    lineHeight: '22px',
                    margin: '0 0 8px',
                  }}
                >
                  Yield curve data temporarily unavailable.
                </p>
                <p
                  style={{
                    color: '#6B7280',
                    fontSize: '14px',
                    fontWeight: 400,
                    lineHeight: '22px',
                    margin: 0,
                  }}
                >
                  Please try again shortly.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Attribution footer */}
        <div
          style={{
            marginTop: '16px',
            paddingBottom: '32px',
          }}
        >
          <span
            style={{
              color: '#6B7280',
              fontSize: '12px',
              fontWeight: 400,
              lineHeight: '18px',
            }}
          >
            Source:{' '}
            <a
              href="https://home.treasury.gov/resource-center/data-chart-center/interest-rates/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#6B7280', textDecoration: 'underline' }}
            >
              US Department of the Treasury
            </a>
          </span>
        </div>
      </main>
    </div>
  );
}
