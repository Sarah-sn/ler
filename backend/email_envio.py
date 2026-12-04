import json
import os
import urllib.error
import urllib.request

URL_BREVO = "https://api.brevo.com/v3/smtp/email"


def enviar_email(para: str, nome: str, assunto: str, html: str) -> None:
    chave = os.getenv("BREVO_API_KEY", "").strip()
    remetente = os.getenv("EMAIL_REMETENTE", "").strip()

    if not chave or not remetente:
        print(f"\n[E-MAIL NAO ENVIADO: configure BREVO_API_KEY e EMAIL_REMETENTE]\nPara: {para}\nAssunto: {assunto}\n{html}\n")
        return

    corpo = {
        "sender": {"name": "LER – Livros, Estrelas e Reinos", "email": remetente},
        "to": [{"email": para, "name": nome}],
        "subject": assunto,
        "htmlContent": html,
    }
    pedido = urllib.request.Request(
        URL_BREVO,
        data=json.dumps(corpo).encode(),
        headers={"api-key": chave, "content-type": "application/json", "accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(pedido, timeout=15) as resposta:
            print(f"[E-MAIL] enviado para {para} (status {resposta.status})")
    except urllib.error.HTTPError as erro:
        print(f"[E-MAIL] o Brevo recusou ({erro.code}): {erro.read().decode(errors='replace')}")
    except Exception as erro:
        print(f"[E-MAIL] falha ao enviar: {erro}")
