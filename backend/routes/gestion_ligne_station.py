from flask import request, jsonify, Blueprint
from flask_jwt_extended import jwt_required
from services.utils import role_required
from db import db 
from models.ligne_stations import LigneStation
from models.lignes import Ligne
from models.stations import Station
from models.passage_stations import PassageStation
from sqlalchemy import func, case, update


gest_ligne_station_bp = Blueprint("/gest_ligne_station", __name__)

@gest_ligne_station_bp.route('/get_ligne_station', methods = ['GET'])
@jwt_required()
def get_stations():
    try:
    
        rows = db.session.query(LigneStation.id_ligne_station,
                                Ligne.libelle_ligne,
                                Station.libelle_station,
                                LigneStation.ordre,
                                LigneStation.status,
                                Ligne.id_ligne,
                                Station.id_station
                                ).join(
                                    Station, Station.id_station == LigneStation.id_station
                                    ).join(
                                        Ligne, Ligne.id_ligne == LigneStation.id_ligne
                                    ).all()
        results = [{"ligne_station_id":r[0],
                             "libelle_ligne": r[1],
                             "libelle_station":r[2],
                             "ordre":r[3],
                             "status":r[4],
                             "id_ligne": r[5],
                             "id_station": r[6]
                             } for r in rows ]
        return jsonify(results)
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400
    
@gest_ligne_station_bp.route('/ajouter_station_into_ligne', methods = ['POST'])
@jwt_required()
@role_required("responsable", "admin")
def ajouter_station_into_ligne():
    data = request.json
    id_station = data.get('id_station')
    id_ligne = data.get('id_ligne')
    ordre = data.get("ordre")
    direction = data.get("direction")
    if not id_station or not id_ligne:
        return jsonify({"erreur":"Informations manquantes"}),400
    try:
        ligne = Ligne.query.get(id_ligne)
        if not ligne:
            return jsonify({"erreur": "ligne non trouvé"}) ,404
        station = Station.query.get(id_station)
        if not station:
            return jsonify({"erreur": "station non trouvé"}) ,404
        
        ligne_station = LigneStation.query.filter_by(
        id_ligne = id_ligne, ordre = ordre).first()
        if ligne_station:
            return jsonify({"error":"association already exists"}), 409
        ligne_used = LigneStation.query.filter_by(id_ligne = id_ligne).first()
        if not ligne_used and (ordre != 1 or not ordre):
            return jsonify({"error":"invalid order: order must be 1 for this case"}), 400
        if not ligne_used and not ordre:
            ordre = 1
        elif ligne_used and not ordre:
            max_ordre = db.session.query(func.max(LigneStation.ordre)).filter(
        LigneStation.id_ligne==id_ligne).scalar()
            ordre = max_ordre
        
        if ordre and ligne_used:
            max_ordre = db.session.query(func.max(LigneStation.ordre)).filter(
        LigneStation.id_ligne==id_ligne).scalar()
            if ordre > max_ordre+1:
                return jsonify({"error":"missing in between stations"}),400
            elif ordre <= max_ordre:
                db.session.query(LigneStation).filter(
                    LigneStation.id_ligne == id_ligne,
                    LigneStation.ordre >= ordre
                ).update({LigneStation.ordre: LigneStation.ordre+1}, synchronize_session=False)
        
        new_association = LigneStation(id_ligne= id_ligne,
                                        id_station = id_station,
                                        ordre = ordre) 
        db.session.add(new_association)
        db.session.commit()
        return jsonify ({"Succès": "Station ajoutée avec succés"}) ,200
    except Exception as e:
        return jsonify({"Erreur DB": str(e)}), 400
    
