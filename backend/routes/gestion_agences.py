from flask import Blueprint, request, jsonify
from services.utils import role_required
from flask_jwt_extended import jwt_required
from db import db
from models.agences import Agence

gest_agence_bp = Blueprint('gest_agence', __name__)

@gest_agence_bp.route('/get_agences', methods=['GET'])
@jwt_required()
def get_agences():
    rows = Agence.query.all()
    agences = [{"id_agence": r.id_agence,
                "libelle_agence": r.libelle_agence,
                "status": r.status} for r in rows]
    return jsonify(agences)

@gest_agence_bp.route('/ajouter_agence', methods=['POST'])
@jwt_required()
@role_required("responsable", "admin")
def ajouter_agence():
    data = request.json
    libelle = data.get('libelle_agence')
    if not libelle:
        return jsonify({"erreur": "Veuillez fournir le libellé de l'agence"}), 400
    try:
        agence_exist = Agence.query.filter_by(libelle_agence=libelle).first()
        if agence_exist:
            return jsonify({"erreur": "Cette agence existe déjà"}), 400
        new_agence = Agence(libelle_agence=libelle, status='actif')
        db.session.add(new_agence)
        db.session.commit()
        return jsonify({"Succès": "Agence ajoutée avec succès", "id": new_agence.id_agence}), 200
    except Exception as e:
        return jsonify({"erreur": str(e)}), 400

@gest_agence_bp.route('/modifier_agence/<int:id_agence>', methods=['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def modifier_agence(id_agence):
    data = request.json
    new_libelle = data.get('libelle_agence')
    if not new_libelle:
        return jsonify({"erreur": "Veuillez remplir le nom de l'agence"}), 400
    try:
        agence = Agence.query.get(id_agence)
        if not agence:
            return jsonify({'erreur': 'Agence non trouvée'}), 404
        
        sim_agence = Agence.query.filter_by(libelle_agence=new_libelle).first()
        if sim_agence and sim_agence.id_agence != id_agence:
            return jsonify({"erreur": "Une agence avec ce nom existe déjà"}), 409
            
        agence.libelle_agence = new_libelle
        db.session.commit()
        return jsonify({"Succès": "Agence modifiée avec succès"}), 200
    except Exception as e:
        return jsonify({"erreur": "Modification impossible en raison d'un problème"}), 400

@gest_agence_bp.route('/archive_agence/<int:id_agence>', methods=['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def archive_agence(id_agence):
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"error": "Statut invalide !"}), 400
    agence = Agence.query.get(id_agence)
    if not agence:
        return jsonify({"erreur": "Agence non trouvée"}), 404
    if agence.status == status:
        return jsonify({"error": f"L'agence est déjà {status}"}), 400
    try: 
        agence.status = status
        db.session.commit()
        return jsonify ({"Succès": "Statut de l'agence changé avec succès"}), 200
    except Exception as e:
        return jsonify({"erreur": str(e)}), 400

@gest_agence_bp.route('/supprimer_agence/<int:id_agence>', methods=['DELETE'])  
@jwt_required()
@role_required("responsable", "admin")            
def supprimer_agence(id_agence):
    try:
        agence = Agence.query.get(id_agence)
        if not agence:
            return jsonify({"erreur": "Agence non trouvée"}), 404
        if agence.lignes:
            return jsonify({'erreur': "Il y a des lignes associées à cette agence. Suppression interdite"}), 400
        db.session.delete(agence)
        db.session.commit()
        return jsonify({"Succès": "Agence supprimée avec succès !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400
