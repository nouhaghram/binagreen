SET client_encoding = 'UTF8';

INSERT INTO listings (material_key, quantity, unit, rate, gain, district, lat, lng, slot_day, slot_time, owner_name, owner_phone, status) VALUES
('Oil',       10, 'L',  1.5, 15.0, 'Ariana',    36.8702, 10.1721, 'Mar', '17:00 - 19:00', 'Café El Amen',        '+21622345678', 'En attente'),
('Plastic',    5, 'kg', 0.8,  4.0, 'Tunis',     36.8001, 10.1750, 'Mer', '14:00 - 16:00', 'Sana M.',             '+21655987654', 'En attente'),
('Glass',      8, 'kg', 0.4,  3.2, 'Ben Arous', 36.7480, 10.2301, 'Lun', '16:00 - 18:00', 'Restaurant Le Golfe', '+21698112233', 'Réservé'),
('Cardboard', 15, 'kg', 0.3,  4.5, 'Manouba',   36.8150, 10.0950, 'Jeu', '09:00 - 11:00', 'Supérette Nour',      '+21620445566', 'Collecté');