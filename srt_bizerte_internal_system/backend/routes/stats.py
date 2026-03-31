from flask import Blueprint
from flask_jwt_extended import jwt_required
from services.utils import get_measure
stats_bp = Blueprint("/stats", __name__)

@stats_bp.route("/get_sum_passengers_per_ligne_station", methods = ['GET'])
@jwt_required()
def get_sum_passengers_per_ligne_station():
    return get_measure()