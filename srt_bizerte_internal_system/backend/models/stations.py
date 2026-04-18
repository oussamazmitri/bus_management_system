from db import db

class Station(db.Model):
    __tablename__ = "stations"

    id_station = db.Column(db.Integer, primary_key=True)
    libelle_station = db.Column(db.String(100))
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    status = db.Column(db.Enum('actif', 'inactif'))

    ligne_stations = db.relationship("LigneStation", backref="station", lazy=True)