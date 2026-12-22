export function PlatformMark({ name }: { name: string }) {
  return name === "Kick" ? (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="#53d82b">
      <path d="M2 2H9V8H12V5H15V2H22V9H19V12H16V14H19V17H22V22H15V19H12V16H9V22H2Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="#a970ff" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M4 1H23V15L17 21H12L8 24V21H3V5ZM6 3V18H10V21L13 18H17L21 14V3ZM11 6H13V13H11ZM16 6H18V13H16Z"
      />
    </svg>
  );
}
