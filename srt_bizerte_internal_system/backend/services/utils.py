from flask import request, jsonify
from flask_jwt_extended import get_jwt_identity
from datetime import datetime, date
from functools import wraps
from db.database import execute_fetchall, execute_fetchone

def get_measure():
    aggregate_param = request.args.get("aggre")
    measuers_param = request.args.get('measures')
    date_str = request.args.get("date")
    scope_param = request.args.get("scope")
    id_ligne_param = request.args.get("id_ligne")
    id_station_param = request.args.get("id_station")
    stat_scope = [
        "per_day",
        "per_ligne",
        "per_station",
        "per_ligne_station"]
    
    possible_aggregate = ["max", "avg", "min", "sum"]
    aggregate_expr = aggregate_param if aggregate_param in possible_aggregate else None

    if not aggregate_expr:
        return jsonify({"error": "please provide one aggregate expression"}),400

    scope_param = scope_param if scope_param in stat_scope else None
    if not scope_param:
        return jsonify({"error":"please specify the scope or use a valid scope"}),400
    if (scope_param in ( "per_ligne", "per_ligne_station") and not id_ligne_param )or (scope_param in ("per_station","per_ligne_station") and not id_station_param):
        return jsonify({"error":"missing args"}),400
    if aggregate_expr in ("max", "min") and not id_ligne_param and not id_station_param:
        return jsonify({"error":"missing args"}),400
    allowed_measuers ={
        "montants":"nb_montants",
        "descendants":"nb_descendants",
        "billets":"nb_billets",
    }
    requested_measuers = [ m.strip() for m in measuers_param.split(',') 
                          if m.strip() in allowed_measuers ]
    
    if not date_str:
        return jsonify({"error":"please specify the date"}),400
    
    date_filter = datetime.strptime(date_str, "%Y-%m-%d").date()
    if date_filter > date.today():
        return jsonify({"error":"try a valid date"}),400
    
    column_to_fetch = [f"{aggregate_expr}({allowed_measuers[m]}) AS {aggregate_expr}_{allowed_measuers[m]}" 
                       for m in requested_measuers]
    if not column_to_fetch:
        return jsonify({"error":"No valid measures requested"}),400
    
    query_stat_mean_sum_per_day = f"""SELECT {', '.join(column_to_fetch)} 
    FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage 
    WHERE DATE(ps.date_heure) = "{date_filter}" """

    query_stat_ligne_mean_sum = f"""SELECT ls.id_ligne, {', '.join(column_to_fetch)}
    FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage 
    JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_ligne = {id_ligne_param}"""
    query_stat_per_station_mean_sum =  f"""SELECT ls.id_station, {', '.join(column_to_fetch)} 
    FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage 
    JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_station = {id_station_param}"""
    query_stat_ligne_per_station_max_min_mean_sum = f"""SELECT id_ligne, id_station, {', '.join(column_to_fetch) }
    FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage 
    JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
    WHERE DATE(ps.date_heure) = "{date_filter}"
    and ls.id_station = {id_station_param} and ls.id_ligne = {id_ligne_param}"""
    query_stat_ligne_max_min= f"""SELECT id_ligne, {', '.join(column_to_fetch)} FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_ligne = {id_ligne_param}"""
    query_stat_per_station_max_min =  f"""SELECT id_station, {', '.join(column_to_fetch)} FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_station = {id_station_param}"""
    stats = ""
    measures= {}
    try:

        if scope_param == "per_ligne_station" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_ligne_per_station_max_min_mean_sum)
            if stats:
                measures["id_ligne"] = stats[0][0]
                measures["id_station"] = stats[0][1]
                for i, s in enumerate(stats[0][2:]):
                    measures[requested_measuers[i]] = int(s)

        elif scope_param == "per_day" and aggregate_expr in ("sum", "avg"):
            stats= execute_fetchall(query_stat_mean_sum_per_day)
            if stats:
                for i,s in enumerate(stats[0]):
                    measures[requested_measuers[i]] = s

        elif scope_param == "per_ligne" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_ligne_mean_sum)
            if stats:
                measures["id_ligne"]=stats[0][0]
                for i,s in enumerate(stats[0][1:]):
                    measures[requested_measuers[i]] = int(s)

        elif scope_param == "per_station" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_per_station_mean_sum)
            if stats:
                measures["id_station"]=stats[0][0]
                for i,s in enumerate(stats[0][1:]):
                    measures[requested_measuers[i]] = int(s)

        elif scope_param == "per_ligne_station" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_ligne_per_station_max_min_mean_sum)
            if stats:
                measures["id_ligne"] = stats[0][0]
                measures["id_station"] = stats[0][1]
                for i, s in enumerate(stats[0][2:]):
                    measures[requested_measuers[i]] = int(s)

        elif scope_param == "per_station" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_per_station_max_min)
            if stats:
                measures["id_station"]=stats[0][0]
                for i,s in enumerate(stats[0][1:]):
                    measures[requested_measuers[i]] = int(s)

        elif scope_param == "per_ligne" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_ligne_max_min)
            if stats:
                measures["id_ligne"]=stats[0][0]
                for i,s in enumerate(stats[0][1:]):
                    measures[requested_measuers[i]] = int(s)

        if not stats:
            return jsonify({"error":"something went wrong"}),400
        print(stats)
        return jsonify(measures),200
    except Exception as e:
        return jsonify({"error":str(e)})
    
def get_current_user():
    user_id = get_jwt_identity()
    if not user_id:
        return None
    query = "SELECT id, role FROM users WHERE id = %s"
    return execute_fetchone(query, params = (user_id,))

def role_required(*roles):
    def wrapper(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            user = get_current_user()
            if not user:
                return jsonify({"error":"Not authenticated"}), 401
            if user[1] not in roles:
                return jsonify({"error":"Forbidden"}), 403
            return f(*args, **kwargs)
        return decorated
    return wrapper