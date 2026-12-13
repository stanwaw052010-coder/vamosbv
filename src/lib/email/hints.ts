/** Turn the mail server's answer into a next step the store owner can act on. */
export function emailErrorHint(error: string): string | undefined {
  if (/Application-specific password required|534/i.test(error)) return "Gmail требует здесь пароль приложения, а не обычный пароль от почты. Создайте его в Google Аккаунт → Безопасность → Пароли приложений и укажите в SMTP_PASSWORD.";
  if (/Invalid login|535|Username and Password not accepted|BadCredentials|authentication failed/i.test(error))
    return "Почтовый сервер не принял вход. Проверьте, что в SMTP_USER полный адрес (vamos.bv@gmail.com), а в SMTP_PASSWORD действующий пароль приложения. Если пароль приложения удалён, создайте новый, сохраните его в настройках хостинга и сделайте Redeploy.";
  if (/wrong version number|SSL routines|ssl3_get_record/i.test(error)) return "Порт и шифрование не совпадают. Для Gmail укажите SMTP_PORT=465.";
  if (/ETIMEDOUT|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ESOCKET|ECONNECTION|Greeting never received|timeout/i.test(error)) return "Не удалось связаться с почтовым сервером. Для Gmail укажите SMTP_HOST=smtp.gmail.com и SMTP_PORT=465.";
  if (/sending limit|5\.4\.5|quota/i.test(error)) return "Достигнут дневной лимит отправки Gmail. Он сбросится в течение 24 часов; для большого объёма писем используйте почтовый сервис (Brevo, Postmark, Mailgun).";
  if (/5\.7\.0|Sender address rejected|not owned/i.test(error)) return "Почтовый сервер не разрешает этого отправителя. С Gmail оставьте MAIL_FROM пустым или укажите тот же адрес, что в SMTP_USER.";
  return undefined;
}
