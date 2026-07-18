import { cn } from "@/lib/utils";

type Props = {
  size?: number;
  className?: string;
  /** "mark" = icon only; "full" = icon + wordmark */
  variant?: "mark" | "full";
  title?: string;
};

/**
 * Canonical Kryptos brand mark — same asset as favicon + extension icons.
 */
export function KryptosLogo({
  size = 28,
  className,
  variant = "mark",
  title = "Kryptos",
}: Props) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/kryptos-mark.svg"
      width={size}
      height={size}
      alt=""
      className={cn("shrink-0 rounded-[22%]", className)}
      draggable={false}
    />
  );

  if (variant === "mark") {
    return (
      <span
        className="inline-flex items-center justify-center"
        role="img"
        aria-label={title}
      >
        {img}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5" aria-label={title}>
      {img}
      <span className="text-[0.95rem] font-semibold tracking-tight text-[var(--text)]">
        Kryptos
      </span>
    </span>
  );
}

/** Inline SVG (currentColor-friendly) for monochrome UI contexts */
export function KryptosMarkSvg({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden
    >
      <rect width="128" height="128" rx="28" fill="#0D0D0D" />
      <circle cx="64" cy="64" r="42" fill="#0F3D32" />
      <circle cx="64" cy="64" r="42" stroke="#10A37F" strokeWidth="3" />
      <circle cx="64" cy="64" r="18" stroke="#5EEAD4" strokeWidth="3.5" />
      <circle cx="64" cy="64" r="7" fill="#10A37F" />
      <path
        d="M40 52c6-14 20-22 32-22"
        stroke="#5EEAD4"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M88 76c-6 14-20 22-32 22"
        stroke="#5EEAD4"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}
