class_name SmashBot
extends RefCounted
## Goes for the shop and for nobody in it: takes the hardest thing there is, and strikes at whatever still stands nearest by, hard.
## It says how long the debt lasts for one who knows what he wants.

const FAR := 3.0                     ## he goes so much further, m, for a thing that strikes half as hard again
const HARD_NS := 120.0
const COCK := 16                    ## ticks he holds a blow back
const THINKS := 18                  ## and as long as a man takes to see what it did and where the next one goes, 0.3 s
const NEAR_M := 0.75                ## from the middle of him to the nearest of what he strikes
const SHOOTS_M := 2.0               ## and from so far off when he shoots at it
const GIVES_UP := 300               ## ticks at the same one
const SOUR := 2400
const GUN := preload("res://scripts/traits/gun.gd")
var room: Storeroom
var strikes := 0
var only := &""                     ## he takes nothing else to strike with
var firsts: Array[StringName] = []  ## but these before anything else, in that order, for as long as there is one that can still do it
var _t := 0
var _goal: Variant                  ## a thing, a part of the shop, or the number of a still box of goods
var _since := 0
var _sour := {}
var _hold := 0
var _stuck := 0
var _ready_at := 0
var _tool := 0                      ## the one he is on his way to


func _init(r: Storeroom) -> void:
	room = r


func read(i: Intent, _at: Vector3) -> void:
	_t += 1
	var p := room.player
	i.move = Vector3.ZERO
	i.grab = false
	var saws := p.held != null and p.held.traits.any(func(t: PropTrait) -> bool: return t.can_hold())      # he keeps it held down as long as it runs
	i.attack = _t < _hold or saws and p.runner.active()
	if p.runner.active():
		_ready_at = _t + THINKS
		_stuck += 1
		if _stuck > 90:                 # it bit into the wall: he wrenches it out
			i.move = -p.facing()
		return
	_stuck = 0
	if firsts:
		if p.held and _spent(p.held):
			i.grab = _t % 12 < 4
			return
		if p.held == null and _t % 20 == 0:
			var there := p.get_tree().get_nodes_in_group("props").filter(func(t: Prop) -> bool: return t.can_grab() and not _spent(t)).map(func(t: Prop) -> StringName: return t.def.id)
			var left := firsts.filter(func(id: StringName) -> bool: return id in there)
			only = left[0] if left else &""
	if p.held == null:
		_fetch(i, p)
		return
	if _t % 20 == 0 or not _there(_goal):
		var was: Variant = _goal
		_goal = _nearest(p)
		if typeof(was) != typeof(_goal) or was != _goal:
			_since = _t
			if saws:
				_ready_at = _t + THINKS
	if _goal == null:
		return
	if _t - _since > GIVES_UP:
		_sour[_goal] = _t + SOUR
		_goal = null
		return
	var box := _box(_goal)
	var from := p.global_position
	var at := Vector3(clampf(from.x, box.position.x, box.end.x), 0.0, clampf(from.z, box.position.z, box.end.z))
	var to := (at - from).slide(Vector3.UP)
	i.aim = to.normalized() if to.length() > 0.05 else (box.get_center() - from).slide(Vector3.UP).normalized()
	i.on = _goal as Prop if _goal is Prop else null
	var gun := p.held.get_trait(&"GUN") as GUN
	i.spot = box.get_center() if gun and i.on == null else Vector3.INF
	if gun and not gun.points():
		i.grab = _t % 12 < 4            # empty: away with it, and the next
		return
	if gun:
		if to.length() > SHOOTS_M:
			i.move = room.way(from, from + to)
		elif _t > _ready_at and (gun.auto() or gun.since() > maxi(int(gun.gun["every"]), THINKS)):
			i.attack = gun.auto() or _t % 4 < 2
			strikes += int(not gun.auto() and _t % 4 == 0)
		return
	if to.length() > NEAR_M:
		i.move = room.way(from, from + to)
	elif saws:
		i.attack = _t > _ready_at
	elif _t > _hold + 2 and _t > _ready_at:
		_hold = _t + COCK
		strikes += 1


## It has run dry, or there is nothing more in it.
static func _spent(p: Prop) -> bool:
	return p.def.can_be_held_down() and not p.traits.any(func(t: PropTrait) -> bool: return t.can_hold()) or p.has_trait(&"GUN") and not (p.get_trait(&"GUN") as GUN).points()


func _fetch(i: Intent, p: Player) -> void:
	i.attack = false
	if p.doing == Player.Do.STRAIN:
		i.grab = true
		return
	var best: Prop = null
	var least := INF
	for n in p.get_tree().get_nodes_in_group("props"):
		var t := n as Prop
		if only and t.def.id != only:
			continue
		if t.can_grab() and (t.def.bite >= 1.0 or t.has_trait(&"GUN") or t.has_trait(&"SALVO") and t.get_trait(&"SALVO").can_hold()) and t.def.heavy and t.def.durability_hits >= 3 and not t.def.grip == Defs.Grip.PUSH and not t.has_trait(&"SPRAY") and int(_sour.get(t, 0)) < _t:
			var g := t.get_trait(&"GUN") as GUN
			if g and not g.points():
				continue
			var hard := GUN.worth(t.def.id, true) if g else AttackLib.for_prop(t.def.heavy, t.def).impulse_ns * t.def.bite
			var d := t.global_position.distance_to(p.global_position) - hard / HARD_NS * 2.0 * FAR
			if d < least:
				least = d
				best = t
	if best == null:
		return
	_goal = null
	if best.get_instance_id() != _tool:
		_tool = best.get_instance_id()
		_since = _t
	elif _t - _since > GIVES_UP * 2:
		_sour[best] = _t + SOUR
	var to := (best.global_position - p.global_position).slide(Vector3.UP)
	i.aim = to.normalized()
	i.on = best
	if to.length() > 0.9:
		i.move = room.way(p.global_position, best.global_position)
	if to.length() < 1.2:
		i.grab = _t % 12 < 8


func _there(g: Variant) -> bool:
	if g is int:
		return room.goods._fields[g]["left"] > 0
	return is_instance_valid(g) and (g is Prop and (g as Prop).can_grab() or g in room._parts and not room._fallen.has(g))


func _box(g: Variant) -> AABB:
	if g is int:
		return room.goods._fields[g]["box"]
	if g is Prop:
		return (g as Prop).global_transform * (g as Prop).bounds()
	var size: Vector3 = (g as Node3D).get_meta(&"size")
	return (g as Node3D).global_transform * AABB(size * Vector3(-0.5, 0.0 if g in room._frames else -0.5, -0.5), size)


## What costs most for the steps it takes.
func _nearest(p: Player) -> Variant:
	var best: Variant = null
	var least := INF
	var at := p.global_position
	var all: Array = range(room.goods._fields.size())
	all.append_array(room._parts)
	all.append_array(p.get_tree().get_nodes_in_group("props"))
	for g: Variant in all:
		if not _there(g) or int(_sour.get(g, 0)) > _t:
			continue
		var box := _box(g)
		if box.position.y > 1.6:
			continue
		var d := Vector2(at.x - clampf(at.x, box.position.x, box.end.x), at.z - clampf(at.z, box.position.z, box.end.z)).length()
		if g is Prop and (g as Prop).def.price_kr < 100:
			d += 1.5
		if d < least:
			least = d
			best = g
	return best
