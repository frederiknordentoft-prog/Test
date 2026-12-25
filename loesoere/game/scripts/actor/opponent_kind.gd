class_name OpponentKind
extends Resource
## What sets one kind of opponent apart from another. How he uses it is up to Brain; what he wears, to Clothes.

const DIR := "res://data/kinds/"
const OFFICE := &"kontormand"
@export var id: StringName
@export var display_name := ""
@export var max_ns := 260.0
@export var pace := 1.0                      ## against the office man
@export var main := Color(0.2, 0.3, 0.42)
@export var joints := Color(0.75, 0.2, 0.16)
@export var stance := Vector2.ZERO           ## how he carries himself: leaning ahead (degrees) and down in the knees (m)
@export var jab := &"foe_jab"
@export var swing := &"foe_swing"
@export var swings := 0.45                   ## how often it is the big one
@export var wants: Array[Defs.Grip] = []     ## things he looks for, the best first
@export var most_kg := 8.0
@export var throws := 0.0                    ## how often he means to throw what he picks up, not strike with it
@export var guards := false                  ## holds it up in front of him
@export var lifts := false                   ## carries it over his head
@export var timid := false
static var _all := {}


static func of(kind: StringName) -> OpponentKind:
	if not _all.has(kind):
		_all[kind] = load(DIR + kind + ".tres") as OpponentKind
	return _all[kind]


static func clear() -> void:
	_all.clear()
