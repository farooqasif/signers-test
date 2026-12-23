/** A request the page would not send. Holds no part of the request. */
export class RequestRefused extends Error {
  constructor(readonly status: 400 | 413) {
    super('Request refused');
    this.name = 'RequestRefused';
  }
}
