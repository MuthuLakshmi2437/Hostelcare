export default function Logo({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="HostelCare Logo"
    >
      <defs>
        <linearGradient id="hcg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1E3A8A" />
          <stop offset="1" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#hcg)" />
      <path d="M32 10 L8 29 H13 V51 H51 V29 H56 Z" fill="#fff" />
      <rect x="27" y="37" width="10" height="14" rx="2" fill="#1E3A8A" />
      <rect x="18" y="32" width="6" height="6" rx="1" fill="#14B8A6" />
      <rect x="40" y="32" width="6" height="6" rx="1" fill="#14B8A6" />
      <circle cx="48" cy="47" r="10" fill="#14B8A6" stroke="#fff" strokeWidth="3" />
      <path
        d="M43 47 l4 4 l7 -8"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
