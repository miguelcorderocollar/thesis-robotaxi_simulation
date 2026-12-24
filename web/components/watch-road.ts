/** A road at night seen from above with exactly 100 cars, some of them lit red. */

const CARS = 100;
const LANES_PER_ROAD = 5;
const ROAD_EDGE = 16;
const GREY_CAR = [84, 84, 84];
const RED_CAR = [238, 16, 10];
const GREY_GLASS = [22, 22, 22];
const RED_GLASS = [70, 0, 0];

interface Car {
  lane: number;
  /** Place along the road, 0 to 1. */
  at: number;
  /** 0 is an ordinary car, 1 a robotaxi. */
  glow: number;
  /** Extra light just after a car turns red, fading to 0. */
  flash: number;
}

export interface Road {
  /** How many of the 100 cars are robotaxis. */
  setLit(cars: number): void;
  /** Keeps traffic moving for as long as this is true. */
  setDriving(driving: boolean): void;
  /** Moves traffic for a moment, to answer a change. */
  nudge(): void;
  destroy(): void;
}

function randomFrom(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function shuffled(length: number, random: () => number) {
  const list = Array.from({ length }, (_, index) => index);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Cars in the order they turn red, spread over all lanes and always the same. */
function placeCars(lanes: number, before: Car[]): Car[] {
  const perLane = CARS / lanes;
  const random = randomFrom(2039);
  const offsets = Array.from({ length: lanes }, random);
  const laneOrder = shuffled(lanes, random);
  const slots = laneOrder.map(() => shuffled(perLane, random));
  return Array.from({ length: CARS }, (_, index) => {
    const lane = laneOrder[index % lanes];
    const slot = slots[lane][Math.floor(index / lanes)];
    const at = (slot + offsets[lane] + (random() - 0.5) * 0.34) / perLane;
    return { lane, at, glow: before[index]?.glow ?? 0, flash: 0 };
  });
}

const blend = (from: number[], to: number[], amount: number) =>
  `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * amount)).join()})`;

export function createRoad(canvas: HTMLCanvasElement): Road {
  const pen = canvas.getContext("2d")!;
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let laneWidthFor = -1;
  let lanes = 0;
  let cars: Car[] = [];
  let lit = 0;
  let driving = false;
  let nudgedUntil = 0;
  let speed = 0;
  let travelled = 0;
  let last = 0;
  let request = 0;

  function resize() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Decided once per width, so lanes never reshuffle when the sliders open.
    if (width !== laneWidthFor) {
      laneWidthFor = width;
      const next = width < 700 && innerHeight > 740 ? 20 : 10;
      if (next !== lanes) cars = placeCars((lanes = next), cars);
    }
    draw();
  }

  function draw() {
    const roads = lanes / LANES_PER_ROAD;
    const gap = Math.min(20, height * 0.035);
    const lane = (height - ROAD_EDGE * 2 - gap * (roads - 1)) / lanes;
    if (lane <= 0 || width <= 0) return;
    const top = (index: number) => ROAD_EDGE + index * lane + Math.floor(index / LANES_PER_ROAD) * gap;
    const length = Math.min(lane * 1.9, (width / (CARS / lanes)) * 0.62);
    const across = length * 0.42;
    const block = (x: number, y: number, w: number, h: number, radius: number | number[]) => {
      pen.beginPath();
      pen.roundRect(x, y, w, h, radius);
      pen.fill();
    };

    pen.fillStyle = "#000";
    pen.fillRect(0, 0, width, height);
    for (let road = 0; road < roads; road++) {
      const y = top(road * LANES_PER_ROAD);
      const h = lane * LANES_PER_ROAD;
      pen.fillStyle = "#121212";
      pen.fillRect(0, y, width, h);
      pen.fillStyle = "#5c5c5c";
      pen.fillRect(0, y, width, 1.5);
      pen.fillRect(0, y + h - 1.5, width, 1.5);
      pen.fillStyle = "#3a3a3a";
      for (let i = 1; i < LANES_PER_ROAD; i++) {
        for (let x = 0; x < width; x += length * 1.1) pen.fillRect(x, y + i * lane - 0.5, length * 0.4, 1);
      }
    }

    const placed: { car: Car; x: number; y: number; heading: number }[] = [];
    for (const car of cars) {
      const heading = Math.floor(car.lane / LANES_PER_ROAD) % 2 ? 1 : -1;
      const pace = 0.82 + ((car.lane * 7) % 5) * 0.09;
      const x = ((((car.at + heading * travelled * pace) % 1) + 1) % 1) * width;
      const y = top(car.lane) + lane / 2;
      placed.push({ car, x, y, heading });
      // A car crossing the edge is drawn on both sides, so none is ever missing.
      if (x < length * 3) placed.push({ car, x: x + width, y, heading });
      if (x > width - length * 3) placed.push({ car, x: x - width, y, heading });
    }

    pen.globalCompositeOperation = "lighter";
    for (const { car, x, y, heading } of placed) {
      pen.save();
      pen.translate(x, y);
      pen.scale(heading, 1);
      const beam = pen.createLinearGradient(length * 0.45, 0, length * 1.35, 0);
      beam.addColorStop(0, "rgba(255,255,255,.3)");
      beam.addColorStop(1, "rgba(255,255,255,0)");
      pen.fillStyle = beam;
      pen.beginPath();
      pen.moveTo(length * 0.46, -across * 0.34);
      pen.lineTo(length * 1.35, -across * 0.62);
      pen.lineTo(length * 1.35, across * 0.62);
      pen.lineTo(length * 0.46, across * 0.34);
      pen.fill();
      if (car.glow > 0.01) {
        const size = length * (0.9 + car.flash * 0.7);
        const halo = pen.createRadialGradient(0, 0, 0, 0, 0, size);
        halo.addColorStop(0, `rgba(255,20,10,${0.42 * car.glow})`);
        halo.addColorStop(0.5, `rgba(220,0,0,${0.12 * car.glow})`);
        halo.addColorStop(1, "rgba(200,0,0,0)");
        pen.fillStyle = halo;
        pen.fillRect(-size, -size, size * 2, size * 2);
      }
      pen.restore();
    }

    pen.globalCompositeOperation = "source-over";
    for (const { car, x, y, heading } of placed) {
      pen.save();
      pen.translate(x, y);
      pen.scale(heading, 1);
      pen.fillStyle = blend(GREY_CAR, RED_CAR, car.glow);
      block(-length / 2, -across / 2, length, across, [across * 0.3, across * 0.42, across * 0.42, across * 0.3]);
      pen.fillStyle = blend(GREY_GLASS, RED_GLASS, car.glow);
      block(length * 0.1, -across * 0.37, length * 0.14, across * 0.74, across * 0.14);
      block(-length * 0.37, -across * 0.35, length * 0.1, across * 0.7, across * 0.1);
      pen.fillStyle = "#fff";
      pen.fillRect(length * 0.44, -across * 0.38, length * 0.045, across * 0.2);
      pen.fillRect(length * 0.44, across * 0.18, length * 0.045, across * 0.2);
      if (car.glow > 0.01) {
        // The taxi sign on the roof.
        pen.globalAlpha = car.glow;
        block(-length * 0.1, -across * 0.25, length * 0.085, across * 0.5, 1.5);
      }
      pen.restore();
    }
  }

  function wake() {
    if (request) return;
    last = performance.now();
    request = requestAnimationFrame(step);
  }

  function step(now: number) {
    const elapsed = Math.min(60, Math.max(0, now - last));
    last = now;
    const moving = !stillness.matches && (driving || now < nudgedUntil);
    speed += ((moving ? 1 : 0) - speed) * Math.min(1, elapsed / 260);
    if (!moving && speed < 0.004) speed = 0;
    travelled += speed * elapsed * 0.00005 * Math.min(1.6, 1280 / width);
    let busy = moving || speed > 0;
    cars.forEach((car, index) => {
      const target = index < lit ? 1 : 0;
      if (stillness.matches) {
        car.glow = target;
        car.flash = 0;
        return;
      }
      if (target && car.glow === 0) car.flash = 1;
      car.glow += (target - car.glow) * Math.min(1, elapsed / 90);
      if (Math.abs(car.glow - target) < 0.01) car.glow = target;
      car.flash = car.flash < 0.01 ? 0 : car.flash * Math.exp(-elapsed / 260);
      if (car.glow !== target || car.flash) busy = true;
    });
    draw();
    request = busy ? requestAnimationFrame(step) : 0;
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    setLit(next) {
      lit = next;
      wake();
    },
    setDriving(next) {
      driving = next;
      wake();
    },
    nudge() {
      nudgedUntil = performance.now() + 900;
      wake();
    },
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(request);
    },
  };
}