@gest_ligne_station_bp.route('/modifier_ligne_station_ordre/<int:id_ligne>/<int:id_station>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def modifier_ligne_station_ordre(id_station,id_ligne):
    data = request.json
    new_ordre = data.get("new_ordre")
    if not new_ordre :
        return jsonify({"erreur":"Veuillez saisir au moins une valeur à modifier"}),400
    try:
        ligne_station = LigneStation.query.filter_by(id_ligne = id_ligne, id_station = id_station).first()
        if not ligne_station:
            return jsonify({"erreur":"association non trouvée"}),404
        old_ordre = ligne_station.ordre
        exists = db.session.query(LigneStation).filter_by(
            id_ligne = id_ligne, ordre = new_ordre).first()
        if not exists:
            return jsonify({"error":"target ordre not found"}),404
        if old_ordre==new_ordre:
            return jsonify({"error":"update faild due to existing value with the same info"}), 409
        temp_value = -999
        db.session.execute(update(LigneStation).where(LigneStation.id_ligne==id_ligne,
                    LigneStation.ordre == old_ordre).values(ordre = temp_value))
        db.session.execute(update(LigneStation).where(LigneStation.id_ligne==id_ligne,
             LigneStation.ordre ==new_ordre).values(ordre = old_ordre))
        db.session.execute(update(LigneStation).where(LigneStation.id_ligne==id_ligne,
                        LigneStation.ordre== temp_value ).values(
                            ordre=new_ordre
                        ))
        db.session.commit()
        return jsonify({"Succès": "Station modifiée !"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400

@gest_ligne_station_bp.route('/archive_ligne_station/<int:id_ligne>/<int:id_station>/<int:ordre>', methods = ['PUT'])
@jwt_required()
@role_required("responsable", "admin")
def archive_station_for_spec_ligne(id_station, id_ligne, ordre): 
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"error": "unvalide status used!"}), 400

    is_exist = LigneStation.query.filter_by(
        id_ligne = id_ligne, id_station = id_station, ordre = ordre).first()
    if not is_exist:
        return jsonify({"erreur": "ligne_station non trouvée"}),404
    if is_exist.status == status:
        return jsonify({"error":f"the status is already {status}"}), 400
    try: 
        
        LigneStation.query.filter_by(
        id_ligne = id_ligne, id_station = id_station, ordre = ordre).update(
            {LigneStation.status:status}
        )
        if status == 'inactif':
            LigneStation.query.filter(
                LigneStation.id_ligne == id_ligne,
                LigneStation.id_station != id_station,
                    LigneStation.ordre > ordre,
                    LigneStation.status != 'inactif').update(
                        {LigneStation.ordre: LigneStation.ordre-1}, synchronize_session=False)
        elif status == "actif":
            LigneStation.query.filter(
                LigneStation.id_ligne == id_ligne,
                LigneStation.id_station != id_station,
                    LigneStation.ordre >= ordre,
                    LigneStation.status != 'inactif').update(
                        {LigneStation.ordre: LigneStation.ordre+1}, synchronize_session=False)
        db.session.commit()
        return jsonify ({"Succès": "station archived"}), 200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400

@gest_ligne_station_bp.route('/supprimer_association/<int:id_ligne>/<int:id_station>/<int:ordre>', methods = ['DELETE'])
@jwt_required()
@role_required("responsable", "admin")
def supprimer_association(id_station, id_ligne,ordre):
    is_exist = LigneStation.query.filter_by(
        id_ligne = id_ligne, id_station = id_station, ordre = ordre).first()
    if not is_exist:
        return jsonify({"erreur": "ligne_station non trouvée"}),404
    query = """SELECT id_station FROM ligne_station as ls
    JOIN passage_stations as ps
    ON ls.id = ps.id_ligne_station
    WHERE ls.id_station = %s AND ls.id_ligne = %s
    """
    is_used = PassageStation.query.join(
        LigneStation,
        LigneStation.id_ligne_station == PassageStation.id_ligne_station).filter(
        LigneStation.id_ligne == id_ligne,
        LigneStation.id_station == id_station,
        LigneStation.ordre == ordre).first()                  
    if is_used:
        return jsonify({"error":"this ligne_station is associated with a value in passage_station"}),400
    try:
        LigneStation.query.filter(
            LigneStation.id_ligne == id_ligne,
              LigneStation.id_station != id_station,
                LigneStation.ordre > ordre,
                LigneStation.status != 'inactif').update(
                    {LigneStation.ordre: LigneStation.ordre-1}, synchronize_session=False)
        db.session.commit()
        return jsonify({"Succès": "Station supprimée !"}),200
    except Exception as e:
        return jsonify({"Erreur": str(e)}), 400