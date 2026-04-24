from db import db

class Agence(db.Model):
    __tablename__ = "agences"

    id_agence = db.Column(db.Integer, primary_key=True)
    libelle_agence = db.Column(db.String(100), nullable=False)
    status = db.Column(db.Enum('actif','inactif'))
    

    lignes = db.relationship("Ligne", backref="agence", lazy=True)