USE transport_db;

DESCRIBE abonnement;

SELECT CONSTRAINT_NAME, TABLE_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'transport_db' AND TABLE_NAME = 'billet';

ALTER TABLE abonnement
DROP FOREIGN KEY abonnement_ibfk_1,
DROP FOREIGN KEY abonnement_ibfk_2,
DROP FOREIGN KEY abonnement_ibfk_3;

ALTER TABLE abonnement
DROP COLUMN id_ligne,
DROP COLUMN station_depart,
DROP COLUMN station_arrivee;

RENAME TABLE abonnement TO abonnements;
CREATE TABLE passengers (
id int(11) NOT NULL,
name varchar(50),
profession varchar(50),
PRIMARY KEY(id));

RENAME TABLE passengers TO abonnes;

ALTER TABLE abonnements
ADD COLUMN id_abonnes INT;

ALTER TABLE abonnements
ADD CONSTRAINT abonnements_fk_1 FOREIGN KEY(id_abonnes) REFERENCES abonnes(id);

CREATE TABLE abonnes_abonnements(
id_abonne int(11) NOT NULL,
id_abonnement int(11) NOT NULL,
PRIMARY KEY(id_abonne, id_abonnement),
FOREIGN KEY (id_abonne) REFERENCES abonnes(id),
FOREIGN KEY (id_abonnement) REFERENCES abonnements(id_abonnement));

ALTER TABLE billet
DROP FOREIGN KEY billet_ibfk_1,
DROP FOREIGN KEY billet_ibfk_2,
DROP FOREIGN KEY billet_ibfk_3,
DROP COLUMN date_achat,
DROP COLUMN id_voyage,
DROP COLUMN station_depart,
DROP COLUMN station_arrivee;

ALTER TABLE billet
ADD COLUMN billet_libelle text;

RENAME TABLE billet TO billets;

RENAME TABLE agence TO agences;
RENAME TABLE station TO stations;
RENAME TABLE ligne TO lignes;
RENAME TABLE vehicule TO vehicules;

ALTER TABLE ligne_station
ADD COLUMN id INT AUTO_INCREMENT UNIQUE NOT NULL;
RENAME TABLE ligne_station TO ligne_stations;

ALTER TABLE ligne_stations
ADD COLUMN direction ENUM("a","r");

CREATE TABLE agents_bus(
id INT AUTO_INCREMENT PRIMARY KEY,
nom_complet VARCHAR(100) ,
annees_experience FLOAT DEFAULT 0,
date_embauche DATE,
telephone VARCHAR(20));

CREATE TABLE passage_stations(
id_passage INT AUTO_INCREMENT PRIMARY KEY,
id_ligne_station INT NOT NULL,
id_vehicule varchar(20) NOT NULL,
id_chauffeur INT,
id_agent_billetterie INT,
id_type_billet INT(11) NOT NULL,
date_heure DATETIME,
FOREIGN KEY(id_ligne_station) REFERENCES ligne_stations(id),
FOREIGN KEY(id_vehicule) REFERENCES vehicules(matricule_vehicule),
FOREIGN KEY (id_type_billet) REFERENCES billets(id_billet),
FOREIGN KEY (id_chauffeur) REFERENCES  agents_bus(id),
FOREIGN KEY (id_agent_billetterie) REFERENCES  agents_bus (id));

CREATE TABLE stats_stations(
id_stat INT AUTO_INCREMENT PRIMARY KEY,
id_passage INT,
nb_montants INT,
nb_descendants INT,
nb_billets INT,
FOREIGN KEY (id_passage) REFERENCES passage_stations (id_passage));

DROP TABLE voyage;
DROP TABLE trajet;
DROP TABLE comptage;

DESCRIBE vehicules;