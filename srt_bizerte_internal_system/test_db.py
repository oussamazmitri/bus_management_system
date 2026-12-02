import sys
sys.path.append('backend')
from db.database import execute_fetchall, execute_fetchone

try:
    print("Testing q_totals...")
    q_totals = """SELECT SUM(ss.nb_montants), SUM(ss.nb_billets)
                  FROM stats_stations ss
                  JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                  """
    totals = execute_fetchone(q_totals, ())
    print("Totals:", totals)
    
    print("Testing q_lignes...")
    q_lignes = """SELECT l.id_ligne, l.libelle_ligne, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                  FROM stats_stations ss
                  JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                  JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                  JOIN lignes l ON ls.id_ligne = l.id_ligne
                  GROUP BY l.id_ligne, l.libelle_ligne
                  ORDER BY l.id_ligne"""
    lignes_data = execute_fetchall(q_lignes, ())
    print("Lignes:", len(lignes_data) if lignes_data else 0)

    print("Testing q_stations...")
    q_stations = """SELECT st.id_station, st.libelle_station, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                    FROM stats_stations ss
                    JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                    JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                    JOIN stations st ON ls.id_station = st.id_station
                    GROUP BY st.id_station, st.libelle_station
                    ORDER BY st.id_station"""
    stations_data = execute_fetchall(q_stations, ())
    print("Stations:", len(stations_data) if stations_data else 0)

    print("Testing q_ls...")
    q_ls = """SELECT l.id_ligne, st.id_station, l.libelle_ligne, st.libelle_station, SUM(ss.nb_montants) as total_pass, SUM(ss.nb_billets) as total_billets
                  FROM stats_stations ss
                  JOIN passage_stations ps ON ps.id_passage = ss.id_passage
                  JOIN ligne_stations ls ON ps.id_ligne_station = ls.id
                  JOIN lignes l ON ls.id_ligne = l.id_ligne
                  JOIN stations st ON ls.id_station = st.id_station
                  GROUP BY ls.id, l.id_ligne, st.id_station, l.libelle_ligne, st.libelle_station
                  ORDER BY l.id_ligne, st.id_station"""
    ls_data = execute_fetchall(q_ls, ())
    print("Ligne_Stations:", len(ls_data) if ls_data else 0)

    print("SQL SUCCESS!")
except Exception as e:
    print("SQL ERROR:", e)
