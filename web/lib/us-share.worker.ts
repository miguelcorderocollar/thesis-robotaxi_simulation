import { createQuickUsShare, simulateUsShare, type Choices, type UsShare } from "./us-share";

export interface UsShareMessage {
  choices: Choices;
  result: UsShare;
}

const scope = self as unknown as {
  postMessage: (message: UsShareMessage) => void;
  onmessage: (event: MessageEvent<Choices>) => void;
};

/** How long the sliders must rest before the slower, full run starts. */
const REST_MS = 150;

const quickUsShare = createQuickUsShare();
let waiting: Choices | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

// Each step ends before the next is scheduled, so a newer slider position can
// arrive in between and replace the older one.
function next() {
  if (waiting) {
    const choices = waiting;
    waiting = null;
    scope.postMessage({ choices, result: quickUsShare(choices) });
    timer = setTimeout(() => scope.postMessage({ choices, result: simulateUsShare(choices) }), REST_MS);
  }
}

scope.onmessage = (event) => {
  waiting = event.data;
  clearTimeout(timer);
  timer = setTimeout(next, 0);
};
