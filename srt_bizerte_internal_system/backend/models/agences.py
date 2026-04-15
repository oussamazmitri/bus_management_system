from . import db

class Agence(db.Model):
    __tablename__ = "agences"

    id_agence = db.Column(db.Integer, primary_key=True)
    libelle_agence = db.Column(db.Varchar(100), nullable=False)

    lignes = db.relationship("Ligne", backref="agence", lazy=True)