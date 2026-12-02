from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from datetime import datetime
from sqlalchemy import func, select
from db import db
from models.passage_stations import PassageStation
from models.ligne_stations import LigneStation
from models.stats_stations import StatsStation
from models.lignes import Ligne
from models.stations import Station

stats_bp = Blueprint("/stats", __name__)

@stats_bp.route("/dashboard_summary", methods=['GET'])
@jwt_required()
def dashboard_summary():
    date_str = request.args.get("date")
    date_filter = None

    if date_str and date_str.lower() != 'all':
        try:
            date_filter = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "invalid date format"}), 400

    try:
        q_totals = (
            select(
                func.sum(StatsStation.nb_montants),
                (
            func.sum(StatsStation.nb_billets_tarif_complet) +
            func.sum(StatsStation.nb_billets_abonnement) +
            func.sum(StatsStation.nb_billets_gratuit_agent) +
            func.sum(StatsStation.nb_billets_gratuit_autre)
        ).label("total_billets"),
            )
            .join(PassageStation, PassageStation.id_passage == StatsStation.id_passage)
        )
        if date_filter:
            q_totals = q_totals.where(func.date(PassageStation.date_heure) == date_filter)

        totals = db.session.execute(q_totals).fetchone()
        total_passengers = int(totals[0]) if totals and totals[0] else 0
        total_tickets    = int(totals[1]) if totals and totals[1] else 0

        q_lignes = (
            select(
                Ligne.id_ligne,
                Ligne.libelle_ligne,
                func.sum(StatsStation.nb_montants).label("total_pass"),
                (
            func.sum(StatsStation.nb_billets_tarif_complet) +
            func.sum(StatsStation.nb_billets_abonnement) +
            func.sum(StatsStation.nb_billets_gratuit_agent) +
            func.sum(StatsStation.nb_billets_gratuit_autre)
        ).label("total_billets"),
            )
            .join(PassageStation, PassageStation.id_passage == StatsStation.id_passage)
            .join(LigneStation,   LigneStation.id_ligne_station == PassageStation.id_ligne_station)
            .join(Ligne,          Ligne.id_ligne == LigneStation.id_ligne)
        )
        if date_filter:
            q_lignes = q_lignes.where(func.date(PassageStation.date_heure) == date_filter)
        q_lignes = q_lignes.group_by(Ligne.id_ligne, Ligne.libelle_ligne).order_by(Ligne.id_ligne)
        lignes_data = db.session.execute(q_lignes).fetchall()


        q_stations = (
            select(
                Station.id_station,
                Station.libelle_station,
                func.sum(StatsStation.nb_montants).label("total_pass"),
                (
            func.sum(StatsStation.nb_billets_tarif_complet) +
            func.sum(StatsStation.nb_billets_abonnement) +
            func.sum(StatsStation.nb_billets_gratuit_agent) +
            func.sum(StatsStation.nb_billets_gratuit_autre)
        ).label("total_billets"),
            )
            .join(PassageStation, PassageStation.id_passage == StatsStation.id_passage)
            .join(LigneStation,   LigneStation.id_ligne_station == PassageStation.id_ligne_station)
            .join(Station,        Station.id_station == LigneStation.id_station)
        )
        if date_filter:
            q_stations = q_stations.where(func.date(PassageStation.date_heure) == date_filter)
        q_stations = q_stations.group_by(Station.id_station, Station.libelle_station).order_by(Station.id_station)
        stations_data = db.session.execute(q_stations).fetchall()


        q_ls = (
    select(
        Ligne.id_ligne,
        Station.id_station,
        Ligne.libelle_ligne,
        Station.libelle_station,

        func.sum(StatsStation.nb_montants).label("total_pass"),

        (
            func.sum(StatsStation.nb_billets_tarif_complet) +
            func.sum(StatsStation.nb_billets_abonnement) +
            func.sum(StatsStation.nb_billets_gratuit_agent) +
            func.sum(StatsStation.nb_billets_gratuit_autre)
        ).label("total_billets"),

    )
    .join(PassageStation, PassageStation.id_passage == StatsStation.id_passage)
    .join(LigneStation,   LigneStation.id_ligne_station == PassageStation.id_ligne_station)
    .join(Ligne,          Ligne.id_ligne == LigneStation.id_ligne)
    .join(Station,        Station.id_station == LigneStation.id_station)
)

        if date_filter:
            q_ls = q_ls.where(func.date(PassageStation.date_heure) == date_filter)
        q_ls = (
            q_ls
            .group_by(LigneStation.id_ligne_station, Ligne.id_ligne, Station.id_station, Ligne.libelle_ligne, Station.libelle_station)
            .order_by(Ligne.id_ligne, Station.id_station)
        )
        ls_data = db.session.execute(q_ls).fetchall()

        return jsonify({
            "total_passengers": total_passengers,
            "total_tickets":    total_tickets,
            "lignes": [
                {"id": r.id_ligne, "name": r.libelle_ligne, "passagers": int(r.total_pass or 0), "billets": int(r.total_billets or 0)}
                for r in lignes_data
            ],
            "stations": [
                {"id": r.id_station, "name": r.libelle_station, "passagers": int(r.total_pass or 0), "billets": int(r.total_billets or 0)}
                for r in stations_data
            ],
            "ligne_stations": [
                {
                    "id_ligne":   r.id_ligne,
                    "id_station": r.id_station,
                    "ligne":      r.libelle_ligne,
                    "station":    r.libelle_station,
                    "name":       f"{r.libelle_ligne} - {r.libelle_station}",
                    "passagers":  int(r.total_pass or 0),
                    "billets":    int(r.total_billets or 0),
                }
                for r in ls_data
            ],
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500