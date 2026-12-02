from flask import request, Blueprint, jsonify
from services.utils import role_required
from werkzeug.security import generate_password_hash
from flask_jwt_extended import jwt_required
from services.email_service import send_email 
from db import db
from models.users import User
gest_user_bp = Blueprint("gest_user", __name__)

@gest_user_bp.route("/get_users", methods=['GET'])
@jwt_required()
@role_required("responsable", "admin")
def get_users():
    try:
        rows = User.query.all()
        if not rows:
            return jsonify({"message": "No users found"}), 200
        users = [{
            "id": r.id,
            "username": r.username,
            "role": r.role,
            "email": r.email,
            "status": r.status
            } for r in rows]
        return jsonify(users)
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@gest_user_bp.route("/get_user/<string:username>", methods=['GET'])
@jwt_required()
@role_required("responsable", "admin")
def get_user(username):
    try:
        row = User.query.filter_by(username= username).first()
        if not row:
            return jsonify({"error": "User not found"}), 404
        
        user = {
            "id": row.id,
            "username": row.username,
            "role": row.role,
            "email": row.email,
            "status": row.status
        }
        return jsonify(user)
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@gest_user_bp.route("/add_user", methods=['POST'])
@jwt_required()
@role_required("admin")
def add_user():
    data = request.json

    username = data.get("username")
    role = data.get("role")
    email = data.get("email")
    password = data.get("password")

    if not username or not password or not email:
        return jsonify({"error": "username, email and password required"}), 400

    try:
        user = User.query.filter_by(
            username = username, role = role, email = email
        ).first()
        if user:
            return jsonify({"error":"user already exist"}), 409
        hashed_password = generate_password_hash(password)

        new_user = User(username = username,
                        password = hashed_password,
                        role = role,
                        email = email,
                        first_time_log_in = True)
        db.session.add(new_user)
        db.session.commit()

        send_email(email, username, password)

        return jsonify({"message": "User created and email sent"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400


@gest_user_bp.route("/update_user/<int:id>", methods=['PUT'])
@jwt_required()
@role_required("admin")
def update_user(id):
    data = request.json
    new_username = data.get("username")
    new_role = data.get("role")
    new_email = data.get("email")
    if new_role and new_role not in ('admin', 'responsable', 'agent'):
        return jsonify({"error":"check the role"}), 400
    try:
        row = User.query.get(id)
        if not row:
            return jsonify({"error": "User not found"}), 404
        if new_username:
            row.username = new_username
        if new_role:
            row.role = new_role
        if new_email:
            row.email = new_email
        db.session.commit()
        return jsonify({"message": "User updated successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@gest_user_bp.route('/archive_user/<int:id>', methods=['PUT'])
@jwt_required()
@role_required("admin")
def archive_user(id):
    status = request.json.get("status")
    if status not in ("actif", "inactif"):
        return jsonify({"error": "Invalid status"}), 400
    try:
        user = User.query.get(id)
        if not user:
            return jsonify({"error": "User not found"}), 404
        if user.status == status:
            return jsonify({"error": f"Already {status}"}), 400
        user.status = status
        db.session.commit()
        return jsonify({"message": "User status updated"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400

@gest_user_bp.route("/delete_user/<int:id>", methods=['DELETE'])
@jwt_required()
@role_required("admin")
def delete_user(id):
    try:
        user = User.query.get(id)
        if not user:
            return jsonify({"error": "User not found"}), 404
        db.session.delete(user)
        db.session.commit()
        return jsonify({"message": "User deleted"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 400