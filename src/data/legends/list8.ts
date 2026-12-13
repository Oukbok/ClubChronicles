// Starspieler Jahrgänge 1980–1989 (Wunsch Pascal 11/2026: ~10 bekannte Gesichter je Geburtsjahrgang).
// Namen verfremdet (nur Anklang); Kurzform `S` mit Sternen und Merkmalen (compact.ts).
// Recherche/Vorbilder ausschließlich in docs/research/legends-jahrgaenge.md.
import type { LegendDef } from './types';
import { S } from './compact';

export const LEGENDS_H: LegendDef[] = [
  // --- 1975 ---
  S('pernambuquinho', 'Juvenal', 'Pernambuquinho', '1975-01-30', 'BRA', 'ZM', 'OM', 'R', 'regisseur', 3, 178),
  // --- 1978 ---
  S('pizarreta', 'Cristóbal', 'Pizarreta', '1978-10-03', 'PER', 'MS', '', 'R', 'wandspieler', 3, 184, 'L'),
  // --- 1979 ---
  S('howardsen', 'Ted', 'Howley', '1979-03-06', 'USA', 'TW', '', 'R', 'reflex', 3, 190, 'L'),
  // --- 1980 ---
  S('deislinger', 'Severin', 'Deislinger', '1980-01-05', 'GER', 'OM', 'RM', 'R', 'kuenstler', 3.5, 182, 'ik'),
  S('maloudere', 'Fabrice', 'Maloudère', '1980-06-13', 'FRA', 'LM', 'LA', 'L', 'dribbler', 3, 182, '', 'westafrika'),
  S('kuytenburg', 'Daan', 'Kuers', '1980-07-22', 'NED', 'RA', 'MS', 'R', 'antreiber', 3, 184, 'rp'),
  S('cambiazzoruiz', 'Ezequiel', 'Cambiazzo-Ruiz', '1980-08-18', 'ARG', 'DM', 'ZM', 'R', 'abraeumer', 3.5, 180),
  S('rosmaricky', 'Tadeáš', 'Rosmarický', '1980-10-04', 'CZE', 'OM', 'ZM', 'R', 'regisseur', 3.5, 178, 'i'),
  S('colebrook', 'Ashton', 'Colham', '1980-12-20', 'ENG', 'LV', '', 'L', 'aussen', 3.5, 176, 'p', 'westafrika'),
  // --- 1981 ---
  S('dioufane', 'Elimane', 'Hadmba', '1981-01-15', 'SEN', 'MS', 'RA', 'R', 'dribbler', 3, 180, 'u'),
  S('berbatski', 'Dimo', 'Berbatski', '1981-01-30', 'BUL', 'MS', '', 'R', 'kuenstler', 3.5, 189),
  S('parkson', 'Ji-hoon', 'Parkson', '1981-02-25', 'KOR', 'ZM', 'RM', 'R', 'antreiber', 3.5, 178, 'p'),
  S('evrardin', 'Pascal', 'Evrette', '1981-05-15', 'FRA', 'LV', '', 'L', 'aussen', 3, 175, 'L', 'westafrika'),
  S('barovsky', 'Michal', 'Barovský', '1981-10-28', 'CZE', 'MS', '', 'R', 'sprinter', 3, 183),
  S('alonsoarena', 'Xavier', 'Alares', '1981-11-25', 'ESP', 'DM', 'ZM', 'R', 'regisseur', 4, 183, 'p'),
  S('villarejo', 'Daniel', 'Vilales', '1981-12-03', 'ESP', 'MS', 'LA', 'R', 'torjaeger', 4, 175),
  S('savinelli', 'Jacobo', 'Savinelli', '1981-12-11', 'ARG', 'MS', 'HS', 'R', 'sprinter', 3.5, 169),
  // --- 1982 ---
  S('leitaoribas', 'Adelino', 'Leitão-Ribas', '1982-02-17', 'BRA', 'MS', '', 'L', 'wandspieler', 4, 189, 'uk'),
  S('kuranyesz', 'Konstantin', 'Kurányesz', '1982-03-02', 'GER', 'MS', '', 'R', 'wandspieler', 3, 190),
  S('donovanski', 'Logan', 'Donfield', '1982-03-04', 'USA', 'OM', 'RA', 'R', 'kuenstler', 3, 173),
  S('artetxeberri', 'Markel', 'Artetxeberri', '1982-03-26', 'ESP', 'ZM', 'DM', 'R', 'regisseur', 3, 175),
  S('gilardinetti', 'Albano', 'Gilardinetti', '1982-07-05', 'ITA', 'MS', '', 'R', 'torjaeger', 3, 184),
  S('mottarelli', 'Thales', 'Motoni', '1982-08-28', 'ITA', 'DM', 'ZM', 'R', 'regisseur', 3, 187, 'i'),
  S('defoester', 'Jerome', 'Defwood', '1982-10-07', 'ENG', 'MS', '', 'R', 'torjaeger', 3, 170, '', 'westafrika'),
  S('essandoh', 'Mikah', 'Essandoh', '1982-12-03', 'GHA', 'ZM', 'DM', 'R', 'antreiber', 3.5, 178, 'i'),
  // --- 1983 ---
  S('van-der-vaartjes', 'Rutger', 'van der Vaahuis', '1983-02-11', 'NED', 'OM', 'ZM', 'L', 'kuenstler', 3.5, 176),
  S('limeira', 'Pepito', 'Limeira', '1983-02-26', 'POR', 'IV', '', 'R', 'vorstopper', 3.5, 188, 'aL'),
  S('dempsford', 'Clay', 'Dempsford', '1983-03-09', 'USA', 'OM', 'MS', 'R', 'antreiber', 3, 185),
  S('alvarenga', 'Douglas', 'Alvarenga', '1983-05-06', 'BRA', 'RV', 'RM', 'R', 'aussen', 4, 172, 'L'),
  S('tourekou', 'Yacouba', 'Toumba', '1983-05-13', 'CIV', 'ZM', 'DM', 'R', 'antreiber', 4, 189, 'l'),
  S('de-rossetti', 'Danilo', 'De Rossetti', '1983-07-24', 'ITA', 'DM', 'IV', 'R', 'abraeumer', 3.5, 184, 'ta'),
  S('hunterlinck', 'Kees-Jan', 'Hunterlinck', '1983-08-12', 'NED', 'MS', '', 'R', 'torjaeger', 3, 186),
  S('quarteira', 'Rafael', 'Quarteira', '1983-09-26', 'POR', 'RA', 'LA', 'R', 'dribbler', 3.5, 175, 'v'),
  // --- 1984 ---
  S('souzinha', 'Robertinho', 'Souzinha', '1984-01-25', 'BRA', 'LA', 'HS', 'R', 'dribbler', 3.5, 172, 'u'),
  S('tevelino', 'Cristian', 'Tevelino', '1984-02-05', 'ARG', 'MS', 'HS', 'R', 'antreiber', 3.5, 173, 'a'),
  S('torresano', 'Fabián', 'Torondo', '1984-03-20', 'ESP', 'MS', '', 'R', 'sprinter', 4, 186),
  S('mascheretti', 'Jacinto', 'Mascheretti', '1984-06-08', 'ARG', 'DM', 'IV', 'R', 'abraeumer', 3.5, 174, 'c'),
  S('sneijderhof', 'Wouter', 'Snehout', '1984-06-09', 'NED', 'OM', 'ZM', 'R', 'regisseur', 4, 170),
  S('chiellotti', 'Giacomo', 'Chiellotti', '1984-08-14', 'ITA', 'IV', 'LV', 'L', 'vorstopper', 3.5, 187, 'Lr'),
  S('silverio', 'Teodoro', 'Silvério', '1984-09-22', 'BRA', 'IV', '', 'R', 'libero', 4, 183, 'Lc'),
  S('mertenshagen', 'Paul', 'Mertenshagen', '1984-09-29', 'GER', 'IV', '', 'R', 'vorstopper', 3, 198, 'c'),
  S('cazalilla', 'Sergi', 'Cazalilla', '1984-12-13', 'ESP', 'OM', 'ZM', 'B', 'kuenstler', 3.5, 168, 'i'),
  // --- 1985 ---
  S('ribeirao', 'Dênis', 'Ribeirão', '1985-02-28', 'BRA', 'OM', '', 'R', 'kuenstler', 3.5, 173),
  S('diarrasso', 'Laye', 'Diaud', '1985-03-10', 'FRA', 'DM', '', 'R', 'abraeumer', 2.5, 172, 'w', 'westafrika'),
  S('rossano', 'Fernão', 'Rossano', '1985-05-04', 'BRA', 'DM', 'ZM', 'R', 'abraeumer', 3.5, 179, 'L'),
  S('podolskywitt', 'Leon', 'Podolsky-Witt', '1985-06-04', 'GER', 'LA', 'MS', 'L', 'sprinter', 3.5, 182, 's'),
  S('gomezani', 'Maik', 'Gómeier', '1985-07-10', 'GER', 'MS', '', 'R', 'torjaeger', 3.5, 189, 'i'),
  S('ochoterena', 'Gilberto', 'Ochoterena', '1985-07-13', 'MEX', 'TW', '', 'R', 'reflex', 3, 185, 'L'),
  S('navasquillo', 'José', 'Navilla', '1985-11-21', 'ESP', 'RA', 'RV', 'R', 'sprinter', 3, 172, 'L'),
  S('gyamerah', 'Asante', 'Gyamerah', '1985-11-22', 'GHA', 'MS', '', 'R', 'torjaeger', 3, 186),
  // --- 1986 ---
  S('silvasanto', 'Daniel', 'Silares', '1986-01-08', 'ESP', 'OM', 'LA', 'L', 'regisseur', 4, 170, 'p'),
  S('godinero', 'Damián', 'Godales', '1986-02-16', 'URU', 'IV', '', 'R', 'vorstopper', 3.5, 187, 'Ln'),
  S('dzekanovic', 'Emir', 'Džekanović', '1986-03-17', 'BIH', 'MS', '', 'R', 'wandspieler', 3.5, 193, 'L'),
  S('kompaniec', 'Victor', 'Kompaniec', '1986-04-10', 'BEL', 'IV', 'DM', 'R', 'vorstopper', 3.5, 190, 'i', 'westafrika'),
  S('mandzurevic', 'Mladen', 'Mandžurević', '1986-05-21', 'CRO', 'MS', '', 'R', 'wandspieler', 3.5, 190, 'a'),
  S('hondoshi', 'Keita', 'Hondoshi', '1986-06-13', 'JPN', 'OM', 'RA', 'L', 'kuenstler', 3, 182, 'w'),
  S('guardadillo', 'Adrián', 'Guardadillo', '1986-09-28', 'MEX', 'LM', 'LV ZM', 'L', 'antreiber', 3, 169, 'L'),
  S('nanizinho', 'Nuno', 'Nanães', '1986-11-17', 'POR', 'RA', 'LA', 'R', 'dribbler', 3, 175, 'v', 'westafrika'),
  S('llorenzac', 'Hubert', 'Llorenzac', '1986-12-26', 'FRA', 'TW', '', 'R', 'reflex', 3.5, 188),
  // --- 1987 ---
  S('piquerol', 'Guillem', 'Piqondo', '1987-02-02', 'ESP', 'IV', '', 'R', 'libero', 4, 194, 's'),
  S('cavaniello', 'Eduardo', 'Cavueta', '1987-02-14', 'URU', 'MS', '', 'R', 'torjaeger', 3.5, 184, 'p'),
  S('khedimann', 'Selim', 'Khedimann', '1987-04-04', 'GER', 'DM', 'ZM', 'R', 'antreiber', 3.5, 189, 'i'),
  S('obimikelu', 'Jonah', 'Obmba', '1987-04-22', 'NGA', 'DM', '', 'R', 'abraeumer', 3, 188),
  S('fabrequer', 'Cesar', 'Fabrequer', '1987-05-04', 'ESP', 'ZM', 'OM', 'R', 'regisseur', 4, 175),
  S('vidaluce', 'Aurelio', 'Vidilla', '1987-05-22', 'CHI', 'ZM', 'DM', 'R', 'antreiber', 3.5, 180, 'a'),
  S('hamsanek', 'Martin', 'Hamšánek', '1987-07-27', 'SVK', 'OM', 'ZM', 'R', 'kuenstler', 3.5, 183, 't'),
  S('higueron-gus', 'Gustavo', 'Higuerón', '1987-12-10', 'ARG', 'MS', '', 'R', 'torjaeger', 3.5, 184),
  // --- 1988 ---
  S('di-marzetti', 'Ariel', 'Di Marzetti', '1988-02-14', 'ARG', 'RA', 'LA ZM', 'L', 'dribbler', 4, 180),
  S('rakitovac', 'Igor', 'Rakitovac', '1988-03-10', 'CRO', 'ZM', 'OM', 'R', 'regisseur', 3.5, 184),
  S('vieiraosilva', 'Mauricio', 'Viães', '1988-05-12', 'BRA', 'LV', '', 'L', 'aussen', 4, 174),
  S('chicharin', 'Jacinto', 'Chicharín', '1988-06-01', 'MEX', 'MS', '', 'R', 'torjaeger', 3, 175),
  S('aguerrido', 'Saúl', 'Agüerrido', '1988-06-02', 'ARG', 'MS', '', 'R', 'torjaeger', 4, 173),
  S('busquerra', 'Sebastián', 'Busquerra', '1988-07-16', 'ESP', 'DM', '', 'R', 'abraeumer', 4, 189, 'cL'),
  S('boatengsen', 'Joël', 'Boatke', '1988-09-03', 'GER', 'IV', 'RV', 'R', 'vorstopper', 3.5, 192, 'i', 'westafrika'),
  S('sanchetti', 'Alexander', 'Sanchetti', '1988-12-19', 'CHI', 'RA', 'LA MS', 'R', 'dribbler', 3.5, 169, 'aw'),
  // --- 1989 ---
  S('kiwoon', 'Sung-yong', 'Kiwoon', '1989-01-24', 'KOR', 'ZM', 'DM', 'R', 'regisseur', 2.5, 187),
  S('kagemura', 'Shinya', 'Kagemura', '1989-03-17', 'JPN', 'OM', '', 'R', 'kuenstler', 3, 172),
  S('albaredes', 'Joan', 'Albino', '1989-03-21', 'ESP', 'LV', '', 'L', 'aussen', 3.5, 170),
  S('benderich', 'Lukas', 'Benberger', '1989-04-27', 'GER', 'DM', 'RV', 'R', 'abraeumer', 2.5, 184, 'i'),
  S('reusinger', 'Mirko', 'Reudorf', '1989-05-31', 'GER', 'LA', 'OM HS', 'R', 'sprinter', 3.5, 180, 'i'),
  S('balesworth', 'Garrett', 'Balhurst', '1989-07-16', 'WAL', 'LA', 'RA RM', 'L', 'sprinter', 4, 185, 'i'),
  S('sturrock', 'Darren', 'Sturrock', '1989-09-01', 'ENG', 'MS', 'RA', 'L', 'sprinter', 3, 188, 'i', 'westafrika'),
  S('patolino', 'Alessandro', 'Pateiro', '1989-09-02', 'BRA', 'MS', '', 'R', 'sprinter', 3, 179, 'ik'),
];
