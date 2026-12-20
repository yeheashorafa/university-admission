/**
 * The confirmation token in the last email the log holds for the address, or null. The log mailer has
 * already decoded quoted-printable, so nothing is removed: a random token may itself begin with "3D".
 */
export function confirmationToken(log: string, email: string): string | null {
  const mail = log.slice(log.lastIndexOf(`To: ${email}`));
  return /\/verify-email\?token=([A-Za-z0-9]{64})/.exec(mail)?.[1] ?? null;
}
