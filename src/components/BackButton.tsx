import "./BackButton.css";

export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button className="back-button" type="button" onClick={onBack}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M13 8H3m4-4L3 8l4 4" />
      </svg>
      Back
    </button>
  );
}
