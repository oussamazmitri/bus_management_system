from db import db

class StatsStation(db.Model):
    __tablename__ = "stats_stations"

    id_stat = db.Column(db.Integer, primary_key=True)
    id_passage = db.Column(db.Integer, db.ForeignKey("passage_stations.id_passage"))

    nb_montants = db.Column(db.Integer)
    nb_descendants = db.Column(db.Integer)

    nb_billets_tarif_complet = db.Column(db.Integer)
    nb_billets_abonnement = db.Column(db.Integer)
    nb_billets_gratuit_agent = db.Column(db.Integer)
    nb_billets_gratuit_autre = db.Column(db.Integer)