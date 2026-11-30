interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-5 w-5' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14.5C20 15.88 18.88 17 17.5 17H9.5L5 20.5V17H6.5C5.12 17 4 15.88 4 14.5V6.5Z"
        stroke="#e07a3f"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9.5H15.5M8.5 12.5H13"
        stroke="#efe9de"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
