from flask_mail import Message
from db import mail

import os

def send_email(to, username, password):
    msg = Message(
        subject="Vos identifiants",
        sender="srtb20455@gmail.com", 
        recipients=[to]
    )

    msg.body = f"""
Bonjour,

Voici vos identifiants :

Username: {username}
Mot de passe: {password}

Cordialement.
"""

    mail.send(msg)