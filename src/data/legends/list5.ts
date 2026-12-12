// Starspieler Jahrgänge 1955–1959 (Wunsch Pascal 11/2026: ~10 bekannte Gesichter je Geburtsjahrgang).
// Namen verfremdet (nur Anklang); Kurzform `S` mit Sternen und Merkmalen (compact.ts).
// Recherche/Vorbilder ausschließlich in docs/research/legends-jahrgaenge.md.
import type { LegendDef } from './types';
import { S } from './compact';

export const LEGENDS_E: LegendDef[] = [
  // --- 1955 ---
  S('contessi', 'Brunello', 'Contessi', '1955-03-13', 'ITA', 'RA', 'RM', 'L', 'dribbler', 3.5, 169, 't'),
  S('hoffhausen', 'Matthias', 'Hoffhausen', '1955-03-22', 'DDR', 'LA', 'MS', 'L', 'sprinter', 2.5, 176, 't'),
  S('susnjevic', 'Sefik', 'Sušnjević', '1955-04-13', 'YUG', 'OM', 'HS', 'R', 'kuenstler', 3.5, 178, 'v'),
  S('cerezinho', 'Tonico', 'Cerezinho', '1955-04-21', 'BRA', 'ZM', 'DM', 'R', 'regisseur', 3.5, 184, 'L'),
  S('hansford', 'Angus', 'Hansford', '1955-06-13', 'SCO', 'IV', 'LIB', 'R', 'libero', 3.5, 188, 'c'),
  S('tiganelle', 'Julien', 'Tiganelle', '1955-06-23', 'FRA', 'ZM', 'DM', 'R', 'antreiber', 3.5, 168, 'L', 'westafrika'),
  S('bossignac', 'Maxence', 'Bossignac', '1955-06-26', 'FRA', 'IV', 'LV', 'R', 'vorstopper', 3, 185, 'c'),
  S('valdanetti', 'Julio', 'Valdanetti', '1955-10-04', 'ARG', 'MS', 'HS', 'R', 'wandspieler', 3, 186, 'p'),
  S('brieghofer', 'Heinz-Pit', 'Brieghofer', '1955-10-11', 'GER', 'LV', 'ZM', 'L', 'aussen', 3.5, 188, 'r'),
  // --- 1956 ---
  S('brandsema', 'Evert', 'Brandsema', '1956-02-03', 'NED', 'IV', 'DM', 'R', 'vorstopper', 2.5, 183),
  S('forstenau', 'Bertold', 'Förstenau', '1956-05-03', 'GER', 'LV', 'IV', 'R', 'vorstopper', 2.5, 178, 't'),
  S('eigenhagen', 'Lothwin', 'Eigenhagen', '1956-07-16', 'DDR', 'OM', 'ZM', 'R', 'regisseur', 2.5, 180, 'w'),
  S('wilkerton', 'Rhys', 'Wilkerton', '1956-09-14', 'ENG', 'ZM', 'DM', 'R', 'regisseur', 3, 173, 'c'),
  S('arnesgaard', 'Finn', 'Arnesgaard', '1956-09-30', 'DEN', 'OM', 'ZM', 'R', 'kuenstler', 3, 178, 'w'),
  S('van-breukhoven', 'Henk', 'van Breukhoven', '1956-10-04', 'NED', 'TW', '', 'R', 'reflex', 3, 190, 'L'),
  S('vercammen', 'Freddy', 'Vercammen', '1956-10-28', 'BEL', 'LM', 'OM', 'L', 'dribbler', 3, 168),
  S('allroggen', 'Klemens', 'Allroggen', '1956-12-05', 'GER', 'MS', 'HS', 'L', 'torjaeger', 3.5, 180),
  // --- 1957 ---
  S('strachley', 'Graham', 'Strachley', '1957-02-09', 'SCO', 'RM', 'ZM', 'R', 'antreiber', 3, 168, 'aL'),
  S('ceulenberg', 'Jef', 'Ceulenberg', '1957-02-28', 'BEL', 'OM', 'MS', 'R', 'antreiber', 3.5, 189, 't'),
  S('collavetti', 'Fausto', 'Collavetti', '1957-05-09', 'ITA', 'IV', '', 'R', 'vorstopper', 3, 182),
  S('aleixandre', 'Edinho', 'Aleixandre', '1957-05-25', 'BRA', 'LA', 'OM', 'L', 'sprinter', 3, 175, 'u'),
  S('mollering', 'Hanno', 'Möllering', '1957-07-27', 'GER', 'OM', 'ZM', 'L', 'kuenstler', 3, 180, 'i'),
  S('augstaller', 'Konrad', 'Augstaller', '1957-09-26', 'GER', 'LIB', 'IV', 'R', 'libero', 3, 182, 'tL'),
  S('cabrinelli', 'Antonello', 'Cabrinelli', '1957-10-08', 'ITA', 'LV', 'LM', 'L', 'aussen', 3.5, 178, 's'),
  S('hoddleston', 'Glyn', 'Hodwell', '1957-10-27', 'ENG', 'OM', 'ZM', 'R', 'regisseur', 3.5, 183, 'u'),
  // --- 1958 ---
  S('lerbjerg', 'Steen', 'Lerbjerg', '1958-02-01', 'DEN', 'ZM', 'DM', 'L', 'antreiber', 3, 177, 'w'),
  S('bessonenko', 'Vadim', 'Bessonenko', '1958-03-05', 'UKR', 'DM', 'RV IV', 'R', 'abraeumer', 3, 178),
  S('uribarren', 'Jorge', 'Uribarren', '1958-05-09', 'PER', 'OM', 'ZM', 'R', 'kuenstler', 2.5, 172, 'u'),
  S('hermeling', 'Heiner', 'Hermeling', '1958-03-28', 'SUI', 'ZM', 'OM', 'R', 'regisseur', 3, 178),
  S('vujadinovic', 'Safet', 'Vujadinović', '1958-08-26', 'YUG', 'RA', 'MS', 'R', 'sprinter', 2.5, 176),
  S('senorans', 'Jorge', 'Antero', '1958-08-26', 'ESP', 'ZM', 'OM', 'R', 'antreiber', 2.5, 174),
  S('sansworth', 'Kevin', 'Sansworth', '1958-09-26', 'ENG', 'LV', '', 'L', 'aussen', 3, 168),
  S('madjerane', 'Rachid', 'Madimi', '1958-12-15', 'ALG', 'MS', 'HS', 'R', 'kuenstler', 3.5, 178),
  // --- 1959 ---
  S('gallegues', 'Roberto', 'Gallegués', '1959-02-08', 'ESP', 'DM', 'IV', 'R', 'abraeumer', 2.5, 180, 't'),
  S('chalaninho', 'Filipe', 'Chalaninho', '1959-02-10', 'POR', 'LM', 'OM', 'L', 'dribbler', 3, 170, 'i'),
  S('demjanchuk', 'Andrij', 'Demjanchuk', '1959-02-19', 'UKR', 'LV', 'LM', 'L', 'aussen', 3, 180),
  S('leandrinho', 'Leonardo', 'Leandrinho', '1959-03-17', 'BRA', 'RV', 'IV', 'R', 'aussen', 3, 180, 'i'),
  S('pazmino', 'Rodrigo', 'Peño', '1959-08-08', 'URU', 'OM', 'LA', 'L', 'kuenstler', 2.5, 171, 'w'),
  S('diazinho', 'Rafael', 'Díero', '1959-08-29', 'ARG', 'MS', '', 'L', 'torjaeger', 3, 172, 'w'),
  S('hysander', 'Göran', 'Hysander', '1959-10-30', 'SWE', 'IV', '', 'R', 'vorstopper', 2.5, 186),
  S('mcgrattery', 'Patrick', 'McGrattery', '1959-12-04', 'IRL', 'IV', 'DM', 'R', 'vorstopper', 3, 188, 'iu', 'westafrika'),
];
