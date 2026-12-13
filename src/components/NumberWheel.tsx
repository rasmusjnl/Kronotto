import {
  type CSSProperties,
  type TouchEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import "./NumberWheel.css";

const settleDelay = 160;

// Keep native scroll coordinates small even when a saved setting contains a large value.
const scrollWindow = 240;
const edgeBuffer = 16;

function windowStart(value: number, max: number) {
  return Math.min(Math.max(0, max - scrollWindow), Math.max(0, value - scrollWindow / 2));
}

type WheelProps = {
  label: string;
  value: number;
  max?: number;
  error?: string;
  clock?: {
    custom: boolean;
    secondsAt: (index: number) => number;
  };
  onChange: (value: number) => void;
};

function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function NumberWheel({
  label,
  value,
  max = Number.MAX_SAFE_INTEGER,
  error,
  clock,
  onChange,
}: WheelProps) {
  const rowHeight = clock ? 54 : 44;
  const errorId = useId();
  const [start, setStart] = useState(() => windowStart(value, max));
  const end = Math.min(max, start + scrollWindow);
  const viewport = useRef<HTMLDivElement>(null);
  const selected = useRef(value);
  const touchActive = useRef(false);
  const pendingSettle = useRef<number>(undefined);

  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = (selected.current - start) * rowHeight;
  }, [rowHeight, start]);

  useLayoutEffect(() => {
    // Removing an exact time changes the range even when the new index matches the previous prop.
    if (value === selected.current) return;
    window.clearTimeout(pendingSettle.current);
    selected.current = value;
    if (viewport.current) viewport.current.scrollTop = (value - start) * rowHeight;
  }, [max, rowHeight, value, start]);

  useEffect(() => () => window.clearTimeout(pendingSettle.current), []);

  function updateSelection(next: number) {
    if (selected.current === next) return;
    selected.current = next;
    onChange(next);
  }

  function select(next: number) {
    const element = viewport.current;
    if (!element) return;
    window.clearTimeout(pendingSettle.current);
    const clamped = Math.min(max, Math.max(0, next));
    const nextStart =
      clamped - start < edgeBuffer || end - clamped < edgeBuffer
        ? windowStart(clamped, max)
        : start;
    updateSelection(clamped);
    if (nextStart === start) {
      element.scrollTop = (clamped - start) * rowHeight;
    } else {
      setStart(nextStart);
    }
  }

  function readValue(element: HTMLDivElement) {
    const index = Math.min(end - start, Math.max(0, Math.round(element.scrollTop / rowHeight)));
    return start + index;
  }

  function step(delta: number) {
    if (viewport.current) select(readValue(viewport.current) + delta);
  }

  function scheduleSettle(element: HTMLDivElement) {
    window.clearTimeout(pendingSettle.current);
    if (touchActive.current || "onscrollend" in HTMLElement.prototype) return;
    pendingSettle.current = window.setTimeout(() => select(readValue(element)), settleDelay);
  }

  function finishTouch(event: TouchEvent<HTMLDivElement>) {
    touchActive.current = event.touches.length > 0;
    scheduleSettle(event.currentTarget);
  }

  return (
    <div
      className="number-wheel"
      data-custom={clock?.custom || undefined}
      style={{ "--row-height": `${rowHeight}px` } as CSSProperties}
    >
      {!clock && <span className="wheel-label">{label}</span>}
      <div className="number-wheel-frame">
        <div
          ref={viewport}
          className="number-wheel-track"
          role="spinbutton"
          tabIndex={0}
          aria-label={label}
          aria-valuenow={clock ? clock.secondsAt(value) : value}
          aria-valuetext={clock && formatClock(clock.secondsAt(value))}
          aria-valuemin={0}
          aria-valuemax={clock ? clock.secondsAt(max) : max}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          onScroll={(event) => {
            const element = event.currentTarget;
            updateSelection(readValue(element));
            scheduleSettle(element);
          }}
          onScrollEnd={(event) => {
            if (!touchActive.current) select(readValue(event.currentTarget));
          }}
          onTouchStart={() => {
            touchActive.current = true;
            window.clearTimeout(pendingSettle.current);
          }}
          onTouchEnd={finishTouch}
          onTouchCancel={finishTouch}
          onKeyDown={(event) => {
            switch (event.key) {
              case "ArrowUp":
                step(1);
                break;
              case "ArrowDown":
                step(-1);
                break;
              case "Home":
                select(0);
                break;
              case "End":
                if (max > scrollWindow) return;
                select(max);
                break;
              default:
                return;
            }
            event.preventDefault();
          }}
        >
          {Array.from({ length: end - start + 1 }, (_, index) => {
            const option = start + index;
            const seconds = clock?.secondsAt(option);
            const text = seconds === undefined ? String(option) : formatClock(seconds);
            return (
              <div
                className="number-wheel-row"
                data-selected={option === value}
                key={seconds ?? option}
                aria-hidden="true"
              >
                <span data-long={text.length > 8 || undefined}>{text}</span>
              </div>
            );
          })}
        </div>
        <div className="number-wheel-steps">
          <button
            type="button"
            aria-label={`Decrease ${label.toLowerCase()}`}
            disabled={value === 0}
            onClick={() => step(-1)}
          >
            −
          </button>
          <button
            type="button"
            aria-label={`Increase ${label.toLowerCase()}`}
            disabled={value === max}
            onClick={() => step(1)}
          >
            +
          </button>
        </div>
      </div>
      {error && (
        <p className="error" role="alert" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
