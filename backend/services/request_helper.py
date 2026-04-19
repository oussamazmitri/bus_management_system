from flask import request

def get_request_data():
    """Safely get request JSON data"""
    try:
        data = request.get_json(force=True, silent=True)
        return data if data else {}
    except:
        return {}
