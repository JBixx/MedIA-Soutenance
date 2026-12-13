"""
Vérifie la configuration SMTP de backend/.env et envoie un e-mail de test.

    python check_smtp.py destinataire@exemple.com

N'affiche jamais le mot de passe.
"""

from __future__ import annotations

import smtplib
import sys

from app.core.config import public_frontend_url, settings
from app.core.mailer import _login, send_email


def main() -> int:
    if len(sys.argv) != 2 or "@" not in sys.argv[1]:
        print("Usage : python check_smtp.py destinataire@exemple.com")
        return 2
    to = sys.argv[1]
    print(f"Serveur      : {settings.SMTP_HOST}:{settings.SMTP_PORT} (TLS={settings.SMTP_USE_TLS}, SSL={settings.SMTP_USE_SSL})")
    print(f"Compte       : {settings.SMTP_USERNAME or '(aucun)'} — mot de passe : {len(settings.SMTP_PASSWORD)} caractères")
    print(f"Expéditeur   : {settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>")
    if not settings.SMTP_ENABLED:
        print("ÉCHEC : SMTP_ENABLED=False dans backend/.env")
        return 1
    if settings.SMTP_PASSWORD != settings.SMTP_PASSWORD.strip() or " " in settings.SMTP_PASSWORD:
        print("ATTENTION : le mot de passe contient des espaces (copiez le mot de passe d'application sans espaces).")

    try:
        server = (
            smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15)
            if settings.SMTP_USE_SSL
            else smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15)
        )
        with server:
            if settings.SMTP_USE_TLS and not settings.SMTP_USE_SSL:
                server.starttls()
            if settings.SMTP_USERNAME:
                _login(server)
        print("Connexion    : OK (identifiants acceptés)")
    except smtplib.SMTPAuthenticationError as exc:
        print(f"ÉCHEC : identifiants refusés ({exc.smtp_code}).")
        print("  Gmail : activez la validation en 2 étapes puis créez un mot de passe d'application :")
        print("  https://myaccount.google.com/apppasswords — collez-le dans SMTP_PASSWORD (16 lettres, sans espaces).")
        return 1
    except OSError as exc:
        print(f"ÉCHEC : serveur injoignable ({exc}). Vérifiez SMTP_HOST/SMTP_PORT, le pare-feu ou l'antivirus.")
        return 1

    ok = send_email(
        to_email=to,
        subject="MedIA Care — test d'envoi",
        html_body=(
            "<p>Bonjour,</p><p>Cet e-mail confirme que l'envoi depuis MedIA Care fonctionne.</p>"
            f"<p>Adresse publique utilisée dans les liens : <a href='{public_frontend_url()}'>{public_frontend_url()}</a></p>"
        ),
        text_body=f"L'envoi d'e-mails MedIA Care fonctionne. Liens : {public_frontend_url()}",
    )
    print("Envoi        :", f"OK → {to} (vérifiez aussi les spams)" if ok else "ÉCHEC (voir le message ci-dessus)")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
