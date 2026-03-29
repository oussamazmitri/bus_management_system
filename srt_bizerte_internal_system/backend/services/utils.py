from flask import request, jsonify, Blueprint
from datetime import datetime, date
from db.database import execute_fetchall, execute_fetchone

def get_measure():
    aggregate_param = request.args.get("aggre")
    measuers_param = request.args.get('measures')
    date_str = request.args.get("date")
    scope_param = request.args.get("scope")
    id_ligne_param = request.args.get("id_ligne")
    id_station_param = request.args.get("id_station")
    stat_scope = [
        "per_ligne_station",
        "per_ligne",
        "per_station"
    ]
    possible_aggregate = ["max", "avg", "min", "sum"]
    aggregate_expr = aggregate_param if aggregate_param in possible_aggregate else None

    if not aggregate_expr:
        return jsonify({"error": "please provide aggregate expression"}),400


    scope_param = scope_param if scope_param in stat_scope else None
    if not scope_param:
        return jsonify({"error":"please specify the scope or use a valid scope"}),400
    if (scope_param == "per_ligne" and not id_ligne_param )or (scope_param == "per_station" and not id_station_param):
        return jsonify({"error":"missing args"}),400
    if aggregate_expr in ("max", "min") and not id_ligne_param and not id:
        return jsonify({"error":"missing args"}),400
    requested_measuers = measuers_param.split(',') if measuers_param else []
    allowed_measuers ={
        "montants":"nb_montants",
        "descendants":"nb_descendants",
        "billets":"nb_billets",
    }
    if not date_str:
        return jsonify({"error":"please specify the date"}),400
    
    date_filter = datetime.strptime(date_str, "%Y-%m-%d").date()
    if date_filter > date.today():
        return jsonify({"error":"try a valid date"}),400
    
    column_to_fetch = [f"{aggregate_expr}({allowed_measuers[m]}) AS {aggregate_expr}_{allowed_measuers[m]}" 
                       for m in requested_measuers if m in allowed_measuers]
    if not column_to_fetch:
        return jsonify({"error":"No valid measures requested"}),400
    query_stat_ligne_per_station_mean_sum = f"""SELECT {', '.join(column_to_fetch)} FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage WHERE DATE(ps.date_heure) = "{date_filter}" """
    query_stat_ligne_mean_sum = f"""SELECT {', '.join(column_to_fetch)} FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_ligne = {id_ligne_param}"""
    query_stat_per_station_mean_sum =  f"""SELECT {', '.join(column_to_fetch)} FROM stats_stations ss 
    JOIN passage_stations ps ON ps.id_passage =  ss.id_passage JOIN ligne_stations ls ON ls.id = ps.id_ligne_station
      WHERE DATE(ps.date_heure) = "{date_filter}" and ls.id_station = {id_station_param}"""
    
    query_stat_ligne_per_station_max_min = f"""SELECT id_station, id_ligne, {', '.join(column_to_fetch) }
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
    try:
        if scope_param == "per_ligne_station" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_ligne_per_station_mean_sum)
        elif scope_param == "per_ligne" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_ligne_mean_sum)
        elif scope_param == "per_station" and aggregate_expr in("sum", "avg"):
            stats= execute_fetchall(query_stat_per_station_mean_sum)
        elif scope_param == "per_ligne_station" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_ligne_per_station_max_min)
        elif scope_param == "per_station" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_per_station_max_min)
        elif scope_param == "per_ligne" and aggregate_expr in("max", "min"):
            stats= execute_fetchall(query_stat_ligne_max_min)
        if not stats:
            return jsonify({"error":"something went wrong"}),400
        """measures= {}
        for i,s in enumerate(stats):
            measures[column_to_fetch[i]] = s[0][i]"""
        print(stats)
        return jsonify({"measure":aggregate_expr,
                       "values":stats})
    
    except Exception as e:
        return jsonify({"error":str(e)})