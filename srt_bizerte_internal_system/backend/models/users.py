from . import db

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.Varchar(50))
    email = db.Column(db.varchar(255))
    password = db.Column(db.enum('admin', 'responsable', 'agent'))
    role = db.Column(db.varchar(255))
    status = db.Column(db.enum('actif','inactif'))