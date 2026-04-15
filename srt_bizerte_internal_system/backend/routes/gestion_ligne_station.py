from flask import request, jsonify, Blueprint
from flask_jwt_extended import jwt_required
from services.utils import role_required
from db.database import execute_fetchall, execute_fetchone, execute_modifi

gest_ligne_station_bp = Blueprint("/gest_ligne_station", __name__)

@gest_ligne_station_bp.route('/get_ligne_station', methods = ['GET'])
@jwt_required()
def get_stations():
    try:
        query = """
            SELECT  ls.id, l.libelle_ligne, s.libelle_station, ls.ordre, ls.status
            FROM stations s
            JOIN ligne_station AS ls
            ON s.id_station = ls.id_station
            JOIN ligns AS l
            ON l.id_ligne = ls.id_ligne
            """
        rows = execute_fetchall(query)
        ligne_stations = []
        for r in rows:
            ligne_stations.append({"ligne_station_id":r[0],
                             "libelle_ligne": r[1],
                             "libelle_station":r[2],
                             "ordre":r[3],
                             "status":r[4]
                             })
        return jsonify(ligne_stations)
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})
    
@gest_ligne_station_bp.route('/ajouter_station_into_ligne', methods = ['POST'])
@jwt_required()
@role_required("responsable")
def ajouter_station_into_ligne():
    data = request.json
    id_station = data.get('id_station')
    id_ligne = data.get('id_ligne')
    ordre = data.get("ordre")
    direction = data.get("direction")
    if not id_station  and not id_ligne and not ordre:
        return jsonify({"erreur":"Informations manquantes"}),400
    try:
        query = "SELECT id_ligne, libelle_ligne FROM lignes WHERE id_ligne = %s"
        params = (id_ligne,)
        ligne = execute_fetchone(query, params = params)
        if not ligne:
            return jsonify({"erreur": "ligne non trouvé"}) ,404
        query = "SELECT id_station FROM stations WHERE id_station =%s "
        params = (id_station,)
        station = execute_fetchone(query, params = params)
        if not station:
            return jsonify({"erreur": "station non trouvé"}) ,404
        
        query = "SELECT MAX(ordre) FROM ligne_stations WHERE id_ligne=%s"
        params = (id_ligne,)
        max_ordre = execute_fetchone(query, params = params)
        if ordre:
            if ordre > max_ordre+1:
                return jsonify({"error":"missing inbetween stations"}),400
            elif max_ordre:
                max_ordre = max_ordre[0]
                if ordre == max_ordre+1:
                    execute_modifi("INSERT INTO ligne_stations (id_ligne, id_station, ordre) VALUES (%s,%s,%s)", 
                        params = (id_ligne, id_station, ordre))
                elif ordre <= max_ordre:
                    for i in range(ordre+1,int(max_ordre)+1,1):
                        query = "UPDATE ligne_stations SET ordre = ordre + 1  WHERE id_ligne != %s AND ordre = %s and id_station = %s"
                        params = (id_ligne, i, id_station)
                else:
                    return jsonify ({"erreur": " erreur invalide"}), 400
            else :
                ordre = 1
                execute_modifi("INSERT INTO ligne_stations (id_ligne, id_station, ordre) VALUES (%s,%s,%s)", 
                               params = (id_ligne, id_station, ordre))
        return jsonify ({"Succès": "Station ajoutée avec succés"}) ,200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})
    
@gest_ligne_station_bp.route('/modifier_ligne_station/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def modifier_ligne_station(id_station,id_ligne):
    data = request.json
    new_ordre = data.get("new_ordre")
    if not new_ordre :
        return jsonify({"erreur":"Veuillez saisir au moins une valeur à modifier"}),400
    try:
        query = "SELECT ordre FROM ligne_stations WHERE id_station = %s and id_ligne = %s"
        params = (id_station,id_ligne)
        is_exist = execute_fetchone(query, params = params)
        if is_exist:
            return jsonify({"erreur":"association non trouvée"}),404
        if is_exist[0]==new_ordre:
            return jsonify({"error":"update faild due to existing value with the same info"}), 400
        execute_modifi("UPDATE stations " \
        "SET ordre = CASE " \
        "WHEN ordre = %s THEN %s" \
        "WHEN ordre = %s THEN %s " \
        "ELSE ordre"\
        "END" \
        "WHERE id_ligne = %s AND ordre IN(%s,%s)",
        params = (is_exist[0], new_ordre, new_ordre, is_exist[0],id_ligne,is_exist[0],new_ordre))
        return jsonify({"Succès": "Station modifiée !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})

@gest_ligne_station_bp.route('/archive_ligne_station_/<int:id_station>/<int:id_ligne>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def archive_station_for_spec_ligne(id_station, id_ligne, ordre): 
    status = request.json.get("status")
    if status not in ("active", "inactive"):
        return jsonify({"error": "unvalide status used!"}), 400
    query = """SELECT id_ligne, id_station, status FROM ligne_stations " \
    "WHERE id_station = %s AND id_ligne = %s AND ordre = %s """
    params = (id_ligne, id_station, ordre)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "ligne_station non trouvée"}),404
    if is_exist[2] == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try:
        query = "UPDATE ligne_stations SET status = %s " \
        "WHERE id_ligne = %s AND id_station=%s  " 
        params = (status,id_ligne, id_station)
        execute_modifi(query, params = params)
        query = """ UPDATE ligne_stations AS ls1 
        JOIN (SELECT ordre FROM ligne_stations 
        WHERE id_ligne = %s AND id_station = %s) AS ls2 
        SET ls1.ordre = ls1.ordre - 1 
        WHERE ls1.ordre > ls2.ordre AND ls1.status != "inactive" 
        AND ls1.id_ligne = %s AND ls1.id_station != %s
        """
        params = (id_ligne, id_station, id_ligne, id_station)
        try:
            execute_modifi(query, params = params)
        except:
            return jsonify({"error":"something went wrong while updating orders in ligne_stations please update it manually"}),400
        return jsonify ({"Succès": "station archived"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})

@gest_ligne_station_bp.route('/supprimer_association/<int:id_station>/<int:id_ligne>', methods = ['DELETE'])
@jwt_required()
@role_required("responsable")
def supprimer_association(id_station, id_ligne):
    query = "SELECT id_station FROM ligne_stations WHERE id_station = %s AND id_ligne = %s"
    is_exists = execute_fetchone(query, params = (id_station,id_ligne))
    if not is_exists:
        return jsonify({"erreur":"ligne_Station non trouvée"}), 404
    query = """SELECT id_station FROM ligne_station as ls
    JOIN passage_stations as ps
    ON ls.id = ps.id_ligne_station
    WHERE ls.id_station = %s AND ls.id_ligne = %s
    """
    is_used = execute_fetchone(query, params = (id_station, id_ligne))
    if is_used:
        return jsonify({"error":"this ligne_station is associated with a value in passage_station"}),400
    try:
        query = """UPDATE ligne_stations AS ls1
        JOIN (SELECT id_station,id_ligne, ordre FROM ligne_stations AS ls2 
        WHERE id_station = %s AND id_ligne =%s)
        ON ls1.id = ls2.id
        SET ordre = ordre -1
        WHERE ls1.ordre > ls2.ordre AND ls1.status != "inactive" """
        execute_modifi(query, params = (id_station,id_ligne))
        execute_modifi("DELETE FROM ligne_station WHERE id_station=%s AND id_ligne = %s", (id_station,id_ligne))
        return jsonify({"Succès": "Station supprimée !"}),200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})