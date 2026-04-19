from flask import request, jsonify, Blueprint
from flask_jwt_extended import jwt_required
from services.utils import role_required
from db import db
from models.stations import Station
from models.ligne_stations import LigneStation
from models.passage_stations import PassageStation

gest_station_bp = Blueprint("/gest_station", __name__)

@gest_station_bp.route('/get_station', methods = ['GET'])
@jwt_required()
def get_stations():
    try:
       
        rows = Station.query.all()
        
        stations = [{"station_id":r.id_station,
                            "libelle_station": r.libelle_station,
                            "latitude":r.latitude,
                            "logitude":r.longitude,
                            "status":r.status
                            } for r in rows]
        return jsonify(stations), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400

@gest_station_bp.route('/ajouter_station', methods = ['POST'])
@jwt_required()
@role_required("responsable", "admin")
def ajouter_station():
    data = request.json
    libelle = data.get("Libellé_station")
    latitude = data.get("Latitude")
    longitude = data.get("Longitude")
    if not libelle  and not latitude and not longitude:
        return jsonify({"erreur":"Informations manquantes"}),400
    try:
        station = Station.query.filter_by(libelle_station = libelle,
                                          latitude = latitude,
                                          longitude = longitude).first()
        if station:
            return jsonify({"erreur": "station already exists"}) ,409
        new_station = Station(libelle_station = libelle,
                              latitude = latitude,
                              longitude = longitude)
        db.session.add(new_station)
        db.session.commit()
        return jsonify ({"Succès": "Station ajoutée avec succés"}) ,200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400
    
@gest_station_bp.route('/modifier_station/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def modifier_station(id_station):
    data = request.json
    new_libelle = data.get("Libellé")
    new_lat = data.get("Latitude")
    new_long = data.get("Longitude")
    
    if not new_libelle and not new_lat and not new_long:
        return jsonify({"erreur":"Veuillez saisir au moins une valeur à modifier"}), 400
    try:
        station = Station.query.get(id_station)
        if not station:
            return jsonify({"erreur":"station non trouvée"}),404
        sim_station = Station.query.filter_by(
            libelle_station = new_libelle,  latitude = new_lat, longitude = new_long
        ).first()
        if sim_station:
            if sim_station.status == 'inactif':
                return jsonify({"error":"station found but archived"}),409
            return jsonify({"error":"station with the same values is found"}), 400
        if new_libelle:
            station.libelle_station = new_libelle
        if new_lat:
            station.latitude = new_lat
        if new_long:
            station.longitude = new_long

        db.session.commit()
        return jsonify({"Succès": "Station modifiée !"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400

@gest_station_bp.route('/archive_station/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def archive_station(id_station):
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"error": "unvalide status used!"}), 400
    try:
        station = Station.query.get(id_station)
        if not station:
            return jsonify({"erreur": "station non trouvée"}),404
        if station.status == status:
            return jsonify({"error":f"the status is already {status}"}), 400
        station.status = status
        db.session.commit()
        return jsonify ({"Succès": "station archived"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400

@gest_station_bp.route('/supprimer_station/<int:id_station>', methods = ['DELETE'])
@jwt_required()
@role_required("responsable", "admin")
def supprimer_station(id_station):
    try:
        station = Station.query.get(id_station)
        if not station:
            return jsonify({"erreur": "station non trouvée"}),404
        is_used = PassageStation.query.join(
                LigneStation,LigneStation.id_ligne_station == PassageStation.id_ligne_station
                ).filter(
                    LigneStation.id_station == id_station).first()
        if is_used:
            return jsonify({'erreur':'ligne is associated in passage stations'}), 400
        db.session.delete(id_station)
        db.session.commit()
        
        return jsonify({"Succès": "Station supprimée !"}),200
    except Exception as e:
        return jsonify({"Erreur": str(e)})