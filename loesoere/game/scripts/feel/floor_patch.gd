class_name FloorPatch
extends Node3D
## Something on the floor that makes a difference to whoever steps, runs or falls there. What it does is read out of the
## table in Substances; here is only where it lies, for how long, and what it looks like.

enum Kind { SHARDS, WATER, HOT, LITTER, SHEETS, CORD }
const SUBSTANCE := {Kind.SHARDS: Substances.GLASS, Kind.WATER: Substances.WATER, Kind.HOT: Substances.HEAT, Kind.LITTER: Substances.LITTER,
	Kind.SHEETS: Substances.PAPER, Kind.CORD: Substances.CORD}
const RUNS := 2.4                 ## faster than this he runs, m/s
const AGAIN := 60                 ## ticks before the same one can be caught by it again
const CORD_R := 0.18
const MOST := 24                  ## patches in the room; the oldest go

var kind := Kind.SHARDS
var radius := 0.9
var life := 20.0
var fall_ns := 0.0
var to := Vector3.ZERO            ## a cord: from here to there (world)
var by: Node3D                    ## whoever made it
var prop_id: StringName           ## and with what
var color := Color(0.7, 0.7, 0.7)
var spares_player := false
var _caught := {}


## Puts one down at `at`. `o`: life, fall_ns, to, by, prop_id, color, spares_player.
static func lay(room: Node3D, k: Kind, at: Vector3, r: float, o := {}) -> FloorPatch:
	if room == null:
		return null
	var p := FloorPatch.new()
	p.kind = k
	p.radius = r
	for key: String in o:
		p.set(key, o[key])
	room.add_child(p)
	p.global_position = _inside(room, at.slide(Vector3.UP), r if k != Kind.CORD else 0.0)
	PatchLook.dress(p)
	Substances.settle(p)
	var all := room.get_tree().get_nodes_in_group("patches")
	if all.size() > MOST:
		(all[0] as FloorPatch).life = 0.0
	return p


## What goes to pieces against a wall lies on this side of it, all of it.
static func _inside(room: Node3D, at: Vector3, r: float) -> Vector3:
	var from := at + Vector3.UP * 0.3
	for d: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		var wall := room.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + d * r, Layers.WORLD))
		if not wall.is_empty():
			at += (wall["position"] as Vector3) - (from + d * r)
	return at


## `a` has just had what laid it: it does nothing to him for a second.
func spare(a: Actor) -> void:
	_caught[a] = _tick


func substance() -> int:
	return SUBSTANCE[kind]


func _ready() -> void:
	add_to_group("patches")


## Is `at` in it, or closer than `more` to it?
func near(at: Vector3, more := 0.0) -> bool:
	var flat := at.slide(Vector3.UP)
	if kind == Kind.CORD:
		return Geometry3D.get_closest_point_to_segment(flat, global_position, to.slide(Vector3.UP)).distance_to(flat) < CORD_R + more
	return flat.distance_to(global_position.slide(Vector3.UP)) < radius + more


func _physics_process(delta: float) -> void:
	life -= delta
	if life <= 0.0:
		queue_free()
		return
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a.is_down() or a.dead or spares_player and a is Player or _caught.get(a, -AGAIN) > _tick - AGAIN or not near(a.global_position):
			continue
		var v := Vector3.ZERO if a.runner.active() else a.velocity.slide(Vector3.UP)      # the step into a blow is no run
		var what := Substances.meet(substance(), Substances.RUN) if v.length() > RUNS else Substances.Effect.NOTHING
		if what == Substances.Effect.NOTHING:
			what = Substances.meet(substance(), Substances.FOOT)
		match what:
			Substances.Effect.SLIPS: a.slip(v)
			Substances.Effect.TRIPS: a.trip(v)
			Substances.Effect.BURNS: a.hop_from(global_position)
			_: continue
		_caught[a] = _tick
		caught.emit(a)
	_tick += 1

var _tick := 0
signal caught(who: Actor)


## Extra harm for a body that lands at `at`.
static func fall_ns_at(tree: SceneTree, at: Vector3) -> float:
	var ns := 0.0
	for n in tree.get_nodes_in_group("patches"):
		var p := n as FloorPatch
		if Substances.meet(p.substance(), Substances.FALL) != Substances.Effect.NOTHING and p.near(at):
			ns = maxf(ns, p.fall_ns)
	return ns
