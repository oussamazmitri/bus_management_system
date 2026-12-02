-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : mar. 10 mars 2026 à 15:05
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `transport_db`
--

-- --------------------------------------------------------

--
-- Structure de la table `abonnement`
--

CREATE TABLE `abonnement` (
  `id_abonnement` int(11) NOT NULL,
  `id_ligne` int(11) NOT NULL,
  `station_depart` int(11) NOT NULL,
  `station_arrivee` int(11) NOT NULL,
  `type_abonnement` varchar(50) DEFAULT NULL,
  `date_debut` date NOT NULL,
  `date_fin` date NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


--
-- Structure de la table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Structure de la table `agence`
--

CREATE TABLE IF NOT EXISTS `agence` (
  `id_agence` int(11) NOT NULL,
  `libelle_agence` varchar(100) NOT NULL,
  PRIMARY KEY ('id_agence')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `agence`
--

INSERT INTO `agence` (`id_agence`, `libelle_agence`) VALUES
(1, 'Bizerte'),
(2, 'Tunis');

-- --------------------------------------------------------

--
-- Structure de la table `billet`
--

CREATE TABLE `billet` (
  `id_billet` int(11) NOT NULL,
  `id_voyage` int(11) NOT NULL,
  `station_depart` int(11) NOT NULL,
  `station_arrivee` int(11) NOT NULL,
  `prix` decimal(8,2) NOT NULL,
  `date_achat` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Structure de la table `comptage`
--

CREATE TABLE `comptage` (
  `id_comptage` int(11) NOT NULL,
  `id_voyage` int(11) NOT NULL,
  `id_station` int(11) NOT NULL,
  `nombre_ascendant` int(11) DEFAULT 0,
  `nombre_descendant` int(11) DEFAULT 0,
  `date_comptage` date NOT NULL,
  `total_passagers` int(11) GENERATED ALWAYS AS (`nombre_ascendant` + `nombre_descendant`) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Structure de la table `ligne`
--

CREATE TABLE `ligne` (
  `id_ligne` int(11) NOT NULL,
  `libelle_ligne` varchar(100) NOT NULL,
  `id_agence` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `ligne`
--

INSERT INTO `ligne` (`id_ligne`, `libelle_ligne`, `id_agence`) VALUES
(1, 'Corniche', 1),
(2, 'Ras Jebel', 1),
(3, 'Tunis', 2);

-- --------------------------------------------------------

--
-- Structure de la table `ligne_station`
--

CREATE TABLE `ligne_station` (
  `id_ligne` int(11) NOT NULL,
  `id_station` int(11) NOT NULL,
  `ordre` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `ligne_station`
--

INSERT INTO `ligne_station` (`id_ligne`, `id_station`, `ordre`) VALUES
(1, 1, 1),
(1, 2, 2),
(1, 3, 3),
(2, 4, 1),
(2, 5, 2),
(2, 6, 3),
(3, 7, 1),
(3, 8, 2),
(3, 9, 3);

-- --------------------------------------------------------

--
-- Structure de la table `station`
--

CREATE TABLE `station` (
  `id_station` int(11) NOT NULL,
  `libelle_station` varchar(100) NOT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `station`
--

INSERT INTO `station` (`id_station`, `libelle_station`, `latitude`, `longitude`) VALUES
(1, 'Corniche Centre', NULL, NULL),
(2, 'La Plage', NULL, NULL),
(3, 'Port', NULL, NULL),
(4, 'Ras Jebel Centre', NULL, NULL),
(5, 'Zone Industrielle', NULL, NULL),
(6, 'Hôpital', NULL, NULL),
(7, 'Bizerte Gare', NULL, NULL),
(8, 'Nozha', NULL, NULL),
(9, 'Tunis Station', NULL, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `trajet`
--

CREATE TABLE `trajet` (
  `id_trajet` int(11) NOT NULL,
  `id_ligne` int(11) NOT NULL,
  `station_depart` int(11) NOT NULL,
  `station_arrivee` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `trajet`
--

INSERT INTO `trajet` (`id_trajet`, `id_ligne`, `station_depart`, `station_arrivee`) VALUES
(1, 1, 1, 3),
(2, 1, 1, 3),
(3, 1, 1, 3),
(4, 1, 1, 3),
(5, 2, 4, 6),
(6, 3, 7, 9);

-- --------------------------------------------------------



CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `users`
--

INSERT INTO `users` (`id`, `username`, `password`, `role`) VALUES
(1, 'admin', '1234', 'admin'),
(2, 'user', '1111', 'user');

-- --------------------------------------------------------

--
-- Structure de la table `vehicule`
--

CREATE TABLE `vehicule` (
  `matricule_vehicule` varchar(20) NOT NULL,
  `type_vehicule` varchar(50) DEFAULT NULL,
  `modele_vehicule` varchar(50) DEFAULT NULL,
  `etat` enum('fonctionnel','panne') NOT NULL DEFAULT 'fonctionnel'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `vehicule`
--

INSERT INTO `vehicule` (`matricule_vehicule`, `type_vehicule`, `modele_vehicule`, `etat`) VALUES
('10235', 'car', 'marcedes', 'fonctionnel'),
('10247TN', 'car', 'marcedes', 'panne'),
('10456TN', 'car', 'marcedes', 'fonctionnel');

-- --------------------------------------------------------

--
-- Structure de la table `voyage`
--

CREATE TABLE `voyage` (
  `id_voyage` int(11) NOT NULL,
  `id_trajet` int(11) NOT NULL,
  `matricule_vehicule` varchar(50) DEFAULT NULL,
  `date_voyage` date NOT NULL,
  `heure` time NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Déchargement des données de la table `voyage`
--

INSERT INTO `voyage` (`id_voyage`, `id_trajet`, `matricule_vehicule`, `date_voyage`, `heure`) VALUES
(2, 1, '10235', '2026-03-06', '12:17:52');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `abonnement`
--
ALTER TABLE `abonnement`
  ADD PRIMARY KEY (`id_abonnement`),
  ADD KEY `id_ligne` (`id_ligne`),
  ADD KEY `station_depart` (`station_depart`),
  ADD KEY `station_arrivee` (`station_arrivee`);

--
-- Index pour la table `agence`
--
ALTER TABLE `agence`
  ADD PRIMARY KEY (`id_agence`);

--
-- Index pour la table `billet`
--
ALTER TABLE `billet`
  ADD PRIMARY KEY (`id_billet`),
  ADD KEY `id_voyage` (`id_voyage`),
  ADD KEY `station_depart` (`station_depart`),
  ADD KEY `station_arrivee` (`station_arrivee`);

--
-- Index pour la table `comptage`
--
ALTER TABLE `comptage`
  ADD PRIMARY KEY (`id_comptage`),
  ADD UNIQUE KEY `id_voyage` (`id_voyage`,`id_station`),
  ADD KEY `id_station` (`id_station`);

--
-- Index pour la table `ligne`
--
ALTER TABLE `ligne`
  ADD PRIMARY KEY (`id_ligne`),
  ADD KEY `id_agence` (`id_agence`);

--
-- Index pour la table `ligne_station`
--
ALTER TABLE `ligne_station`
  ADD PRIMARY KEY (`id_ligne`,`id_station`),
  ADD KEY `id_station` (`id_station`);

--
-- Index pour la table `station`
--
ALTER TABLE `station`
  ADD PRIMARY KEY (`id_station`);

--
-- Index pour la table `trajet`
--
ALTER TABLE `trajet`
  ADD PRIMARY KEY (`id_trajet`),
  ADD KEY `id_ligne` (`id_ligne`),
  ADD KEY `station_depart` (`station_depart`),
  ADD KEY `station_arrivee` (`station_arrivee`);

--
-- Index pour la table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Index pour la table `vehicule`
--
ALTER TABLE `vehicule`
  ADD PRIMARY KEY (`matricule_vehicule`);

--
-- Index pour la table `voyage`
--
ALTER TABLE `voyage`
  ADD PRIMARY KEY (`id_voyage`),
  ADD KEY `id_trajet` (`id_trajet`),
  ADD KEY `matricule_vehicule` (`matricule_vehicule`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `abonnement`
--
ALTER TABLE `abonnement`
  MODIFY `id_abonnement` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `billet`
--
ALTER TABLE `billet`
  MODIFY `id_billet` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `comptage`
--
ALTER TABLE `comptage`
  MODIFY `id_comptage` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pour la table `ligne`
--
ALTER TABLE `ligne`
  MODIFY `id_ligne` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT pour la table `station`
--
ALTER TABLE `station`
  MODIFY `id_station` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT pour la table `trajet`
--
ALTER TABLE `trajet`
  MODIFY `id_trajet` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT pour la table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `voyage`
--
ALTER TABLE `voyage`
  MODIFY `id_voyage` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `abonnement`
--
ALTER TABLE `abonnement`
  ADD CONSTRAINT `abonnement_ibfk_1` FOREIGN KEY (`id_ligne`) REFERENCES `ligne` (`id_ligne`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `abonnement_ibfk_2` FOREIGN KEY (`station_depart`) REFERENCES `station` (`id_station`),
  ADD CONSTRAINT `abonnement_ibfk_3` FOREIGN KEY (`station_arrivee`) REFERENCES `station` (`id_station`);

--
-- Contraintes pour la table `billet`
--
ALTER TABLE `billet`
  ADD CONSTRAINT `billet_ibfk_1` FOREIGN KEY (`id_voyage`) REFERENCES `voyage` (`id_voyage`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `billet_ibfk_2` FOREIGN KEY (`station_depart`) REFERENCES `station` (`id_station`),
  ADD CONSTRAINT `billet_ibfk_3` FOREIGN KEY (`station_arrivee`) REFERENCES `station` (`id_station`);

--
-- Contraintes pour la table `comptage`
--
ALTER TABLE `comptage`
  ADD CONSTRAINT `comptage_ibfk_1` FOREIGN KEY (`id_voyage`) REFERENCES `voyage` (`id_voyage`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `comptage_ibfk_2` FOREIGN KEY (`id_station`) REFERENCES `station` (`id_station`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ligne`
--
ALTER TABLE `ligne`
  ADD CONSTRAINT `ligne_ibfk_1` FOREIGN KEY (`id_agence`) REFERENCES `agence` (`id_agence`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `ligne_station`
--
ALTER TABLE `ligne_station`
  ADD CONSTRAINT `ligne_station_ibfk_1` FOREIGN KEY (`id_ligne`) REFERENCES `ligne` (`id_ligne`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `ligne_station_ibfk_2` FOREIGN KEY (`id_station`) REFERENCES `station` (`id_station`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Contraintes pour la table `trajet`
--
ALTER TABLE `trajet`
  ADD CONSTRAINT `trajet_ibfk_1` FOREIGN KEY (`id_ligne`) REFERENCES `ligne` (`id_ligne`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `trajet_ibfk_2` FOREIGN KEY (`station_depart`) REFERENCES `station` (`id_station`),
  ADD CONSTRAINT `trajet_ibfk_3` FOREIGN KEY (`station_arrivee`) REFERENCES `station` (`id_station`);

--
-- Contraintes pour la table `voyage`
--
ALTER TABLE `voyage`
  ADD CONSTRAINT `voyage_ibfk_1` FOREIGN KEY (`id_trajet`) REFERENCES `trajet` (`id_trajet`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `voyage_ibfk_2` FOREIGN KEY (`matricule_vehicule`) REFERENCES `vehicule` (`matricule_vehicule`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
