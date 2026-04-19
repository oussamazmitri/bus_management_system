from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
from flask_jwt_extended import create_access_token
from models.users import User
from db import db
from services.request_helper import get_request_data

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = get_request_data()
    email = data.get('email')
    password = data.get('password')
    if not (email and password):
            return jsonify({"error": "missing information"}),400
    try:
        user = User.query.filter_by (email = email).first()
        if not user:
            return jsonify({"error":"user not found please check the information you entered"}),404
        if user.status == "inactive":
            return jsonify({"erreur":"Votre compte a été archivé. Veuillez contacter l’administrateur."}), 403
        hash_password = user.password
        if not check_password_hash(hash_password, password):
            return jsonify({"message": "Invalid credentials"}), 401
        token = create_access_token(identity=str(user.id))
        return jsonify({"message": "Login successful","username":user.username,
                        "email":user.email, "role":user.role,
                        "id": user.id,
                        "first_time_log_in": user.first_time_log_in,
                        "token":token}),200
    except Exception as e:
        return jsonify({"error":str(e)}),400
   
@auth_bp.route('/change_password', methods=['POST'])
def change_password():
    from app import db
    data = get_request_data()
    email = data.get("email")
    old_password = data.get("old_password")
    new_password = data.get("new_password")
    try:
        if not (email and old_password and new_password):
            return jsonify({"error": "missing information"}),400
        user = User.query.filter_by (email = email).first()
        if not user:
            return jsonify({"error":"user not found please check the information you entered"}),404
       
        if not check_password_hash(user.password, old_password):
            return jsonify({"error":"please check your password"}), 401
        hash_password = generate_password_hash(new_password)
        user.password = hash_password
        user.first_time_log_in = False
        db.session.commit()
        return jsonify({"success":"password updated successfully"}), 200
    except Exception as e:
        return jsonify({"error":str(e)}), 400