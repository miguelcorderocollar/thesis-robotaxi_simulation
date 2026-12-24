"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { THESIS_CHOICES, type Choices, type UsShare } from "../lib/us-share";
import type { UsShareMessage } from "../lib/us-share.worker";
import { amount, beyondThesis, inHundred, isChanged } from "../lib/watch-text";
import { createRoad, type Road } from "./watch-road";
import styles from "./watch.module.css";

const THESIS_PDF = "https://miguelcorderocollar.com/documents/Tesla%20Robotaxi%20-%20Master%20Thesis.pdf";
const YEAR_MS = 350;
const ICONS = {
  play: "M6 3v18l15-9z",
  pause: "M5 3h5v18H5zM14 3h5v18h-5z",
  again: "M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z",
};

const same = (a: Choices, b: Choices) => a.owners === b.owners && a.hours === b.hours;

export function Watch({ thesis, fontClass }: { thesis: UsShare; fontClass: string }) {
  const first = thesis.years[0];
  const last = thesis.years[thesis.years.length - 1];

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [year, setYear] = useState(first);
  const [slidersOpen, setSlidersOpen] = useState(false);
  const [choices, setChoices] = useState(THESIS_CHOICES);
  const [result, setResult] = useState(thesis);

  const canvas = useRef<HTMLCanvasElement>(null);
  const road = useRef<Road | null>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const ownersInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const worker = useRef<Worker | null>(null);
  const wanted = useRef(THESIS_CHOICES);
  /** Years since the first one, with the fraction the film has reached. */
  const position = useRef(0);

  const cars = inHundred(result, year);
  const changed = isChanged(choices);
  const beyond = beyondThesis(choices);
  const ended = year === last;

  const moveTo = useCallback(
    (next: number) => {
      position.current = next;
      timeline.current?.style.setProperty("--p", String(next / (last - first)));
      setYear(first + Math.floor(next + 1e-6));
    },
    [first, last],
  );

  useEffect(() => {
    road.current = createRoad(canvas.current!);
    return () => {
      road.current?.destroy();
      road.current = null;
    };
  }, []);

  useEffect(() => {
    if (started) road.current?.setLit(cars);
  }, [started, cars]);

  useEffect(() => {
    if (!playing) return;
    road.current?.setDriving(true);
    let before = performance.now();
    let request = requestAnimationFrame(function step(now) {
      const next = Math.min(last - first, position.current + Math.min(60, Math.max(0, now - before)) / YEAR_MS);
      before = now;
      moveTo(next);
      if (next < last - first) {
        request = requestAnimationFrame(step);
      } else {
        setPlaying(false);
        setSlidersOpen(true);
        road.current?.nudge();
      }
    });
    return () => {
      cancelAnimationFrame(request);
      road.current?.setDriving(false);
    };
  }, [playing, first, last, moveTo]);

  // The model only loads once the sliders are there to use it.
  useEffect(() => {
    if (!slidersOpen) return;
    const model = new Worker(new URL("../lib/us-share.worker.ts", import.meta.url));
    model.onmessage = ({ data }: MessageEvent<UsShareMessage>) => {
      // Late answers still show movement during a drag, but never replace the thesis result.
      if (isChanged(wanted.current)) setResult(data.result);
    };
    worker.current = model;
    return () => {
      model.terminate();
      worker.current = null;
    };
  }, [slidersOpen]);

  const play = useCallback(() => {
    if (position.current >= last - first) moveTo(0);
    setStarted(true);
    setPlaying(true);
  }, [first, last, moveTo]);

  const toggle = useCallback(() => (playing ? setPlaying(false) : play()), [playing, play]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " " || (event.target as HTMLElement).closest("button, a, dialog")) return;
      event.preventDefault();
      toggle();
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  function goTo(next: number) {
    setStarted(true);
    setPlaying(false);
    moveTo(next - first);
    road.current?.nudge();
    if (next === last) setSlidersOpen(true);
  }

  function choose(next: Choices) {
    if (same(next, wanted.current)) return;
    wanted.current = next;
    setChoices(next);
    goTo(last);
    if (isChanged(next)) worker.current?.postMessage(next);
    else setResult(thesis);
  }

  const reset = () => {
    choose(THESIS_CHOICES);
    ownersInput.current?.focus({ preventScroll: true });
  };

  const icon = playing ? "pause" : ended ? "again" : "play";
  const teslas = Math.round(thesis.teslas[thesis.teslas.length - 1] / 1e6);

  return (
    <main className={`${styles.page} ${fontClass}`}>
      <div className={styles.say}>
        <h1 aria-live={playing ? "off" : "polite"}>
          {started ? (
            <>
              <span>
                {changed ? "With your guesses, " : "A 2021 thesis said "}
                <b>robotaxis</b> would drive
              </span>{" "}
              <span>
                <b>{amount(cars)}</b> of every 100 US miles in {year}.
              </span>
            </>
          ) : (
            <>
              <span>How much of America’s driving</span>{" "}
              <span>
                could <b>robotaxis</b> take over?
              </span>
            </>
          )}
        </h1>
        <p className={`${styles.sub} ${beyond ? styles.beyond : ""}`}>
          {changed
            ? `The thesis said ${amount(inHundred(thesis, year))}. ${beyond}`
            : "A 2021 master’s thesis imagined Tesla owners sending their cars out as driverless taxis."}
        </p>
        <p className={styles.key}>Picture all US driving as 100 cars. The red ones are robotaxis.</p>
      </div>

      <div className={styles.scene}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={`100 cars on a road at night, ${started ? cars : 0} of them lit red as robotaxis`}
          onClick={ended ? undefined : toggle}
        />
        {!started && (
          <button
            type="button"
            className={styles.poster}
            onClick={() => {
              play();
              toggleButton.current?.focus({ preventScroll: true });
            }}
          >
            <i>
              <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                <path d="M5 2.5v19L21.5 12z" />
              </svg>
            </i>
            <span>
              Play {first} to {last}
            </span>
          </button>
        )}
      </div>

      {!slidersOpen && (
        <div className={styles.skip}>
          <button type="button" onClick={() => goTo(last)}>
            Skip to {last}
          </button>
        </div>
      )}
      <div className={styles.player}>
        <button
          ref={toggleButton}
          type="button"
          className={styles.toggle}
          onClick={toggle}
          aria-label={{ play: "Play", pause: "Pause", again: "Play again" }[icon]}
        >
          <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
            <path d={ICONS[icon]} />
          </svg>
        </button>
        <div className={styles.time} ref={timeline}>
          <input
            type="range"
            min={first}
            max={last}
            step={1}
            value={year}
            aria-label="Year"
            onChange={(event) => goTo(Number(event.target.value))}
          />
          <div className={styles.bar} />
          <div className={styles.knob} />
          <span className={`${styles.year} ${styles.from} ${year - first < 3 ? styles.hide : ""}`}>{first}</span>
          <span className={`${styles.year} ${styles.to} ${last - year < 3 ? styles.hide : ""}`}>{last}</span>
          <span className={`${styles.year} ${styles.now}`}>{year}</span>
        </div>
      </div>

      <section className={`${styles.panel} ${slidersOpen ? styles.open : ""}`} aria-labelledby="watch-guesses">
        <div className={styles.inner}>
          <div className={styles.head}>
            <h2 id="watch-guesses">Try your own guesses</h2>
            {changed && (
              <button type="button" className={styles.link} onClick={reset}>
                Undo
              </button>
            )}
          </div>
          <div className={styles.sliders}>
            <Slider
              ref={ownersInput}
              label="Tesla owners who share their car"
              min={10}
              max={90}
              step={5}
              value={Math.round(choices.owners * 100)}
              text={`${Math.round(choices.owners * 100)}%`}
              onChange={(value) => choose({ ...choices, owners: value / 100 })}
            />
            <Slider
              label="Time each car is out working"
              min={4}
              max={16}
              step={0.5}
              value={choices.hours}
              text={`${choices.hours} hours a day`}
              onChange={(hours) => choose({ ...choices, hours })}
            />
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        {slidersOpen && (
          <button type="button" className={styles.link} onClick={() => dialog.current?.showModal()}>
            How sure is this?
          </button>
        )}
        <span>
          By Miguel Cordero Collar. Not by or for Tesla. <a href={THESIS_PDF}>Read the thesis</a>
        </span>
      </footer>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="watch-sure"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <h2 id="watch-sure">How sure is this?</h2>
        <p>
          {changed ? "If your guesses and the rest of the thesis’s guesses hold" : "If the thesis’s guesses hold"}, there
          is about a 50% chance that robotaxis drive {inHundred(result, last, "p25")} to {inHundred(result, last, "p75")}{" "}
          of every 100 US miles in {last}.
        </p>
        <p>
          It all rests on one big guess: about {teslas} million Teslas on US roads in {last}. With fewer Teslas, every
          number here shrinks.
        </p>
        <p className={styles.links}>
          <a className={styles.link} href={THESIS_PDF}>
            Read the thesis (PDF)
          </a>
          <a className={styles.link} href="/">
            Open the full model
          </a>
        </p>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>
          Close
        </button>
      </dialog>
    </main>
  );
}

interface SliderProps {
  ref?: React.Ref<HTMLInputElement>;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  text: string;
  onChange: (value: number) => void;
}

function Slider({ ref, label, text, onChange, ...range }: SliderProps) {
  const filled = (range.value - range.min) / (range.max - range.min);
  return (
    <label>
      {label} <output>{text}</output>
      <input
        ref={ref}
        type="range"
        {...range}
        aria-valuetext={text}
        // The red part ends under the middle of the 28px thumb.
        style={{ "--f": `calc(${filled * 100}% + ${14 - filled * 28}px)` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
