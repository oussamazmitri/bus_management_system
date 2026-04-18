from db import db

class Vehicule(db.Model):
    __tablename__ = "vehicules"

    id_vehicule = db.Column(db.Integer, primary_key = True)
    matricule_vehicule = db.Column(db.String(20))
    type_vehicule = db.Column(db.String(50))
    modele_vehicule = db.Column(db.String(50))
    etat = db.Column(db.Enum('fonctionnel', 'panne','en_maitenance','hors_service','en_attente'))

    passages = db.relationship("PassageStation", backref="vehicule", lazy=True)