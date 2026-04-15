from db.database import execute_fetchall, execute_modifi, execute_fetchone
from flask import Blueprint, request, jsonify
from services.utils import role_required
from flask_jwt_extended import jwt_required

gest_ligne_bp = Blueprint('gest_ligne', __name__)

@gest_ligne_bp.route('/get_ligne', methods = ['GET'])
@jwt_required()
def get_lignes():
    query = "SELECT id_ligne, libelle_ligne, id_agence, status FROM lignes"
    lignes_rows = execute_fetchall(query)
    lignes = []
    for ligne in lignes_rows:
        lignes.append({"ligne_ID":ligne[0],
                      "Name": ligne[1],
                      "Agence_ID":ligne[2],
                      "status":ligne[3]})
    return jsonify(lignes)

@gest_ligne_bp.route('/ajouter_ligne', methods = ['POST'])
@jwt_required()
@role_required("responsable")
def ajouter_ligne():
    data = request.json
    libelle = data.get('libelle')
    id_agence = data.get('id_agence')
    query = "SELECT id_ligne from lignes WHERE libelle_ligne = %s AND id_agence=%s" 
    params = (libelle, id_agence)
    is_exist = execute_fetchone(query, params = params)
    if is_exist:
        return jsonify({"erreur":"ligne deja existe"}),400
    try:
        query = "INSERT INTO lignes (libelle_ligne, id_agence) VALUES (%s, %s)"
        execute_modifi(query, params)
        return jsonify({"Succès": "Ligne ajoutée avec ID"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})
    
@gest_ligne_bp.route('/modifier_ligne/<int:id_ligne>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def modifier_ligne(id_ligne):
    data = request.json
    new_libelle = data.get('new_libelle')
    new_id_agence = data.get('new_id_agence')
    if not new_libelle and new_id_agence is None:
         return jsonify({"Champs manquants": "Veuillez remplir tous les champs"}),400
    query = "SELECT libelle_ligne, id_agence FROM lignes WHERE id_ligne = %s"
    params = (id_ligne,)
    is_exist = execute_fetchone(query, params = params)
    if not is_exist:
         return jsonify({'erreur':'ligne non trouvé'}), 404
    if new_id_agence is not None:
        try :
            new_id_agence = int(new_id_agence)
        except ValueError:
            return jsonify({"erreur":"id_agence must be a number"}),400
    if new_libelle and not new_id_agence:
        query = "UPDATE lignes SET libelle_ligne=%s WHERE id_ligne=%s"
        params = (new_libelle, id_ligne)
        try:
            execute_modifi(query, params = params)
            return jsonify({"message":"Libellé modifié avec succès"}) ,200
        except:
            return jsonify({"erreur":"Modification impossible en raison d'un problème"})
    
    if new_id_agence and new_libelle:
        query = "UPDATE lignes SET libelle_ligne=%s, id_agence=%s WHERE id_ligne=%s"
        params = (new_libelle, new_id_agence, id_ligne)
        try:
            execute_modifi(query, params = params)
            return jsonify({"message":"libelle_ligne and id agence changed successfully"}) ,200
        except:
             return jsonify({"erreur":"Modification impossible en raison d'un problème"}),400
    if new_id_agence and not new_libelle:
        query = "UPDATE lignes SET id_agence=%s WHERE id_ligne=%s"
        params = (new_id_agence, id_ligne)
        try:
            execute_modifi(query, params = params)
            return jsonify({"message":"ID agence modifiés avec succès"}),200
        except:
            return jsonify({"erreur":"Modification impossible en raison d'un problème"}), 400

@gest_ligne_bp.route('/archive_ligne/<int:id_ligne>', methods = ['PUT'])
@jwt_required()
@role_required("responsable")
def archive_bus(id_ligne):
    status = request.json.get("status")
    if status not in ("active", "inactive"):
        return jsonify({"error": "unvalide status used!"}), 400
    query = "SELECT id_ligne,status FROM lignes WHERE id_ligne = %s"
    params = (id_ligne,)
    is_exist = execute_fetchone(query, params=params)
    if not is_exist:
        return jsonify({"erreur": "ligne non trouvée"}),404
    if is_exist[1] == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try: 
        query = "UPDATE lignes SET status = %s WHERE id_ligne=%s" 
        params = (status, id_ligne)
        execute_modifi(query, params = params)
        return jsonify ({"Succès": "ligne archived"}), 200
    except Exception as e:
        return jsonify({"Erreur DB", str(e)})

@gest_ligne_bp.route('/supprimer_ligne/<int:id_ligne>', methods = ['DELETE'])  
@jwt_required()
@role_required("responsable")            
def supprimer_ligne(id_ligne):
    query = "SELECT new_libelle, id_agence FROM lignes WHERE id_ligne = %s"
    params = (id_ligne,)
    is_exist = execute_fetchone(query, params = params)
    if not is_exist:
         return jsonify({'erreur':'ligne non trouvé'}), 404
    query = "SELECT id_ligne FROM ligne_stations AS ls" \
    "JOIN passage_stations AS ps" \
    "ON ls.id = ps.id_ligne_station" \
    " WHERE id_lignes = %s"
    is_used = execute_fetchone(query, params = params)
    if is_used:
        return jsonify({'erreur':'ligne is associated in passage stations'}), 400
    query = "DELETE FROM lignes WHERE id_ligne=%s"
    params = (id_ligne,)
    try:
        execute_modifi(query, params = params)
        return jsonify({"Succès":"Ligne supprimée !"}), 200

    except Exception as e:
        return jsonify({"Erreur DB": str(e)})