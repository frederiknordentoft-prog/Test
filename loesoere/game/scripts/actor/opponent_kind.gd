class_name OpponentKind
extends Resource
## What sets one kind of opponent apart from another. How he uses it is up to Brain; what he wears, to Clothes.

const DIR := "res://data/kinds/"
const OFFICE := &"kontormand"
@export var id: StringName
@export var display_name := ""
@export var max_ns := 260.0
@export var pace := 1.0                      ## against the office man
@export var main := Color(0.18, 0.42, 0.72)
@export var joints := Color(0.75, 0.2, 0.16)
@export var plates := Color(0.88, 0.92, 0.97)
@export var eyes := Color(0.1, 0.95, 1.0)    ## and every other light on him
@export var aerial := Vector3(0.07, 0.3, -0.05)   ## the middle of it, from the joint of his head, m
@export var back_m := 0.15                   ## so far behind his spine the cells sit, m
@export var stance := Vector2.ZERO           ## how he carries himself: leaning ahead (degrees) and down in the knees (m)
@export var jab := &"foe_jab"
@export var swing := &"foe_swing"
@export var swings := 0.45                   ## how often it is the big one
@export var wants: Array[Defs.Grip] = []     ## things he looks for, the best first
@export var most_kg := 8.0
@export var throws := 0.0                    ## how often he means to throw what he picks up, not strike with it
@export var guards := false                  ## holds it up in front of him
@export var shoots := false                  ## with a pistol, see Marksman. The others only strike with it
@export var lifts := false                   ## carries it over his head
@export var timid := false
@export var dummy := false                   ## stands where he was put, gets up again every time and is nobody's opponent
static var _all := {}


static func of(kind: StringName) -> OpponentKind:
	if not _all.has(kind):
		_all[kind] = load(DIR + kind + ".tres") as OpponentKind
	return _all[kind]


static func clear() -> void:
	_all.clear()
