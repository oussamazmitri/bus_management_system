from db import db

class LigneStation(db.Model):
    __tablename__ = "ligne_stations"

    id_ligne_station = db.Column(db.Integer, primary_key=True)
    id_ligne = db.Column(db.Integer, db.ForeignKey("lignes.id_ligne"))
    id_station = db.Column(db.Integer, db.ForeignKey("stations.id_station"))
    ordre = db.Column(db.Integer)
    status = db.Column(db.Enum('actif', 'inactif'), default = 'actif')

    __table_args__ = (db.UniqueConstraint('id_ligne','ordre'),)

    passages = db.relationship("PassageStation", backref="ligne_station", lazy=True)