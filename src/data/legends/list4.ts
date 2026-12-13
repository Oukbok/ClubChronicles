// Starspieler 133–152 (Wunsch Pascal 11/2026: mehr Verteidiger und Torhüter aus vielen
// Ländern, ausgewogen über die Jahrzehnte). Aufbau wie list1.ts;
// Vorbilder nur in docs/research/legends.md.
import { L, type LegendDef } from './types';

export const LEGENDS_D: LegendDef[] = [
  // --- Jahrgänge der 1940er ---
  L('figuermonte', 'Eladio', 'Figuermonte', '1946-10-25', 'CHI', 'IV', ['LIB'], 'R', 'libero', 90, 185, [0.0, 0.7], [90, 92, 20, 65, 88, 85, 75], [75, 55, 70, 60, 70, 70]),
  L('tomaszkiewicz', 'Jacek', 'Tomaszkiewicz', '1948-01-09', 'POL', 'TW', [], 'R', 'reflex', 88, 191, [-0.2, 0.3], [82, 90, 25, 60, 82, 80, 65], [85, 45, 85, 30, 60, 70]),
  // --- Jahrgänge der 1950er ---
  L('scirelli', 'Gaudenzio', 'Scirelli', '1953-05-25', 'ITA', 'LIB', ['IV'], 'R', 'libero', 91, 178, [0.0, 0.5], [94, 92, 15, 65, 95, 75, 70], [97, 35, 85, 20, 25, 85]),
  L('stieleck', 'Udo', 'Stieleck', '1954-11-15', 'GER', 'LIB', ['DM', 'IV'], 'R', 'libero', 89, 180, [0.2, 0.4], [90, 90, 20, 70, 92, 88, 85], [55, 60, 50, 75, 50, 65]),
  L('nkondalo', 'Théophile', "N'Kondalo", '1955-07-20', 'CMR', 'TW', [], 'R', 'reflex', 89, 184, [-0.3, 0.8], [86, 90, 20, 60, 85, 85, 85], [70, 50, 65, 70, 70, 70]),
  L('foerstemann', 'Kurt-Heinz', 'Förstemann', '1958-07-25', 'GER', 'IV', [], 'R', 'vorstopper', 89, 182, [0.2, 0.0], [92, 92, 30, 65, 90, 85, 70], [85, 50, 75, 35, 40, 75]),
  // --- Jahrgänge der 1960er ---
  L('schmeelbach', 'Preben', 'Schmeelbach', '1963-11-18', 'DEN', 'TW', [], 'L', 'reflex', 92, 191, [-0.4, 0.8], [90, 94, 20, 60, 90, 95, 80], [60, 60, 50, 70, 80, 70]),
  // --- Jahrgänge der 1970er ---
  L('kafunde', 'Celso', 'Kafundé', '1970-06-07', 'BRA', 'RV', ['RM'], 'R', 'aussen', 92, 176, [0.0, 0.9], [90, 92, 15, 75, 92, 88, 85], [70, 55, 65, 70, 70, 80]),
  L('saarloos', 'Egbert', 'van der Saarloos', '1970-10-29', 'NED', 'TW', [], 'R', 'mitspielend', 91, 197, [-0.5, 1.0], [92, 90, 15, 60, 92, 82, 85], [70, 55, 60, 65, 45, 75]),
  L('thurassin', 'Lucien', 'Thurassin', '1972-01-01', 'FRA', 'RV', ['IV'], 'R', 'vorstopper', 91, 185, [0.0, 0.8], [92, 92, 15, 65, 92, 85, 85], [70, 50, 60, 60, 50, 80], 'westafrika'),
  L('carlito', 'Renildo', 'Carlito', '1973-04-10', 'BRA', 'LV', ['LM'], 'L', 'aussen', 92, 168, [0.5, 0.6], [82, 88, 15, 80, 82, 88, 85], [55, 65, 55, 80, 85, 65], 'lateinamerika'),
  L('nestorini', 'Alessio', 'Nestorini', '1976-03-19', 'ITA', 'IV', [], 'R', 'vorstopper', 92, 187, [0.3, 0.3], [92, 90, 55, 70, 90, 80, 70], [85, 50, 85, 30, 40, 75]),
  L('puyarri', 'Carmel', 'Puyarri', '1978-04-13', 'ESP', 'IV', ['RV'], 'R', 'vorstopper', 90, 178, [-0.2, 0.3], [92, 95, 45, 60, 96, 92, 70], [99, 40, 90, 15, 45, 80]),
  // --- Jahrgänge der 1980er ---
  L('terrance', 'Jack', 'Terrance', '1980-12-07', 'ENG', 'IV', [], 'R', 'vorstopper', 90, 187, [0.2, 0.6], [90, 92, 30, 65, 88, 92, 70], [95, 70, 85, 20, 80, 70]),
  L('vidakov', 'Nenad', 'Vidakov', '1981-10-21', 'SRB', 'IV', [], 'R', 'vorstopper', 89, 189, [-0.2, 0.2], [88, 90, 35, 65, 88, 88, 80], [65, 60, 60, 70, 50, 70]),
  L('secharek', 'Pavel', 'Šecharek', '1982-05-20', 'CZE', 'TW', [], 'L', 'reflex', 91, 197, [0.3, 0.6], [92, 90, 40, 70, 95, 85, 85], [80, 55, 60, 65, 40, 75]),
  // --- Jahrgänge der 1990er ---
  L('courtelaine', 'Thierry', 'Courtelaine', '1992-05-11', 'BEL', 'TW', [], 'L', 'reflex', 92, 200, [0.5, 0.7], [88, 88, 30, 75, 88, 92, 85], [45, 70, 45, 80, 75, 70]),
  L('diavolo', 'Rodrigo', 'Diavolo', '1997-05-14', 'POR', 'IV', [], 'R', 'vorstopper', 90, 187, [0.2, 0.4], [90, 92, 20, 75, 95, 90, 85], [70, 60, 60, 70, 55, 70]),
  L('hakkouri', 'Akram', 'Hakkouri', '1998-11-04', 'MAR', 'RV', ['RM', 'LV'], 'R', 'aussen', 89, 181, [0.6, 0.3], [84, 88, 25, 85, 88, 88, 90], [55, 65, 50, 80, 70, 70], 'nordafrika'),
  // --- Jahrgänge der 2000er ---
  L('gvardanic', 'Josip', 'Gvardanić', '2002-01-23', 'CRO', 'IV', ['LV'], 'L', 'libero', 90, 185, [0.5, 0.3], [86, 88, 20, 85, 90, 90, 85], [60, 65, 55, 75, 55, 70]),
];
