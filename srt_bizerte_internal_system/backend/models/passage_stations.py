from . import db

class PassageStation(db.Model):
    __tablename__ = "passage_stations"

    id_passage = db.Column(db.Integer, primary_key=True)
    id_ligne_station = db.Column(db.Integer, db.ForeignKey("ligne_stations.id_ligne_station"))
    id_vehicule = db.Column(db.String(50), db.ForeignKey("vehicules.matricule_vehicule"))
    date_heure = db.Column(db.DateTime)

    stats = db.relationship("StatsStation", backref="passage", uselist=False)