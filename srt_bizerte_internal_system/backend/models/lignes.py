from . import db

class Ligne(db.Model):
    __tablename__ = "lignes"

    id_ligne = db.Column(db.Integer, primary_key=True)
    libelle_ligne = db.Column(db.Varchar(100))
    id_agence = db.Column(db.Integer, db.ForeignKey("agences.id_agence"))
    status = db.Column(db.enum('actif', 'inactif'))

    ligne_stations = db.relationship("LigneStation", backref="ligne", lazy=True)