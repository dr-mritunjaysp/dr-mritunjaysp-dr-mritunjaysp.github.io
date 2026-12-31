/** The bursting star of ScholarNova. Its rays reach out one after the other. */
export function NovaLogo({ size = 24 }: { size?: number }) {
  return (
    <svg className="nova-logo" width={size} height={size} viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        <path d="M40 4V9" /><path d="M63 17L58.500 21.500" /><path d="M76 40H71" /><path d="M63 63L58.500 58.500" />
        <path d="M40 76V71" /><path d="M17 63L21.500 58.500" /><path d="M4 40H9" /><path d="M17 17L21.500 21.500" />
      </g>
      <path className="nova-star" d="M40 14L46.500 33.500L66 40L46.500 46.500L40 66L33.500 46.500L14 40L33.500 33.500Z" strokeLinejoin="round" />
    </svg>
  );
}
