import React, { type Ref } from 'react';

interface LoaderIdentityProps {
  isExiting?: boolean;
  readoutRef?: Ref<HTMLOutputElement>;
  threadRef?: Ref<SVGSVGElement>;
}

// Render the same wordmark and thread in the initial HTML and in React.
export function LoaderIdentity({ isExiting, readoutRef, threadRef }: LoaderIdentityProps) {
  return (
    <div aria-hidden="true" className="site-loader__identity">
      <div className="site-loader__name" />
      <svg className="site-loader__thread" fill="none" ref={threadRef} viewBox="0 0 300 90">
        <path className="site-loader__thread-base" d="M207 18C118 9 12 24 12 45S137 82 250 63S234 17 207 18" />
        <path className="site-loader__thread-live" d="M207 18C118 9 12 24 12 45S137 82 250 63S234 17 207 18" pathLength="1" />
      </svg>
      <div className="site-loader__readout">
        <span>{isExiting ? 'Ready to explore' : 'Loading portfolio'}</span>
        <output ref={readoutRef}>00%</output>
      </div>
    </div>
  );
}
