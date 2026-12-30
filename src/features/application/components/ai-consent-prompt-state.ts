// What one student already answered to the consent prompt, kept in the browser under the account's id.
const withdrawnKey = (userId: string | number) => `ai-consent-withdrawn-seen:${userId}`;

const laterKey = (userId: string | number) => `ai-consent-later:${userId}`;

const read = (key: string) => (typeof window === "undefined" ? null : window.localStorage.getItem(key));

export const wasShownForWithdrawal = (userId: string | number, withdrawal: string) => read(withdrawnKey(userId)) === withdrawal;

export function rememberShownForWithdrawal(userId: string | number, withdrawal: string): void {
  window.localStorage.setItem(withdrawnKey(userId), withdrawal);
}

export const isPostponed = (userId: string | number) => read(laterKey(userId)) !== null;

export function postpone(userId: string | number): void {
  window.localStorage.setItem(laterKey(userId), "1");
}

/** Signing in asks again; a page load does not. */
export function forgetPostponed(userId: string | number): void {
  window.localStorage.removeItem(laterKey(userId));
}

/** A consent that matches the current version starts over: a later withdrawal is shown once again. */
export function forgetConsentAnswers(userId: string | number): void {
  forgetPostponed(userId);
  window.localStorage.removeItem(withdrawnKey(userId));
}
