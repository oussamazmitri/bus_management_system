from flask import Flask
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
import os
from auth.auth import auth_bp
from routes.gestion_lignes import gest_ligne_bp
from routes.gestion_bus import gest_bus_bp
from routes.gestion_stations import gest_station_bp
from routes.gestion_users import gest_user_bp
from routes.stats import stats_bp
from routes.gestion_ligne_station import gest_ligne_station_bp

load_dotenv()

app = Flask(__name__)

app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
jwt = JWTManager(app)

app.register_blueprint(auth_bp, url_prefix='/auth')
app.register_blueprint(gest_ligne_bp, url_prefix='/gest_ligne')
app.register_blueprint(gest_bus_bp, url_prefix = '/gest_bus')
app.register_blueprint(gest_station_bp, url_prefix = '/gest_station')
app.register_blueprint(gest_user_bp, url_prefix = "/gest_user")
app.register_blueprint(stats_bp, url_prefix = "/stats")
app.register_blueprint(gest_ligne_station_bp, url_prefix="/gest_ligne_station")

if __name__ == "__main__":
    app.run(debug=True)