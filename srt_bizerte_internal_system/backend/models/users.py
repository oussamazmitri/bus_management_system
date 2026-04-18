from db import db

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), nullable= False)
    email = db.Column(db.String(255), nullable = False, unique = False)
    role = db.Column(db.Enum('admin', 'responsable', 'agent'))
    password = db.Column(db.String(255),nullable = False)
    status = db.Column(db.Enum('actif','inactif'))
    first_time_log_in = db.Column(db.Boolean, default=True)