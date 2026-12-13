"""
SMTP mailer utility with safe failure behavior.
"""

from email.message import EmailMessage
import logging
import smtplib

from app.core.config import settings

logger = logging.getLogger(__name__)


def send_email(
    *,
    to_email: str,
    subject: str,
    html_body: str,
    text_body: str | None = None,
) -> bool:
    """
    Send an email via SMTP.
    Returns False when SMTP is disabled or when delivery fails.
    """
    if not settings.SMTP_ENABLED:
        logger.info("SMTP disabled, skipping email to %s (%s)", to_email, subject)
        return False

    message = EmailMessage()
    from_header = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    message["From"] = from_header
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(text_body or "Votre client email ne supporte pas le format HTML.")
    message.add_alternative(html_body, subtype="html")

    try:
        if settings.SMTP_USE_SSL:
            server: smtplib.SMTP = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15)
        else:
            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15)

        with server:
            if settings.SMTP_USE_TLS and not settings.SMTP_USE_SSL:
                server.starttls()
            if settings.SMTP_USERNAME:
                _login(server)
            server.send_message(message)
        return True
    except smtplib.SMTPAuthenticationError as exc:
        logger.error(
            "SMTP authentication refused by %s (%s %s). Check SMTP_USERNAME/SMTP_PASSWORD "
            "(Gmail: regenerate an app password, 2-step verification required).",
            settings.SMTP_HOST,
            exc.smtp_code,
            exc.smtp_error.decode(errors="replace").splitlines()[0],
        )
        return False
    except Exception:
        logger.exception("Email delivery failed for %s", to_email)
        return False


def _login(server: smtplib.SMTP) -> None:
    """
    Authenticate, preferring AUTH PLAIN.
    smtplib.login() silently falls back to AUTH LOGIN after a 535; Gmail then drops the
    connection and the real cause is masked as "Connection unexpectedly closed".
    """
    server.ehlo_or_helo_if_needed()
    if "PLAIN" in server.esmtp_features.get("auth", "").upper().split():
        server.user, server.password = settings.SMTP_USERNAME, settings.SMTP_PASSWORD
        server.auth("PLAIN", server.auth_plain)
    else:
        server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
