from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from services.utils import get_measure
from db.database import execute_fetchall, execute_fetchone
from datetime import datetime

stats_bp = Blueprint("/stats", __name__)

@stats_bp.route("/get_sum_passengers_per_ligne_station", methods = ['GET'])
@jwt_required()
def get_sum_passengers_per_ligne_station():
    return get_measure()

@stats_bp.route("/dashboard_summary", methods = ['GET'])
@jwt_required()
def dashboard_summary():
    date_str = request.args.get("date")
    date_filter = None
    
    if date_str and date_str.lower() != 'all':
        try:
            date_filter = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "invalid date format"}), 400

    where_clause = "WHERE DATE(ps.date_heure) = %s" if date_filter else ""
    params = (date_filter,) if date_filter else ()

    try:
        
        q_totals = f"""SELECT SUM(ss.nb_montants), SUM(ss.nb_billets)
                      FROM stats_stations ss
                      JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                      {where_clause}"""
        totals = execute_fetchone(q_totals, params)
        total_passengers = int(totals[0]) if totals and totals[0] else 0
        total_tickets = int(totals[1]) if totals and totals[1] else 0

    
        q_lignes = f"""SELECT l.id_ligne, l.libelle_ligne, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                      FROM stats_stations ss
                      JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                      JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                      JOIN lignes l ON ls.id_ligne = l.id_ligne
                      {where_clause}
                      GROUP BY l.id_ligne, l.libelle_ligne
                      ORDER BY l.id_ligne"""
        lignes_data = execute_fetchall(q_lignes, params)
        
        
        q_stations = f"""SELECT st.id_station, st.libelle_station, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                        FROM stats_stations ss
                        JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                        JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                        JOIN stations st ON ls.id_station = st.id_station
                        {where_clause}
                        GROUP BY st.id_station, st.libelle_station
                        ORDER BY st.id_station"""
        stations_data = execute_fetchall(q_stations, params)

        
        q_ls = f"""SELECT l.id_ligne, st.id_station, l.libelle_ligne, st.libelle_station, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                  FROM stats_stations ss
                  JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                  JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                  JOIN lignes l ON ls.id_ligne = l.id_ligne
                  JOIN stations st ON ls.id_station = st.id_station
                  {where_clause}
                  GROUP BY ls.id, l.id_ligne, st.id_station, l.libelle_ligne, st.libelle_station
                  ORDER BY l.id_ligne, st.id_station"""
        ls_data = execute_fetchall(q_ls, params)

        return jsonify({
            "total_passengers": total_passengers,
            "total_tickets": total_tickets,
            "lignes": [{"id": r[0], "name": r[1], "passagers": int(r[2] or 0), "billets": int(r[3] or 0)} for r in lignes_data],
            "stations": [{"id": r[0], "name": r[1], "passagers": int(r[2] or 0), "billets": int(r[3] or 0)} for r in stations_data],
            "ligne_stations": [{"id_ligne": r[0], "id_station": r[1], "ligne": r[2], "station": r[3], "name": f"{r[2]} - {r[3]}", "passagers": int(r[4] or 0), "billets": int(r[5] or 0)} for r in ls_data]
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500