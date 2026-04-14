from db.database import execute_fetchall,execute_fetchone, execute_modifi
from flask_jwt_extended import jwt_required
from services.utils import role_required
from flask import request, jsonify, Blueprint

gest_bus_bp = Blueprint("gest_bus", __name__)

@gest_bus_bp.route('/get_bus', methods = ['GET'])
@jwt_required()
def get_bus():
    try:
        query = "SELECT matricule_vehicule, type_vehicule, modele_vehicule, status FROM vehicules"
        rows = execute_fetchall(query)
        buses = []
        for r in rows:
            buses.append({"matricule":r[0],
                          "type":r[1],
                          "model":r[2],
                          "status":r[3]})
        return jsonify(buses)
    except Exception as e:
            return jsonify({"Erreur DB": str(e)})

@gest_bus_bp.route('/ajouter_bus', methods = ['POST'])
@jwt_required()
@role_required("responsable")
def ajouter_bus():
    data = request.json
    matricule = data.get('matricule')
    type_bus = data.get("type_bus")
    modele = data.get("modele")
    if matricule and type_bus and modele:
        query = "SELECT matricule_vehicule FROM vehicules WHERE matricule_vehicule = %s"
        is_exist = execute_fetchone(query, params = (matricule, ))
        if is_exist:
            return jsonify({"erreur":"bus deja existe"}), 400
        try:
            query = "INSERT INTO vehicules (matricule_vehicule, type_vehicule, modele_vehicule) VALUES (%s,%s,%s)"
            params = (matricule, type_bus, modele)
            execute_modifi(query, params)
            return jsonify({"Succès": "Bus ajouté !"}), 200
        except Exception as e:
            return jsonify({"Erreur DB": str(e)})
    else:
        return jsonify({"erreur":"remplir tous les champs pour ajouter un nouveau bus"})

@gest_bus_bp.route('/modifier_bus/<string:matricule>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def modifier_bus(matricule):
    data = request.json
    new_type = data.get("new_type")
    new_modele = data.get("new_modele")
    if not new_type and not new_modele:
        return jsonify({"Champs manquants": "Veuillez remplir tous les champs"})
    query = "SELECT matricule_vehicule FROM vehicules WHERE matricule_vehicule = %s"
    params = (matricule,)
    is_exist = execute_fetchone(query, params)
    if not is_exist:
        return jsonify({"erreur": "bus non trouvé"}),404
    if new_type and new_modele:
        try:
            query = "UPDATE vehicules SET type_vehicule=%s, modele_vehicule=%s WHERE matricule_vehicule=%s"
            params = (new_type, new_modele, matricule)
            execute_modifi(query, params = params)
            return jsonify ({"Succès": "Bus modifié !"}), 200
        except Exception as e:
            return jsonify ({"Erreur DB": str(e)})
    if new_type and not new_modele:
        try: 
            query = "UPDATE vehicules SET type_vehicule=%s WHERE matricule_vehicule=%s"
            params = (new_type, matricule)
            execute_modifi(query, params = params)
            return jsonify ({"Succès": "Bus modifié !"}), 200
        except Exception as e:
            return jsonify ({"Erreur DB": str(e)})
    if new_modele and not new_type:
        try:
            query = "UPDATE vehicules SET modele_vehicule=%s WHERE matricule_vehicule=%s"
            params = (new_modele, matricule)
            execute_modifi(query, params = params)
            return jsonify ({"Succès": "Bus modifié !"}), 200
        except Exception as e:
            return jsonify ({"Erreur DB": str(e)})

@gest_bus_bp.route('/archive_bus/<string:matricule>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def archive_bus(matricule):
    status = request.json.get("status")
    if status not in ("active", "inactive"):
        return jsonify({"error": "unvalide status used!"}), 400
    query = "SELECT matricule_vehicule,status FROM vehicules WHERE matricule_vehicule = %s"
    params = (matricule,)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "bus non trouvé"}),404
    if is_exist[1] == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try: 
        query = "UPDATE vehicules SET status = %s WHERE matricule_vehicule=%s" 
        params = (status, matricule)
        execute_modifi(query, params = params)
        return jsonify ({"Succès": "Bus archived"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})

@gest_bus_bp.route('/supprimer_bus/<string:matricule>', methods = ['DELETE'])
@jwt_required()
@role_required("responsable")
def supprimer_bus(matricule):
    query = "SELECT matricule_vehicule FROM vehicules WHERE matricule_vehicule = %s"
    params = (matricule,)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "bus non trouvé"}),404
    query = "SELECT id_vehicule FROM passage_stations WHERE matricule_vehicule = %s"
    is_used = execute_fetchone(query, params=params)
    if is_used:
        return jsonify({"erreur": "bus associated with a value in passage_stations"}),400
    try: 
        query = "DELETE FROM vehicules WHERE matricule_vehicule=%s" 
        params = (matricule,)
        execute_modifi(query, params = params)
        return jsonify ({"Succès": "Bus supprimé !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})