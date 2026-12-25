class_name Substances
## What happens where two things meet. One table over pairs: a new substance is a new line, never a special case.

enum { WATER = 1, POWER = 2, GLASS = 4, POWDER = 8, HEAT = 16, LITTER = 32, PAPER = 64, CORD = 128,      # what lies about or hangs in the air
	RUN = 256, FALL = 512, SIGHT = 1024, FOOT = 2048 }                                                     # what people do there
enum Effect { NOTHING, SHOCKS, SLIPS, TRIPS, HURTS, HIDES, BURNS, SETTLES, STEAMS }

const PAIRS := {
	WATER | POWER: Effect.SHOCKS,       ## everybody in the same water gets it
	WATER | RUN: Effect.SLIPS,
	WATER | POWDER: Effect.SETTLES,     ## the wet takes it out of the air
	WATER | HEAT: Effect.STEAMS,        ## and nobody can see through that
	GLASS | FALL: Effect.HURTS,
	POWDER | SIGHT: Effect.HIDES,
	LITTER | RUN: Effect.TRIPS,
	PAPER | RUN: Effect.TRIPS,
	CORD | RUN: Effect.TRIPS,
	HEAT | FOOT: Effect.BURNS,
	HEAT | FALL: Effect.BURNS,
}
const SHOCK_S := 1.0
const SHOCK_NS := 25.0


static func meet(a: int, b: int) -> Effect:
	return PAIRS.get(a | b, Effect.NOTHING) if a != b else Effect.NOTHING


## Something new lies at `p`: what does it do with what is there already?
static func settle(p: FloorPatch) -> void:
	for n in p.get_tree().get_nodes_in_group("patches"):
		var o := n as FloorPatch
		if o != p and o.life > 0.0 and o.near(p.global_position, p.radius):
			_react(p, o, meet(p.substance(), o.substance()))
	for n in p.get_tree().get_nodes_in_group("clouds"):
		var c := n as Cloud
		if c.global_position.slide(Vector3.UP).distance_to(p.global_position) < p.radius + c.radius * 0.5 and meet(p.substance(), POWDER) == Effect.SETTLES:
			c.settle()


static func _react(a: FloorPatch, b: FloorPatch, e: Effect) -> void:
	if e == Effect.STEAMS:
		var hot := a if a.substance() == HEAT else b
		hot.life = 0.0
		Cloud.puff(hot.get_parent() as Node3D, hot.global_position, 1.5, 3.0, true)


## Current goes to earth at `at`: into whoever stands in water that is joined to that spot. Gives how many.
static func power(room: Node3D, at: Vector3, by: Node3D, prop: Prop, not_him: Actor = null) -> int:
	var live: Array[FloorPatch] = []
	var wet: Array[FloorPatch] = []
	for n in room.get_tree().get_nodes_in_group("patches"):
		var p := n as FloorPatch
		if meet(p.substance(), POWER) == Effect.SHOCKS:
			(live if p.near(at) else wet).append(p)
	var i := 0
	while i < live.size():
		for w: FloorPatch in wet.duplicate():
			if w.near(live[i].global_position, live[i].radius):
				live.append(w)
				wet.erase(w)
		i += 1
	var many := 0
	for n in room.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a != not_him and not a.dead and live.any(func(p: FloorPatch) -> bool: return p.near(a.body_at())):
			shock(a, by, prop)
			many += 1
	for p in live:
		ImpactFx.sparks(p, Vector3.UP * 0.03, p.radius, true)
	return many


## He lets go of everything and shakes for a second.
static func shock(a: Actor, by: Node3D, prop: Prop) -> void:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = a
	e.prop = prop
	e.jet = true
	e.bone = &"UpperChest"
	e.point = a.body_at() + Vector3.UP * (0.3 if a.is_down() else 1.2)
	e.direction = (a.body_at() - by.global_position).slide(Vector3.UP).normalized() if by and by != a else -a.facing()
	e.impulse_ns = SHOCK_NS
	e.hitstop = 3
	Events.hit_landed.emit(e)
	shake(a)


## The same without the blow, for when the thing itself has struck him already.
static func shake(a: Actor) -> void:
	a.drop_item()
	a.interrupt()
	a.shock_for(SHOCK_S)
