"""Linien, Fugen, Leisten und Lampen für die Halle von MCP_Dodgeball. Nutzt die Werkzeuge aus make_assets.py, alles selbst gemacht.
Die Maße müssen zu plugins/dodgeball-plugin/src/Core/Arena.cs passen: Achteck, 42 breit, 12 hoch."""
import math, os, types
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(os.path.join(HERE, 'make_assets.py'), encoding='utf-8').read()
A = types.ModuleType('werkzeuge'); A.__file__ = os.path.join(HERE, 'make_assets.py'); exec(SRC[:SRC.index("\npalette(); hen(")], A.__dict__)   # ohne die letzten Aufrufe, sonst entstehen alle Dateien neu
M = A.M; C = A.NAMES[0]; HALF, HIGH = 21, 12; T8 = math.tan(math.pi/8)

def ring(m, r, breit, y, n=64):
    for i in range(n): a = 2*math.pi*i/n; m.box((2*r*math.tan(math.pi/n)*1.02, .02, breit), C, (r*math.sin(a), y, r*math.cos(a)), (0, math.degrees(a), 0))
def achteck(m, r, hoch, breit, y):
    for i in range(8): a = math.pi*i/4; m.box((2*r*T8+breit*.4, hoch, breit), C, (r*math.sin(a), y, r*math.cos(a)), (0, math.degrees(a), 0))
def halb(x):   # halbe Länge einer Linie quer durch das Achteck im Abstand x von der Mitte
    return min(HALF, HALF*math.sqrt(2)-abs(x))

# Etwas erhaben und breit: Flache, schmale Linien zerfallen in der Ferne in Striche
m = M(); ring(m, 3, .25, .04); ring(m, .25, .5, .04, 24); achteck(m, 18, .02, .25, .04); m.save('db_linien')
m = M()        # Fugen alle 3 Einheiten: Damit schätzt man Abstände
for i in range(-6, 7): x = i*3; m.box((.09, .012, 2*halb(x)), C, (x, .006, 0)); m.box((2*halb(x), .012, .09), C, (0, .006, x))
m.save('db_fugen')
m = M()        # Leisten an den Wänden, Pfosten in den Ecken
for y in (.15, 4, 8, HIGH-.15): achteck(m, HALF-.06, .3, .12, y)
for i in range(8): a = math.pi*(i+.5)/4; r = HALF/math.cos(math.pi/8)-.15; m.box((.5, HIGH, .3), C, (r*math.sin(a), HIGH/2, r*math.cos(a)), (0, math.degrees(a), 0))
m.save('db_leisten')
m = M()        # Lampen unter der Decke
for i in range(4): a = math.pi*i/2+math.pi/4; m.box((5, .12, .5), C, (11*math.sin(a), HIGH-.1, 11*math.cos(a)), (0, math.degrees(a), 0))
m.box((3, .12, 3), C, (0, HIGH-.1, 0)); m.save('db_lampen')
