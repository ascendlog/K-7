// Alle Level. Karte: . = Abgrund, # = Plattform, * = Energiezelle, S = Start
// dir = Blickrichtung am Start (N oben, O rechts, S unten, W links)
// loesung / programm: F = vor, L = links, R = rechts, 3(...) = Schleife

export const MISSIONS = [
  { task: 'Fahr zur grünen Energiezelle.',
    dir: 'O', map: ['S##*'], cmds: 'F', max: 5, loesung: 'FFF' },
  { task: 'Um die Ecke. Nach dem Drehen musst du noch fahren.',
    dir: 'O', map: ['....*', '....#', 'S####'], cmds: 'FLR', max: 9, loesung: 'FFFFLFF' },
  { task: 'Zickzack. Links und rechts gelten aus der Sicht von K-7.',
    dir: 'O', map: ['..##*', '..#..', 'S##..'], cmds: 'FLR', max: 10, loesung: 'FFLFFRFF' },
  { task: 'Der Bogen. Achtung, wenn K-7 auf dich zufährt!',
    dir: 'N', map: ['###..', '#.#..', '#.##*', 'S....'], cmds: 'FLR', max: 14, loesung: 'FFFRFFRFFLFF' },
  { task: 'Zwei Energiezellen. Hol beide.',
    dir: 'N', map: ['*###*', '..#..', '..S..'], cmds: 'FLR', max: 14, loesung: 'FFLFFRRFFFF' },
  { task: 'Langer Gang, wenig Speicher. Nimm die Schleife.',
    dir: 'O', map: ['S#####*'], cmds: 'FW', max: 2, loesung: '6(F)' },
  { task: 'Rundkurs mit drei Zellen. Was wiederholt sich?',
    dir: 'O', map: ['*###*', '#...#', '#...#', '#...#', 'S###*'], cmds: 'FLRW', max: 7, loesung: '3(FFFFL)' },
  { task: 'Die Treppe. Finde das Muster.',
    dir: 'O', map: ['....*', '...##', '..##.', '.##..', 'S#...'], cmds: 'FLRW', max: 5, loesung: '4(FLFR)' },
];

export const DEBUG = [
  { task: 'K-7 stürzt ab. Finde den falschen Befehl.',
    dir: 'O', map: ['..*', '..#', 'S##'], cmds: 'FLR', max: 6, programm: 'FFRFF', loesung: 'FFLFF' },
  { task: 'Hier ist etwas zu viel.',
    dir: 'O', map: ['..*', '..#', '..#', 'S##'], cmds: 'FLR', max: 8, programm: 'FFFLFFF', loesung: 'FFLFFF' },
  { task: 'Hier fehlt etwas.',
    dir: 'O', map: ['S##..', '..#..', '..##*'], cmds: 'FLR', max: 9, programm: 'FFRFLFF', loesung: 'FFRFFLFF' },
  { task: 'K-7 bleibt zu früh stehen. Zähl die Felder.',
    dir: 'O', map: ['S#####*'], cmds: 'FW', max: 3, programm: '4(F)', loesung: '6(F)' },
  { task: 'Der Fehler steckt in der Schleife.',
    dir: 'O', map: ['*###*', '#...#', '#...#', '#...#', 'S###*'], cmds: 'FLRW', max: 7, programm: '3(FFFFR)', loesung: '3(FFFFL)' },
  { task: 'Profi-Aufgabe: Hier sind zwei Fehler.',
    dir: 'O', map: ['....*', '...##', '..##.', '.##..', 'S#...'], cmds: 'FLRW', max: 6, programm: '3(FLFL)', loesung: '4(FLFR)' },
];

export const PRACTICE = {
  straight: { task: 'Training: geradeaus', dir: 'O', map: ['S#*'], cmds: 'F', max: 4 },
  corner: { task: 'Training: um die Ecke', dir: 'O', map: ['.*', 'S#'], cmds: 'FLR', max: 5 },
};
