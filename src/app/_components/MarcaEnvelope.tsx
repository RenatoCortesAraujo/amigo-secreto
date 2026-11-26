interface MarcaEnvelopeProps {
  className?: string;
}

/** Marca única da jornada: envelope creme com selo bordô e dourado. */
export default function MarcaEnvelope({
  className = "h-8 w-8",
}: MarcaEnvelopeProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 32"
      fill="none"
      className={className}
    >
      <rect
        x="1.5"
        y="2.5"
        width="37"
        height="27"
        rx="4"
        fill="#FFF8EE"
        stroke="#C6A15B"
        strokeWidth="1.6"
      />
      <path
        d="M3 4.5L20 17.5L37 4.5"
        stroke="#C6A15B"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 27.5L14.5 17.5M36.5 27.5L25.5 17.5"
        stroke="#DFCFAF"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle
        cx="20"
        cy="17.5"
        r="5.6"
        fill="#8B2635"
        stroke="#C6A15B"
        strokeWidth="1.3"
      />
      <path
        d="M20 14.3L22.3 18.7H17.7L20 14.3Z"
        fill="#FFF8EE"
      />
      <path
        d="M20 18.7V20.3"
        stroke="#FFF8EE"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
