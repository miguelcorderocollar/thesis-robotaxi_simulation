"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Native disclosure semantics with interruptible, occasional pointer motion. */
export function AnimatedDisclosure({
  summary,
  className,
  children,
}: {
  summary: ReactNode;
  className: string;
  children: ReactNode;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const targetOpen = useRef(false);
  useEffect(() => () => animation.current?.cancel(), []);

  return (
    <details ref={details} className={className}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          const node = details.current!;
          const content = body.current!;
          const next = !targetOpen.current;
          targetOpen.current = next;
          const height = node.open ? content.getBoundingClientRect().height : 0;
          const opacity = node.open ? getComputedStyle(content).opacity : "0";
          animation.current?.cancel();
          const instant =
            event.detail === 0 ||
            matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (instant) {
            node.open = next;
            return;
          }
          node.open = true;
          const transition = content.animate(
            [
              { height: `${height}px`, opacity },
              {
                height: `${next ? content.scrollHeight : 0}px`,
                opacity: next ? 1 : 0,
              },
            ],
            { duration: 200, easing: EASE_OUT },
          );
          animation.current = transition;
          transition.onfinish = () => {
            if (animation.current === transition) node.open = next;
          };
        }}
      >
        {summary}
      </summary>
      <div ref={body} className="disclosure-body">
        {children}
      </div>
    </details>
  );
}

/** Keep native modality and focus management while allowing an exit to finish. */
export function AnimatedDialog({
  title,
  className = "",
  onDismiss,
  children,
}: {
  title: string;
  className?: string;
  onDismiss: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const animation = useRef<Animation | null>(null);
  const closing = useRef(false);
  const titleId = useId();
  useEffect(() => {
    const node = dialog.current!;
    const originalFocus = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    if (document.documentElement.dataset.input !== "keyboard") {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      animation.current = node.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, transform: "scale(.98)" },
              { opacity: 1, transform: "scale(1)" },
            ],
        { duration: reduced ? 120 : 250, easing: EASE_OUT },
      );
    }
    return () => {
      animation.current?.cancel();
      node.close();
      document.body.style.overflow = originalOverflow;
      originalFocus?.focus({ preventScroll: true });
    };
  }, []);

  const close = async () => {
    const node = dialog.current;
    if (!node || closing.current) return;
    closing.current = true;
    const current = getComputedStyle(node);
    const start = { opacity: current.opacity, transform: current.transform };
    animation.current?.cancel();
    if (document.documentElement.dataset.input !== "keyboard") {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      node.dataset.closing = "true";
      const exit = node.animate(
        reduced
          ? [{ opacity: start.opacity }, { opacity: 0 }]
          : [start, { opacity: 0, transform: "scale(.98)" }],
        { duration: reduced ? 100 : 180, easing: EASE_OUT, fill: "forwards" },
      );
      animation.current = exit;
      try {
        await exit.finished;
      } catch {
        return;
      }
    }
    onDismiss();
  };

  return (
    <dialog
      ref={dialog}
      className={`app-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
    >
      <header className="modal-header">
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-button"
          type="button"
          aria-label={`Close ${title.toLowerCase()}`}
          onClick={() => void close()}
        >
          ×
        </button>
      </header>
      {children(() => void close())}
    </dialog>
  );
}

export function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  id: providedId,
  hideLabel = false,
  controls = false,
  unit,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  id?: string;
  hideLabel?: boolean;
  controls?: boolean;
  unit?: string;
}) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const input = useRef<HTMLInputElement>(null);
  const increment = (direction: number) => {
    const node = input.current!;
    if (direction > 0) node.stepUp();
    else node.stepDown();
    onChange(node.valueAsNumber);
  };
  return (
    <div className="number-field">
      {!hideLabel && <label htmlFor={id}>{label}</label>}
      <div
        className={`number-group ${controls ? "has-stepper" : "plain-number"}`}
        data-unit={unit || undefined}
      >
        {controls && (
          <button
            type="button"
            aria-label={`Decrease ${label.toLowerCase()}`}
            disabled={
              !Number.isFinite(value) || (min !== undefined && value <= min)
            }
            onClick={() => increment(-1)}
          >
            −
          </button>
        )}
        <input
          ref={input}
          id={id}
          type="number"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          aria-valuetext={
            unit && Number.isFinite(value) ? `${value} ${unit}` : undefined
          }
          onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        />
        {unit && (
          <span className="input-unit" aria-hidden="true">
            {unit}
          </span>
        )}
        {controls && (
          <button
            type="button"
            aria-label={`Increase ${label.toLowerCase()}`}
            disabled={
              !Number.isFinite(value) || (max !== undefined && value >= max)
            }
            onClick={() => increment(1)}
          >
            +
          </button>
        )}
      </div>
    </div>
  );
}
