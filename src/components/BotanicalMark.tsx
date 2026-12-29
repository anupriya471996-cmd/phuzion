export function BotanicalSprig({className = 'w-12 h-5'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 64 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4 18C18 15 36 12 60 6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M16 15.5C15 10 19 6 24 6C23 11 20 14.5 16 15.5Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M28 13C30 18 35 20 40 18C37 14 33 12 28 13Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M39 10.5C39 5.5 43 2.5 48 2.5C47 7 44 9.8 39 10.5Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
