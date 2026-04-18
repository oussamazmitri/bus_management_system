from db import db

class PassageStation(db.Model):
    __tablename__ = "passage_stations"

    id_passage = db.Column(db.Integer, primary_key=True)
    id_ligne_station = db.Column(db.Integer, db.ForeignKey("ligne_stations.id_ligne_station"))
    id_vehicule = db.Column(db.Integer, db.ForeignKey("vehicules.id_vehicule"))
    date_heure = db.Column(db.DateTime)

    stats = db.relationship("StatsStation", backref="passage", uselist=False)