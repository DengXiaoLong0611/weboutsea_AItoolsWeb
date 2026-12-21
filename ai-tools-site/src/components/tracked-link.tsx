'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { trackEvent, type AnalyticsEventName, type AnalyticsParams } from '@/lib/analytics/events';

type Props = ComponentProps<typeof Link> & {
  eventName: AnalyticsEventName;
  eventParams?: AnalyticsParams;
};

export function TrackedLink({ eventName, eventParams, onClick, ...props }: Props) {
  return (
    <Link
      {...props}
      onClick={event => {
        trackEvent(eventName, eventParams);
        onClick?.(event);
      }}
    />
  );
}
