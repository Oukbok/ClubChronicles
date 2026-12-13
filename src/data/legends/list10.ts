// Starspieler Jahrgänge 2000–2008 (Wunsch Pascal 11/2026: ~10 bekannte Gesichter je Geburtsjahrgang).
// Namen verfremdet (nur Anklang); Kurzform `S` mit Sternen und Merkmalen (compact.ts).
// Recherche/Vorbilder ausschließlich in docs/research/legends-jahrgaenge.md.
import type { LegendDef } from './types';
import { S } from './compact';

export const LEGENDS_J: LegendDef[] = [
  // --- 1998 ---
  S('mac-allenby', 'Alejandro', 'Mac Allenby', '1998-12-24', 'ARG', 'ZM', 'OM', 'R', 'regisseur', 3.5, 174),
  // --- 1999 ---
  S('riceworth', 'Dylan', 'Richurst', '1999-01-14', 'ENG', 'DM', 'IV', 'R', 'abraeumer', 3.5, 188, 'pr'),
  S('bastonelli', 'Alessio', 'Bastonelli', '1999-04-13', 'ITA', 'IV', 'LV', 'L', 'libero', 3.5, 190),
  // --- 2000 ---
  S('tchoumbou', 'Adrien', 'Tchoumbou', '2000-01-27', 'FRA', 'DM', '', 'R', 'abraeumer', 3.5, 187, '', 'westafrika'),
  S('vlasenovic', 'Dragan', 'Vlasenović', '2000-01-28', 'SRB', 'MS', '', 'L', 'wandspieler', 3.5, 190),
  S('sanchoway', 'Jordon', 'Sanley', '2000-03-25', 'ENG', 'RA', 'LA', 'R', 'dribbler', 3.5, 180, 'v', 'westafrika'),
  S('kulusovac', 'Damir', 'Kulusovac', '2000-04-25', 'SWE', 'RA', 'OM', 'L', 'antreiber', 3, 186),
  S('tonaletti', 'Simone', 'Tonaletti', '2000-05-08', 'ITA', 'DM', 'ZM', 'R', 'regisseur', 3.5, 181),
  S('fodgeley', 'Paul', 'Fodgeley', '2000-05-28', 'ENG', 'OM', 'LA RA', 'L', 'kuenstler', 4, 171, 't'),
  S('kudjoe', 'Mustapha', 'Kudjoe', '2000-08-02', 'GHA', 'OM', 'RA', 'L', 'dribbler', 3.5, 177),
  S('szobotkai', 'Dániel', 'Szobotkai', '2000-10-25', 'HUN', 'OM', 'ZM', 'R', 'antreiber', 3.5, 186),
  S('daviault', 'Alfonso', 'Daviault', '2000-11-02', 'CAN', 'LV', 'LA', 'L', 'aussen', 3.5, 183, 'i', 'westafrika'),
  // --- 2001 ---
  S('mudrenko', 'Mykola', 'Mudrenko', '2001-01-05', 'UKR', 'LA', '', 'R', 'sprinter', 3, 175),
  S('goesinho', 'Rodriguinho', 'Goinho', '2001-01-09', 'BRA', 'RA', 'LA', 'R', 'dribbler', 3.5, 174),
  S('fernandino', 'Elías', 'Fernándino', '2001-01-17', 'ARG', 'ZM', '', 'R', 'regisseur', 3.5, 178),
  S('kvaratsava', 'Kakha', 'Kvaratsava', '2001-02-12', 'GEO', 'LA', '', 'R', 'dribbler', 4, 183),
  S('leeson', 'Kang-min', 'Leqvist', '2001-02-19', 'KOR', 'OM', 'RA', 'L', 'kuenstler', 3, 173),
  S('salinguet', 'Wilfried', 'Salinguet', '2001-03-24', 'FRA', 'IV', '', 'R', 'vorstopper', 3.5, 192, '', 'westafrika'),
  S('kubotani', 'Takehiro', 'Kubani', '2001-06-04', 'JPN', 'RA', 'OM', 'L', 'dribbler', 3, 173),
  S('ramosinho', 'Gustavo', 'Ramelo', '2001-06-20', 'POR', 'MS', '', 'R', 'torjaeger', 3, 185),
  S('sakaria', 'Bukola', 'Sakhurst', '2001-09-05', 'ENG', 'RA', 'LA', 'L', 'dribbler', 4, 178, 'p', 'westafrika'),
  S('caicedonia', 'Marcos', 'Caicares', '2001-11-02', 'ECU', 'DM', 'ZM', 'R', 'abraeumer', 3.5, 178),
  S('olisante', 'Mathis', 'Olisanté', '2001-12-12', 'FRA', 'RA', 'OM', 'L', 'dribbler', 3.5, 184, '', 'westafrika'),
  // --- 2002 ---
  S('adebimpe', 'Kemal', 'Adebimpe', '2002-01-18', 'GER', 'LA', 'MS', 'R', 'sprinter', 3, 180),
  S('palmerston', 'Colin', 'Palfield', '2002-05-06', 'ENG', 'OM', 'RA', 'L', 'kuenstler', 4, 189),
  S('gravenbeek', 'Rayen', 'Gravenbeek', '2002-05-16', 'NED', 'ZM', '', 'R', 'antreiber', 3, 190, '', 'westafrika'),
  S('dokoumbe', 'Jérôme', 'Dokoumbé', '2002-05-27', 'BEL', 'LA', 'RA', 'R', 'dribbler', 3.5, 171, '', 'westafrika'),
  S('mendoncal', 'Nelson', 'Mendonçal', '2002-06-19', 'POR', 'LV', '', 'L', 'aussen', 3.5, 176, 'i'),
  S('ekambite', 'Hubert', 'Ekambité', '2002-06-20', 'FRA', 'MS', '', 'R', 'kuenstler', 3, 190, '', 'westafrika'),
  S('williamsonoba', 'César', 'Willado', '2002-07-12', 'ESP', 'LA', '', 'R', 'sprinter', 3.5, 181, '', 'westafrika'),
  S('barcelon', 'Brandon', 'Barcelon', '2002-09-02', 'FRA', 'LA', '', 'R', 'sprinter', 3, 182, '', 'westafrika'),
  S('fatoume', 'Anssumane', 'Fatoumé', '2002-10-31', 'ESP', 'LA', '', 'R', 'torjaeger', 3.5, 178, 'ie', 'westafrika'),
  S('kamabenga', 'Edmond', 'Kamabenga', '2002-11-10', 'FRA', 'ZM', 'LV', 'L', 'antreiber', 3.5, 182, 'e', 'westafrika'),
  S('garzon', 'Pablo', 'Garzón', '2002-11-25', 'ESP', 'ZM', 'OM', 'R', 'regisseur', 4, 174, 'i'),
  // --- 2003 ---
  S('hjmark', 'Rune', 'Højmark', '2003-02-04', 'DEN', 'MS', '', 'L', 'wandspieler', 3, 191),
  S('simonetti-xan', 'Xander', 'Simonetti', '2003-04-21', 'NED', 'OM', 'LA', 'R', 'dribbler', 3.5, 179, 'e'),
  S('seskovic', 'Bostjan', 'Šešiak', '2003-05-31', 'SVN', 'MS', '', 'R', 'wandspieler', 3.5, 195),
  S('cherkaoui', 'Rachid', 'Cherkaoui', '2003-08-17', 'FRA', 'OM', 'RA', 'B', 'kuenstler', 3.5, 177, 'v'),
  S('baldeiro', 'Andrés', 'Balilla', '2003-10-18', 'ESP', 'LV', '', 'L', 'aussen', 3, 175, '', 'westafrika'),
  S('scalvetti', 'Giacomo', 'Scalvetti', '2003-12-11', 'ITA', 'IV', 'DM', 'R', 'vorstopper', 3, 194, 'i'),
  S('duranguez', 'José', 'Durares', '2003-12-13', 'COL', 'MS', '', 'R', 'wandspieler', 3, 185, 'v'),
  // --- 2004 ---
  S('morenilla', 'Savinio', 'Morenilla', '2004-04-10', 'BRA', 'RA', '', 'L', 'dribbler', 3.5, 176),
  S('pavlovski', 'Aleksej', 'Pavlovski', '2004-05-03', 'GER', 'DM', 'ZM', 'R', 'regisseur', 3, 188),
  S('el-khanbouri', 'Bachir', 'El Khanbouri', '2004-05-10', 'MAR', 'OM', '', 'R', 'kuenstler', 3, 180),
  S('garnelo', 'Agustín', 'Garnelo', '2004-07-01', 'ARG', 'LA', 'RA', 'R', 'sprinter', 3.5, 180),
  S('gavirondo', 'Pablito', 'Gavera', '2004-08-05', 'ESP', 'ZM', '', 'R', 'antreiber', 3.5, 173, 'ia'),
  S('pazzini', 'Nicanor', 'Pero', '2004-09-08', 'ARG', 'OM', '', 'L', 'regisseur', 3, 186),
  S('mokoena', 'Youssef', 'Mokoena', '2004-11-20', 'GER', 'MS', '', 'L', 'torjaeger', 3, 179, 'e', 'westafrika'),
  S('lewisham', 'Ricky', 'Lewford', '2004-11-21', 'ENG', 'RV', 'ZM', 'R', 'aussen', 3, 170),
  // --- 2005 ---
  S('vermeulens', 'Aurel', 'Vermeulens', '2005-02-07', 'BEL', 'ZM', '', 'R', 'regisseur', 3, 179),
  S('guloren', 'Arif', 'Gülören', '2005-02-25', 'TUR', 'OM', 'RA', 'L', 'kuenstler', 3.5, 176, 'e'),
  S('roquinho', 'Victorino', 'Roquinho', '2005-02-28', 'BRA', 'MS', '', 'R', 'torjaeger', 3, 172),
  S('huijbregts', 'Diederik', 'Huijbregts', '2005-04-14', 'ESP', 'IV', '', 'R', 'libero', 3.5, 197),
  S('nusavik', 'Anders', 'Nuström', '2005-04-17', 'NOR', 'LA', '', 'R', 'dribbler', 3, 180, '', 'westafrika'),
  S('mainwaring', 'Kofi', 'Mainwaring', '2005-04-19', 'ENG', 'ZM', 'DM', 'R', 'regisseur', 3, 180, '', 'westafrika'),
  S('telbanou', 'Mattéo', 'Tard', '2005-04-27', 'FRA', 'MS', 'LA', 'R', 'sprinter', 3, 183, '', 'westafrika'),
  S('yldrml', 'Kerem', 'Yıldırımlı', '2005-05-04', 'TUR', 'LA', 'OM', 'R', 'dribbler', 3.5, 185),
  S('doukoure', 'Didier', 'Doukouré', '2005-06-03', 'FRA', 'OM', 'RA', 'R', 'dribbler', 3.5, 181, '', 'westafrika'),
  S('yorobessa', 'Lucas', 'Yorette', '2005-11-13', 'FRA', 'IV', '', 'R', 'vorstopper', 3.5, 190, '', 'westafrika'),
  S('wannerich', 'Pius', 'Wandorf', '2005-12-23', 'GER', 'OM', '', 'L', 'kuenstler', 2.5, 185),
  // --- 2006 ---
  S('echevarrieta', 'Camilo', 'Echevarrieta', '2006-01-02', 'ARG', 'OM', '', 'R', 'kuenstler', 3, 171),
  S('hattink', 'Jordy', 'Hattink', '2006-03-07', 'NED', 'LV', 'IV', 'L', 'aussen', 3, 182, '', 'westafrika'),
  S('zaireebongo', 'Wesley', 'Zaïaud', '2006-03-08', 'FRA', 'ZM', 'DM', 'R', 'antreiber', 3.5, 178, 'e', 'westafrika'),
  S('grayling', 'Albie', 'Grason', '2006-03-12', 'ENG', 'ZM', 'RV', 'R', 'antreiber', 2.5, 182),
  S('mileson', 'Louis', 'Mileson', '2006-05-01', 'ENG', 'ZM', '', 'R', 'antreiber', 2.5, 186),
  S('ouedragobah', 'Ahmed', 'Ouédrago-Bah', '2006-05-09', 'GER', 'ZM', 'OM', 'R', 'antreiber', 2.5, 190, 'i', 'westafrika'),
  S('felipao', 'Endrigo', 'Felipão', '2006-07-21', 'BRA', 'MS', '', 'L', 'torjaeger', 3.5, 173),
  // --- 2007 ---
  S('cubarsell', 'Pol', 'Cubarsell', '2007-01-22', 'ESP', 'IV', '', 'R', 'libero', 3.5, 184),
  S('vusnjevic', 'Lovro', 'Vušnjević', '2007-02-17', 'CRO', 'IV', '', 'R', 'vorstopper', 3, 193),
  S('nwankwere', 'Elliot', 'Nwankwere', '2007-03-21', 'ENG', 'OM', 'RA', 'L', 'kuenstler', 3, 176, '', 'westafrika'),
  S('willianomelo', 'Estevinho', 'Willoso', '2007-04-24', 'BRA', 'RA', '', 'L', 'dribbler', 3.5, 176),
  S('quendanha', 'Giovani', 'Qualho', '2007-04-30', 'POR', 'RA', 'RV', 'L', 'sprinter', 3, 172, '', 'westafrika'),
  S('paezquez', 'Kevin', 'Páarro', '2007-05-04', 'ECU', 'OM', '', 'L', 'kuenstler', 3, 172),
  S('moorcroft', 'Micah', 'Moorcroft', '2007-08-12', 'ENG', 'LA', '', 'L', 'dribbler', 2.5, 172),
  S('mastrantonio', 'Fausto', 'Mastrantonio', '2007-08-14', 'ARG', 'OM', 'RA', 'L', 'kuenstler', 3.5, 176),
  S('bouaddane', 'Anouar', 'Bouaddane', '2007-10-02', 'FRA', 'DM', '', 'R', 'abraeumer', 3, 184),
  // --- 2008 ---
  S('karlsberger', 'Lenny', 'Karkamp', '2008-02-22', 'GER', 'OM', 'RA', 'L', 'kuenstler', 3, 168),
  S('ngumbo', 'Riley', 'Ngumbo', '2008-08-29', 'ENG', 'LA', '', 'R', 'sprinter', 2.5, 175, '', 'westafrika'),
];
