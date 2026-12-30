import type { Clock } from "../../port/clock";

export const systemClock: Clock = {
  now() {
    return new Date();
  },
};
