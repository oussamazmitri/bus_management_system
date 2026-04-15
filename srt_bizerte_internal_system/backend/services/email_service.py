from flask_mail import Message
from app import mail

def send_email(to, username, password):
    msg = Message(
        subject="Vos identifiants",
        sender="your_email@gmail.com",  # نفس MAIL_USERNAME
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