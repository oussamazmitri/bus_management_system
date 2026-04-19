from flask import Flask
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from dotenv import load_dotenv
from db import db, mail
import os
from flask_migrate import Migrate
import json

from auth.auth import auth_bp
from routes.gestion_lignes import gest_ligne_bp
from routes.gestion_bus import gest_bus_bp
from routes.gestion_stations import gest_station_bp
from routes.gestion_users import gest_user_bp
from routes.stats import stats_bp
from routes.gestion_ligne_station import gest_ligne_station_bp
from routes.gestion_agences import gest_agence_bp

load_dotenv()

app = Flask(__name__)

import os

from urllib.parse import quote_plus

password = quote_plus(os.getenv("DB_PASSWORD"))

app.config["SQLALCHEMY_DATABASE_URI"] = (
    f"mysql+pymysql://{os.getenv('DB_USER')}:{password}@"
    f"{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/"
    f"{os.getenv('DB_NAME')}"
)


app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

app.config['MAIL_SERVER'] = os.getenv('MAIL_SERVER')
app.config['MAIL_PORT'] = int(os.getenv('MAIL_PORT'))
app.config['MAIL_USE_TLS'] = os.getenv('MAIL_USE_TLS') == 'True'
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')
app.config['MAIL_DEFAULT_SENDER']  = 'oussamazmitri123@gmail.com'
db.init_app(app)
mail.init_app(app)
CORS(app, 
     resources={r"/*": {
         "origins": ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://127.0.0.1:3000"],
         "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
         "allow_headers": ["Content-Type", "Authorization"],
         "supports_credentials": True
     }
     })
migrate = Migrate(app,db)
jwt = JWTManager(app)


app.register_blueprint(auth_bp, url_prefix='/auth')
app.register_blueprint(gest_ligne_bp, url_prefix='/gest_ligne')
app.register_blueprint(gest_bus_bp, url_prefix = '/gest_bus')
app.register_blueprint(gest_station_bp, url_prefix = '/gest_station')
app.register_blueprint(gest_user_bp, url_prefix = "/gest_user")
app.register_blueprint(stats_bp, url_prefix = "/stats")
app.register_blueprint(gest_ligne_station_bp, url_prefix = "/gest_ligne_station")
app.register_blueprint(gest_agence_bp, url_prefix = '/gest_agence')

# Error handlers for debugging
@app.errorhandler(400)
def bad_request(e):
    from flask import request
    print(f"400 Error - Method: {request.method}, Path: {request.path}")
    print(f"Content-Type: {request.headers.get('Content-Type')}")
    print(f"Request Data: {request.data}")
    return {"error": "Bad Request", "details": str(e)}, 400

@app.errorhandler(422)
def unprocessable_entity(e):
    from flask import request
    print(f"422 Error - Method: {request.method}, Path: {request.path}")
    print(f"Content-Type: {request.headers.get('Content-Type')}")
    print(f"Request Data: {request.data}")
    return {"error": "Unprocessable Entity", "details": str(e)}, 422

@app.errorhandler(500)
def internal_error(e):
    from flask import request
    print(f"500 Error - Method: {request.method}, Path: {request.path}")
    print(f"Error: {str(e)}")
    return {"error": "Internal Server Error", "details": str(e)}, 500

if __name__ == "__main__":
    app.run(debug=True)