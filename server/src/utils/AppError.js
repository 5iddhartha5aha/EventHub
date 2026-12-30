/**
 * Operational error that can be safely shown to API clients.
 * Services throw it; the error-handler middleware turns it into a response.
 */
export class AppError extends Error {
  /**
   * @param {string} message  Human-readable explanation.
   * @param {number} statusCode  HTTP status to respond with.
   * @param {object} [details]  Optional field-level information.
   */
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}
