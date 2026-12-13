/** Turn the mail server's answer into a next step the store owner can act on. */
export function emailErrorHint(error: string): string | undefined {
  if (/Application-specific password required|534/i.test(error)) return "Gmail needs an app password here, not the normal account password. Create one under Google Account → Security → App passwords and put it in SMTP_PASSWORD.";
  if (/Invalid login|535|Username and Password not accepted|BadCredentials|authentication failed/i.test(error))
    return "The mail server refused the sign-in. Check that SMTP_USER is the full address (vamos.bv@gmail.com) and that SMTP_PASSWORD is a current app password. If the app password was deleted, create a new one, save it in the hosting settings and redeploy.";
  if (/wrong version number|SSL routines|ssl3_get_record/i.test(error)) return "Port and encryption do not match. For Gmail use SMTP_PORT=465.";
  if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ESOCKET|ECONNECTION|Greeting never received|timeout/i.test(error)) return "The mail server could not be reached. For Gmail use SMTP_HOST=smtp.gmail.com and SMTP_PORT=465.";
  if (/sending limit|5\.4\.5|quota/i.test(error)) return "Gmail's daily sending limit was reached. It resets within 24 hours; for more volume use a sending service (Brevo, Postmark, Mailgun).";
  if (/5\.7\.0|Sender address rejected|not owned/i.test(error)) return "The mail server does not allow this sender. With Gmail, leave MAIL_FROM empty or use the same address as SMTP_USER.";
  return undefined;
}
