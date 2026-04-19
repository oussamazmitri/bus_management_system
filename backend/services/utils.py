from flask import request, jsonify
from flask_jwt_extended import get_jwt_identity
from datetime import datetime, date
from functools import wraps
from db import db
from models.users import User


def get_current_user():
    user_id = get_jwt_identity()
    if not user_id:
        return None
    user = User.query.get(user_id)
    return user

def role_required(*roles):
    def wrapper(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            user = get_current_user()
            if not user:
                return jsonify({"error":"Not authenticated"}), 401
            if user.role not in roles:
                return jsonify({"error":"Forbidden"}), 403
            return f(*args, **kwargs)
        return decorated
    return wrapper