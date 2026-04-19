from flask_jwt_extended import jwt_required
from services.utils import role_required
from flask import request, jsonify, Blueprint
from db import db
from models.vehicules import Vehicule
from models.passage_stations import PassageStation

gest_bus_bp = Blueprint("gest_bus", __name__)

@gest_bus_bp.route('/get_bus', methods = ['GET'])
@jwt_required()
def get_bus():
    try:
        rows = Vehicule.query.all()
        result = [{"id":r.id_vehicule,
                   "matricule":r.matricule_vehicule,
                   "type":r.type_vehicule,
                   "model":r.modele_vehicule,
                   "etat": r.etat,
                   "status": 'inactif' if r.etat == 'hors_service' else 'actif'} for r in rows]
        return jsonify(result)
    except Exception as e:
            return jsonify({"Erreur DB": str(e)})

@gest_bus_bp.route('/ajouter_bus', methods = ['POST'])
@jwt_required()
@role_required("responsable", "admin")
def ajouter_bus():
    data = request.json
    matricule = data.get('matricule')
    type_bus = data.get("type_bus")
    modele = data.get("modele")
    etat = data.get("etat")
    if matricule and type_bus and modele:
        if etat not in ('fonctionnel', 'panne','en_maitenance','hors_service','en_attente'):
            return jsonify({"error":"invalid state"}), 400
        is_exist = Vehicule.query.filter_by(matricule_vehicule = matricule).first()
        if is_exist:
            return jsonify({"erreur":"Ce matricule de bus existe déjà"}), 400
        try:
            new_vehicule = Vehicule(matricule_vehicule = matricule,
                                    type_vehicule = type_bus,
                                    modele_vehicule = modele,
                                    etat = etat
                                    )
            db.session.add(new_vehicule)
            db.session.commit()
            return jsonify({"Succès": "Bus ajouté !"}), 200
        except Exception as e:
            return jsonify({"Erreur DB": str(e)}), 400
    else:
        return jsonify({"erreur":"remplir tous les champs pour ajouter un nouveau bus"}), 400

@gest_bus_bp.route('/modifier_bus/<int:id>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def modifier_bus(id):
    data = request.json
    new_matricule = data.get("new_matricule")
    new_type = data.get("new_type")
    new_modele = data.get("new_modele")
    new_etat = data.get("new_etat")
    if not new_type and not new_modele and not new_matricule and not new_etat:
        return jsonify({"Champs manquants": "Veuillez remplir tous les champs"}), 400
    if new_etat not in ('fonctionnel', 'panne','en_maitenance','hors_service','en_attente'):
        return jsonify({"error":"invalid state"}), 400
    try:
        vehicule = Vehicule.query.get(id)
        if not vehicule:
            return jsonify({"erreur": "bus non trouvé"}),404
        if new_matricule:
            vehicule.matricule_vehicule = new_matricule
        if new_type:
            vehicule.type_vehicule = new_type
        if new_modele:
            vehicule.modele_vehicule = new_modele
        if new_etat:
            vehicule.etat = new_etat
        db.session.commit()
        return jsonify ({"Succès": "Bus modifié !"}), 200
    except Exception as e:
        return jsonify ({"Erreur DB": str(e)}), 400

@gest_bus_bp.route('/archive_bus/<int:id>', methods=['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def archive_bus(id):
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"erreur": "Statut invalide"}), 400
    
    vehicule = Vehicule.query.get(id)
    if not vehicule:
        return jsonify({"erreur": "Bus non trouvé"}), 404
    
    
    vehicule.etat = 'hors_service' if status == 'inactif' else 'fonctionnel'
    db.session.commit()
    return jsonify({"Succès": "Statut du bus mis à jour"}), 200

@gest_bus_bp.route('/supprimer_bus/<int:id>', methods = ['DELETE'])
@jwt_required()
@role_required("responsable", "admin")
def supprimer_bus(id):
    try:
        vehicule = Vehicule.query.get(id)
        if not vehicule:
            return jsonify({"erreur": "bus non trouvé"}),404
        is_used = PassageStation.query.filter_by(id_vehicule = id).first()
        if is_used:
            return jsonify({"erreur": "bus associated with a value in passage_stations"}),400
        db.session.delete(vehicule)
        db.session.commit()
        return jsonify ({"Succès": "Bus supprimé !"}), 200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400