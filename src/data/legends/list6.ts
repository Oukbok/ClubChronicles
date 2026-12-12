// Starspieler Jahrgänge 1960–1969 (Wunsch Pascal 11/2026: ~10 bekannte Gesichter je Geburtsjahrgang).
// Namen verfremdet (nur Anklang); Kurzform `S` mit Sternen und Merkmalen (compact.ts).
// Recherche/Vorbilder ausschließlich in docs/research/legends-jahrgaenge.md.
import type { LegendDef } from './types';
import { S } from './compact';

export const LEGENDS_F: LegendDef[] = [
  // --- 1960 ---
  S('timoumane', 'Mustafa', 'Timoumane', '1960-01-15', 'MAR', 'OM', 'ZM', 'R', 'kuenstler', 2.5, 175),
  S('zengarini', 'Valerio', 'Zenucci', '1960-04-28', 'ITA', 'TW', '', 'R', 'reflex', 3.5, 188, 's'),
  S('beinhauer', 'Udo', 'Beiling', '1960-09-26', 'GER', 'OM', 'ZM', 'R', 'regisseur', 2.5, 179, 'u'),
  S('carequinha', 'Antoninho', 'Carequinha', '1960-10-05', 'BRA', 'MS', 'HS', 'R', 'torjaeger', 3.5, 179, 'i'),
  // --- 1961 ---
  S('beardmoor', 'Philip', 'Beardmoor', '1961-01-18', 'ENG', 'HS', 'OM', 'R', 'kuenstler', 3, 173, 'p'),
  S('bachwaldner', 'Gerold', 'Bachwaldner', '1961-01-24', 'GER', 'IV', 'DM', 'R', 'vorstopper', 3, 186, 'r'),
  S('higinovaldo', 'Josias', 'Higares', '1961-09-19', 'BRA', 'RV', '', 'R', 'aussen', 2.5, 176, 'u'),
  S('rushworth', 'Ivor', 'Rusford', '1961-10-20', 'WAL', 'MS', '', 'R', 'torjaeger', 3.5, 180),
  S('zubiaurrena', 'Aitor', 'Zubiaurrena', '1961-10-23', 'ESP', 'TW', '', 'R', 'mitspielend', 3.5, 186, 'Lc'),
  S('alemaozinho', 'Ricardinho', 'Rogães', '1961-11-22', 'BRA', 'ZM', 'DM', 'R', 'antreiber', 3, 177),
  S('ernsting', 'Reinhold', 'Ernbach', '1961-12-31', 'DDR', 'OM', 'HS', 'R', 'regisseur', 2.5, 176, 't'),
  // --- 1962 ---
  S('houlihan', 'Rory', 'Houlihan', '1962-01-09', 'IRL', 'ZM', 'RM', 'R', 'antreiber', 2.5, 170),
  S('grunenwald', 'Gérard', 'Grier', '1962-01-25', 'BEL', 'IV', 'RV', 'R', 'vorstopper', 2.5, 186),
  S('ruggerotti', 'Osvaldo', 'Ruggerotti', '1962-01-26', 'ARG', 'IV', '', 'R', 'vorstopper', 3, 181, 'a'),
  S('amorosini', 'Manolo', 'Amot', '1962-02-01', 'FRA', 'RV', 'LV', 'R', 'aussen', 3, 172),
  S('pearceford', 'Stanley', 'Peason', '1962-04-24', 'ENG', 'LV', '', 'L', 'aussen', 3, 178, 'rn'),
  S('dziekanowicz', 'Damian', 'Dziekanowicz', '1962-09-30', 'POL', 'MS', 'HS', 'R', 'kuenstler', 2.5, 180, 'u'),
  S('burrachuela', 'Javier', 'Burrachuela', '1962-10-09', 'ARG', 'OM', 'ZM', 'R', 'antreiber', 3, 173),
  S('van-aerlemans', 'Bert', 'van Aerkens', '1962-12-08', 'NED', 'RV', '', 'R', 'aussen', 2.5, 178, 't'),
  // --- 1963 ---
  S('koemanders', 'Rinus', 'Koehuis', '1963-03-21', 'NED', 'LIB', 'IV DM', 'R', 'libero', 4, 182, 'n'),
  S('michelena', 'Miguelón', 'Migera', '1963-03-23', 'ESP', 'RM', 'ZM', 'R', 'antreiber', 3.5, 180, 't'),
  S('detarffy', 'László', 'Détárffy', '1963-04-24', 'HUN', 'OM', 'HS', 'R', 'kuenstler', 3, 176, 'uv'),
  S('bwalyanda', 'Kalunga', 'Bwé', '1963-08-16', 'ZAM', 'OM', 'HS', 'R', 'kuenstler', 3, 172),
  S('yekinwale', 'Rasheed', 'Yekinwale', '1963-10-23', 'NGA', 'MS', '', 'R', 'wandspieler', 3, 186),
  S('dungarelli', 'Carlinho', 'Dunães', '1963-10-31', 'BRA', 'DM', 'ZM', 'R', 'abraeumer', 3.5, 176, 'a'),
  S('barnesley', 'Jordan', 'Barby', '1963-11-07', 'ENG', 'LA', 'OM', 'L', 'dribbler', 3.5, 180, '', 'westafrika'),
  S('bergamaschi', 'Gianfranco', 'Bergamaschi', '1963-12-22', 'ITA', 'RV', 'IV LIB', 'R', 'vorstopper', 3.5, 182, 'Lt'),
  // --- 1964 ---
  S('protasenko', 'Oleksandr', 'Protasenko', '1964-02-04', 'UKR', 'MS', '', 'R', 'torjaeger', 3, 182),
  S('oliveirense', 'Betinho', 'Oliveirense', '1964-02-16', 'BRA', 'MS', 'HS', 'R', 'torjaeger', 3.5, 176, 'f'),
  S('polsterhofer', 'Tobias', 'Polsling', '1964-03-10', 'AUT', 'MS', '', 'R', 'wandspieler', 3, 187, 'L'),
  S('viallardi', 'Gianmarco', 'Viallardi', '1964-07-09', 'ITA', 'MS', 'HS', 'R', 'torjaeger', 3.5, 180),
  S('bertholdtrau', 'Tobias', 'Bertstätter', '1964-11-12', 'GER', 'RV', 'IV', 'R', 'vorstopper', 3, 185),
  S('mancinelli', 'Renato', 'Mancinelli', '1964-11-27', 'ITA', 'HS', 'OM', 'R', 'kuenstler', 3.5, 182),
  // --- 1965 ---
  S('oliveirinha', 'Roberto', 'Oliveirinha', '1965-05-15', 'BRA', 'OM', 'ZM', 'R', 'regisseur', 3.5, 189),
  S('chilavarria', 'Juan Ramón', 'Chilavarría', '1965-07-27', 'PAR', 'TW', '', 'L', 'mitspielend', 3, 188, 'sa'),
  S('thomaschke', 'Andrej', 'Thinger', '1965-09-07', 'DDR', 'HS', 'LA OM', 'R', 'dribbler', 3, 174),
  S('skuhrovsky', 'Tadeáš', 'Skuhrovský', '1965-09-07', 'CZE', 'MS', '', 'R', 'wandspieler', 3, 191),
  S('vazqueron', 'Rafa', 'Vazquerón', '1965-09-25', 'ESP', 'ZM', 'OM', 'R', 'regisseur', 2.5, 178),
  S('blanchard', 'Lucien', 'Blès', '1965-11-19', 'FRA', 'IV', 'LIB', 'R', 'libero', 3.5, 192, 'c'),
  S('walkerdine', 'Dean', 'Walstone', '1965-11-26', 'ENG', 'IV', '', 'R', 'vorstopper', 2.5, 180, '', 'westafrika'),
  // --- 1966 ---
  S('scifonetti', 'Ettore', 'Scès', '1966-02-19', 'BEL', 'OM', 'ZM', 'R', 'regisseur', 3.5, 175),
  S('futrinho', 'Pedro', 'Futrinho', '1966-02-28', 'POR', 'LA', 'RA OM', 'L', 'dribbler', 3.5, 170, 'i'),
  S('dollberg', 'Torsten', 'Dolsen', '1966-04-09', 'DDR', 'OM', 'ZM', 'R', 'kuenstler', 3, 178, 'i'),
  S('taffarinho', 'Cláudinho', 'Taffarinho', '1966-05-08', 'BRA', 'TW', '', 'R', 'reflex', 3, 182),
  S('zolanetti', 'Gianmario', 'Zolone', '1966-07-05', 'ITA', 'HS', 'OM', 'R', 'kuenstler', 3.5, 168, 'Lp'),
  S('higueron', 'Raúl', 'Higuerón', '1966-08-27', 'COL', 'TW', '', 'R', 'mitspielend', 3, 175, 'vs'),
  S('adamstone', 'Trevor', 'Adamore', '1966-10-10', 'ENG', 'IV', '', 'R', 'vorstopper', 3.5, 191, 'tu'),
  // --- 1967 ---
  S('canigliano', 'Carmelo', 'Canigliano', '1967-01-09', 'ARG', 'MS', 'RA', 'R', 'sprinter', 3.5, 175, 'u'),
  S('zamorategui', 'Ignacio', 'Zamorátegui', '1967-01-18', 'CHI', 'MS', '', 'R', 'wandspieler', 3.5, 178, 'a'),
  S('miurasaki', 'Kazuhiro', 'Miov', '1967-02-26', 'JPN', 'MS', 'HS', 'R', 'torjaeger', 2.5, 177, 'Lp'),
  S('wintersma', 'Arnold', 'Winsma', '1967-03-01', 'NED', 'ZM', 'RV', 'R', 'antreiber', 2.5, 177, '', 'westafrika'),
  S('gascoyneham', 'Paddy', 'Gascoyneham', '1967-05-27', 'ENG', 'OM', 'ZM', 'R', 'kuenstler', 4, 178, 'uiv'),
  S('kostadinski', 'Emanuil', 'Kostadinski', '1967-08-12', 'BUL', 'MS', 'RA', 'R', 'sprinter', 3, 177),
  S('popesculescu', 'Grigore', 'Poparue', '1967-10-09', 'ROU', 'IV', 'DM', 'R', 'libero', 3, 188),
  // --- 1968 ---
  S('silvanildo', 'Marcos', 'Silelo', '1968-01-12', 'BRA', 'DM', '', 'R', 'abraeumer', 3, 177, 'c'),
  S('hierrezuelo', 'Federico', 'Hierrezuelo', '1968-03-23', 'ESP', 'IV', 'DM', 'R', 'libero', 3.5, 187, 'n'),
  S('strunzinger', 'Timo', 'Strkamp', '1968-04-25', 'GER', 'DM', 'RV', 'R', 'abraeumer', 2.5, 180, 'i'),
  S('bierholzer', 'Olaf', 'Bierholzer', '1968-05-01', 'GER', 'MS', '', 'L', 'wandspieler', 3, 191, 'l'),
  S('effenburger', 'Steffen', 'Effenburger', '1968-08-02', 'GER', 'ZM', 'OM', 'R', 'antreiber', 3.5, 188, 'sa'),
  S('mostowenko', 'Alexej', 'Mostowenko', '1968-08-22', 'RUS', 'OM', '', 'R', 'kuenstler', 3, 172),
  S('desailleres', 'Maurice', 'Desaillères', '1968-09-07', 'FRA', 'IV', 'DM', 'R', 'vorstopper', 4, 186, 'r', 'westafrika'),
  S('bobanovic', 'Zdravko', 'Bobenko', '1968-10-08', 'CRO', 'ZM', 'OM', 'R', 'regisseur', 3.5, 186),
  S('deschanelle', 'Damien', 'Deschanelle', '1968-10-15', 'FRA', 'DM', 'ZM', 'R', 'abraeumer', 3.5, 174, 'cn'),
  S('suarenas', 'Cristian', 'Suarenas', '1968-12-17', 'MEX', 'IV', 'LIB', 'R', 'vorstopper', 2.5, 178, 'L'),
  // --- 1969 ---
  S('prosinkovic', 'Ranko', 'Prosinković', '1969-01-12', 'CRO', 'OM', 'ZM', 'L', 'regisseur', 3.5, 179, 'u'),
  S('hongsang', 'Myung-ho', 'Hongsang', '1969-02-12', 'KOR', 'LIB', 'IV', 'R', 'libero', 3, 181, 'c'),
  S('daeizadeh', 'Ahmad', 'Daouni', '1969-03-21', 'IRN', 'MS', '', 'R', 'wandspieler', 3, 192, 'L'),
  S('postiguera', 'Luciano', 'Postiguera', '1969-06-01', 'MEX', 'MS', '', 'R', 'torjaeger', 2.5, 178),
  S('redondilla', 'Federico', 'Redondilla', '1969-06-06', 'ARG', 'DM', 'ZM', 'L', 'regisseur', 4, 186, 'i'),
  S('chapuyron', 'Sébastien', 'Chapuyron', '1969-06-28', 'SUI', 'MS', '', 'R', 'torjaeger', 3, 180),
  S('lehmkuhl', 'Jan', 'Lehmkuhl', '1969-11-10', 'GER', 'TW', '', 'R', 'mitspielend', 3.5, 190, 'Lv'),
  S('brolinder', 'Torbjörn', 'Brogren', '1969-11-29', 'SWE', 'HS', 'OM', 'R', 'kuenstler', 3, 172, 'ik'),
];
