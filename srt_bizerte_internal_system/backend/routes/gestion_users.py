from flask import request, Blueprint, jsonify
from db.database import execute_fetchall, execute_fetchone, execute_modifi
from services.utils import role_required
from werkzeug.security import generate_password_hash
from flask_jwt_extended import jwt_required
from services.email_service import send_email  # 🔥 NEW

gest_user_bp = Blueprint("gest_user", __name__)

# ================= GET ALL USERS =================
@gest_user_bp.route("/get_users", methods=['GET'])
@jwt_required()
@role_required("responsable", "admin")
def get_users():
    try:
        query = "SELECT id, username, role, email FROM users"
        rows = execute_fetchall(query)
        if not rows:
            return jsonify({"message": "No users found"}), 200
        
        users = []
        for r in rows:
            users.append({
                "id": r[0],
                "username": r[1],
                "role": r[2],
                "email": r[3]
            })
        return jsonify(users)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ================= GET ONE USER =================
@gest_user_bp.route("/get_user/<int:id>", methods=['GET'])
@jwt_required()
@role_required("responsable", "admin")
def get_user(id):
    try:
        query = "SELECT id, username, role, email FROM users WHERE id = %s"
        row = execute_fetchone(query, (id,))
        
        if not row:
            return jsonify({"error": "User not found"}), 404
        
        return jsonify({
            "id": row[0],
            "username": row[1],
            "role": row[2],
            "email": row[3]
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ================= ADD USER + EMAIL =================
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
        hashed_password = generate_password_hash(password)

        query = "INSERT INTO users (username, password, role, email) VALUES (%s, %s, %s, %s)"
        params = (username, hashed_password, role, email)

        execute_modifi(query, params)

        # 🔥 SEND EMAIL
        send_email(email, username, password)

        return jsonify({"message": "User created + email sent"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ================= UPDATE USER =================
@gest_user_bp.route("/update_user/<int:id>", methods=['PUT'])
@jwt_required()
@role_required("admin")
def update_user(id):
    data = request.json

    new_username = data.get("username")
    new_role = data.get("role")

    user = execute_fetchone("SELECT username, role FROM users WHERE id = %s", (id,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    if not new_username:
        new_username = user[0]
    if not new_role:
        new_role = user[1]

    try:
        query = "UPDATE users SET username=%s, role=%s WHERE id=%s"
        params = (new_username, new_role, id)

        execute_modifi(query, params)

        return jsonify({"message": "User updated successfully"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ================= ARCHIVE USER =================
@gest_user_bp.route('/archive_user/<int:id>', methods=['PUT'])
@jwt_required()
@role_required("admin")
def archive_user(id):
    status = request.json.get("status")

    if status not in ("active", "inactive"):
        return jsonify({"error": "Invalid status"}), 400

    user = execute_fetchone("SELECT status FROM users WHERE id=%s", (id,))
    if not user:
        return jsonify({"error": "User not found"}), 404

    if user[0] == status:
        return jsonify({"error": f"Already {status}"}), 400

    try:
        query = "UPDATE users SET status=%s WHERE id=%s"
        execute_modifi(query, (status, id))

        return jsonify({"message": "User status updated"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400


# ================= DELETE USER =================
@gest_user_bp.route("/delete_user/<int:id>", methods=['DELETE'])
@jwt_required()
@role_required("admin")
def delete_user(id):
    try:
        user = execute_fetchone("SELECT id FROM users WHERE id=%s", (id,))
        if not user:
            return jsonify({"error": "User not found"}), 404

        query = "DELETE FROM users WHERE id=%s"
        execute_modifi(query, (id,))

        return jsonify({"message": "User deleted"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 400