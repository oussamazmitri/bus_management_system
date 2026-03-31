from flask import request, jsonify, Blueprint
from flask_jwt_extended import jwt_required
from services.utils import role_required
from db.database import execute_fetchall, execute_fetchone, execute_modifi

gest_station_bp = Blueprint("/gest_station", __name__)

@gest_station_bp.route('/get_station', methods = ['GET'])
@jwt_required()
def get_stations():
    try:
        query = """
            SELECT s.id_station, s.libelle_station, s.latitude, s.longitude,
                        l.libelle_ligne, ls.ordre, ls.direction
                FROM stations s
                LEFT JOIN ligne_stations ls ON s.id_station = ls.id_station
                LEFT JOIN lignes l ON ls.id_ligne = l.id_ligne
                ORDER BY l.libelle_ligne, ls.ordre, ls.direction
            """
        rows = execute_fetchall(query)
        stations = []
        for r in rows:
            stations.append({"station_id":r[0],
                             "libellle_station": r[1],
                             "latitude":r[2],
                             "logitude":r[3],
                             "libelle_ligne":r[4],
                             'ordre':r[5],
                             "direction":r[6]})
        return jsonify(stations)
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})
    
@gest_station_bp.route('/ajouter_station_into_ligne', methods = ['POST'])
@jwt_required()
@role_required("responsable")
def ajouter_station_into_ligne():
    data = request.json
    libelle = data.get("Libellé_station")
    latitude = data.get("Latitude")
    longitude = data.get("Longitude")
    id_ligne = data.get('id_ligne')
    ordre = data.get("ordre")
    direction = data.get("direction")
    if not libelle  and not latitude and not longitude and not id_ligne:
        return jsonify({"erreur":"Informations manquantes"}),400
    try:
        query = "SELECT id_ligne, libelle_ligne FROM lignes WHERE id_ligne = %s"
        params = (id_ligne,)

        ligne = execute_fetchone(query, params = params)
        if not ligne:
            return jsonify({"erreur": "ligne non trouvé"}) ,404
        query = "INSERT INTO stations (libelle_station, latitude, longitude) VALUES (%s,%s,%s)"
        params = (libelle, latitude, longitude)
        id_station = execute_modifi(query, params = params)
        query = "SELECT MAX(ordre) FROM ligne_stations WHERE id_ligne=%s"
        params = (id_ligne,)
        max_ordre = execute_fetchone(query, params = params)
        if ordre:
            if max_ordre:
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

@gest_station_bp.route('/modifier_station/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def modifier_station(id_station):
    data = request.json
    new_libelle = data.get("Libellé")
    new_lat = data.get("Latitude")
    new_long = data.get("Longitude")
    
    if not new_libelle and not new_lat and not new_long:
        return jsonify({"erreur":"Veuillez saisir au moins une valeur à modifier"})
    try:
        query = "SELECT libelle_station, latitude, longitude FROM stations WHERE id_station = %s"
        params = (id_station,)
        row = execute_fetchone(query, params = params)
        if row:
            if not new_libelle :
                new_libelle = row[0]
            if not new_lat:
                new_lat = row[1]
            if not new_long:
                new_long = row[2]
        else:
            return jsonify({"erreur":"station non trouvée"}),404
        query = "SELECT libelle_station FROM stations WHERE libelle_station = %s AND latitude = %s AND longitude = %s"
        params = (new_libelle,new_lat, new_long)
        is_exist = execute_fetchone(query, params = params)
        if is_exist:
            return jsonify({"message":"update faild due to existing value with the same info"})
        execute_modifi("UPDATE stations SET libelle_station=%s, latitude=%s, longitude=%s WHERE id_station=%s",
                        params = (new_libelle, new_lat, new_long, id_station))
        return jsonify({"Succès": "Station modifiée !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})

@gest_station_bp.route('/archive_station/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def archive_station(id_station):
    status = request.json.get("status")
    if status not in ("active", "inactive"):
        return jsonify({"error": "unvalide status used!"}), 400
    query = "SELECT id_station,status FROM stations WHERE id_station = %s"
    params = (id_station,)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "station non trouvée"}),404
    if is_exist[1] == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try:
        query = "UPDATE stations SET status = %s WHERE id_station=%s" 
        params = (status, id_station)
        execute_modifi(query, params = params)
        query = """ UPDATE ligne_stations AS ls1 SET ordre = ordre -1 
        WHERE ordre  > (SELECT ordre FROM ligne_stations AS ls2 
        WHERE ls1.id_ligne = ls2.id_ligne 
        and ls1.direction = ls2.direction and id_station = %s) """
        try:
            execute_modifi(query, params = (id_station,))
        except:
            return jsonify({"error":"something went wrong while updating orders in ligne_stations please update in manually"}),400
        return jsonify ({"Succès": "station archived"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})
@gest_station_bp.route('/archive_station_for_spec_ligne/<int:id_station>/<int:id_ligne>/<string:direction>/<int:order>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def archive_station_for_spec_ligne(id_station, id_ligne, ordre, direction): 
    status = request.json.get("status")
    if status not in ("active", "inactive"):
        return jsonify({"error": "unvalide status used!"}), 400
    query = """SELECT id_ligne, id_station, status FROM ligne_stations " \
    "WHERE id_station = %s AND id_ligne = %s AND ordre = %s AND direction = %s"""
    params = (id_ligne, id_station, ordre, direction)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "ligne_station non trouvée"}),404
    if is_exist[1] == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try:
        query = "UPDATE ligne_stations SET status = %s " \
        "WHERE id_ligne = %s AND id_station=%s AND direction = %s " 
        params = (status,id_ligne, id_station, direction)
        execute_modifi(query, params = params)
        query = """ UPDATE ligne_stations AS ls1 SET ordre = ordre -1 
        WHERE ordre  > (SELECT ordre FROM ligne_stations AS ls2 
        WHERE ls2.id_ligne = %s
        and ls2.direction = %s and ls2.id_station = %s) AND ls1.status != "inactive"
        AND ls1.id_ligne = %s AND ls1.direction = %s AND ls1.id_station != %s
        """
        params = (id_ligne, direction, id_station, id_ligne, direction, id_station)
        try:
            execute_modifi(query, params = (id_station,))
        except:
            return jsonify({"error":"something went wrong while updating orders in ligne_stations please update in manually"}),400
        return jsonify ({"Succès": "station archived"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})

@gest_station_bp.route('/supprimer_station/<int:id_station>', methods = ['DELETE'])
def supprimer_station(id_station):
    return jsonify({"error":"this endpoint is disabled"}), 403
    query = "SELECT id_station FROM stations WHERE id_station = %s"
    is_exists = execute_fetchone(query, params = (id_station,))
    if not is_exists:
        return jsonify({"erreur":"Station non trouvée"}), 404
    try:
        execute_modifi("DELETE FROM trajet WHERE  station_arrivee = %s", (id_station,))
        execute_modifi("DELETE FROM ligne_station WHERE id_station=%s", (id_station,))
        execute_modifi("DELETE FROM station WHERE id_station=%s", (id_station,)) 
        return jsonify({"Succès": "Station supprimée !"}),200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})