from flask import request, jsonify, Blueprint
from datetime import datetime, date
from db.database import execute_fetchall, execute_fetchone
from services.utils import get_measure
stats_bp = Blueprint("/stats", __name__)

@stats_bp.route("/get_sum_passengers_per_ligne_station", methods = ['GET'])
def get_sum_passengers_per_ligne_station():
    return get_measure()

@stats_bp.route("/get_sum_passengers_per_ligne_station", methods = ['GET'])
def get_max_today():

    return get_measure("max")

@stats_bp.route("/get_min_today", methods = ['GET'])
def get_min_today():
    return get_measure("MIN")

@stats_bp.route("/get_mean_today", methods = ['GET'])
def get_mean_today():
    return get_measure("AVG")




