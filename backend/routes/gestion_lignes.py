from flask import Blueprint, request, jsonify
from services.utils import role_required
from flask_jwt_extended import jwt_required
from db import db
from models.lignes import Ligne
from models.passage_stations import PassageStation
from models.ligne_stations import LigneStation

gest_ligne_bp = Blueprint('gest_ligne', __name__)

@gest_ligne_bp.route('/get_ligne', methods = ['GET'])
@jwt_required()
def get_lignes():
    rows = Ligne.query.all()
    lignes = [{"ligne_ID":r.id_ligne,
                    "Name": r.libelle_ligne,
                    "Agence_ID":r.id_agence,
                    "status":r.status} for r in rows]
    return jsonify(lignes)

@gest_ligne_bp.route('/ajouter_ligne', methods = ['POST'])
@jwt_required()
@role_required("responsable", "admin")
def ajouter_ligne():
    data = request.json
    libelle = data.get('libelle')
    id_agence = data.get('id_agence')
    try:
        ligne = Ligne.query.filter(Ligne.id_agence == id_agence, Ligne.libelle_ligne == libelle).first()
        if ligne:
            if ligne.status == "inactif":
                return jsonify({"error":"ligne found but archived"}), 400
            return jsonify({"erreur":"ligne already exist"}),400
        new_ligne = Ligne(libelle_ligne = libelle,
                            id_agence = id_agence)
        db.session.add(new_ligne)
        db.session.commit()
        return jsonify({"Succès": "Ligne ajoutée avec ID"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400
    
@gest_ligne_bp.route('/modifier_ligne/<int:id_ligne>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def modifier_ligne(id_ligne):
    data = request.json
    new_libelle = data.get('new_libelle')
    new_id_agence = data.get('new_id_agence')
    if not new_libelle and new_id_agence is None:
         return jsonify({"Champs manquants": "Veuillez remplir tous les champs"}),400
    try:
        ligne = Ligne.query.get(id_ligne)
        if not ligne:
            return jsonify({'erreur':'ligne non trouvé'}), 404
        sim_ligne = Ligne.query.filter_by(libelle_ligne = new_libelle,
                                        id_agence = new_id_agence).first()
        if sim_ligne:
            return jsonify({"error":"similar ligne found"}), 409
        if new_id_agence:
            try :
                new_id_agence = int(new_id_agence)
            except ValueError:
                return jsonify({"erreur":"id_agence must be a number"}),400
            ligne.id_agence = new_id_agence
        if new_libelle:
            ligne.libelle_ligne = new_libelle
        db.session.commit()
        return jsonify({"Succès": "Ligne modifiée avec succès"}), 200
    except:
        return jsonify({"erreur":"Modification impossible en raison d'un problème"}), 400

@gest_ligne_bp.route('/archive_ligne/<int:id_ligne>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def archive_bus(id_ligne):
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"error": "unvalide status used!"}), 400
    ligne = Ligne.query.get(id_ligne)
    if not ligne:
        return jsonify({"erreur": "ligne non trouvée"}),404
    if ligne.status == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try: 
        ligne.status = status
        db.session.commit()
        return jsonify ({"Succès": "ligne archived"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400

@gest_ligne_bp.route('/supprimer_ligne/<int:id_ligne>', methods = ['DELETE'])  
@jwt_required()
@role_required("responsable", "admin")            
def supprimer_ligne(id_ligne):
    try:
        ligne = Ligne.query.get(id_ligne)
        if not ligne:
            return jsonify({"erreur": "ligne non trouvée"}),404
        is_used = PassageStation.query.join(
            LigneStation,LigneStation.id_ligne_station == PassageStation.id_ligne_station
            ).filter(
                LigneStation.id_ligne == id_ligne).first()
        if is_used:
            return jsonify({'erreur':'ligne is associated in passage stations'}), 400
        db.session.delete(ligne)
        db.session.commit()
        return jsonify({"Succès":"Ligne supprimée !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)})