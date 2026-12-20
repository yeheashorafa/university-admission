/**
 * The message of a request that got no response. The API error handler runs outside React, so the
 * page hands it the translated `errors.network` text instead of it importing the message files.
 */
let message = "";

export function setNetworkErrorMessage(translated: string): void {
  message = translated;
}

export function getNetworkErrorMessage(): string {
  return message;
}
