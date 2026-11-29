export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id="kv-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb25c" />
          <stop offset="1" stopColor="#ff8a1f" />
        </linearGradient>
      </defs>
      <path d="M20 2.5l15 5.5v11c0 8.4-6 15.4-15 18.5C11 33.400 5 26.400 5 18V8l15-5.500z" fill="#0b1b3f" stroke="url(#kv-g)" strokeWidth="2" />
      <path d="M13.500 20.500l5 5 9-10.500" fill="none" stroke="url(#kv-g)" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
