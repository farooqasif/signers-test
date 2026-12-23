export const CLOCK = Symbol('Clock');

export interface Clock {
  /** The server date and time in UTC. */
  now(): Date;
}
