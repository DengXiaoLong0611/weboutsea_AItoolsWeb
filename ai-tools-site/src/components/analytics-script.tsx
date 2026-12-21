'use client';

import { Suspense, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { captureUtmAttribution, sanitizePagePath, trackEvent, validGaMeasurementId } from '@/lib/analytics/events';

function PageViewTracker({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  useEffect(() => {
    captureUtmAttribution();
    if (!pathname) return;
    trackEvent('page_view', {
      page_path: sanitizePagePath(pathname),
    });
  }, [pathname, measurementId]);
  return null;
}

export function AnalyticsScript() {
  const measurementId = validGaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  if (!measurementId) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${measurementId}',{send_page_view:false,anonymize_ip:true});`}
      </Script>
      <Suspense fallback={null}>
        <PageViewTracker measurementId={measurementId} />
      </Suspense>
    </>
  );
}
