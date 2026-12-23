class_name MotionProbe
extends RefCounted
## Measures one actor while a scenario runs: sliding feet from the start of an attack to the hit, how level the thing
## moves in the swing, and how far any bone turns from one tick to the next outside swings.

var actor: Actor
var slide_cm := 0.0
var slide_ticks := 0
var level := 1.0
var jump_deg := 0.0
var jump_bone := ""
var jump_tick := 0
var gap_cm := 0.0                ## palm to grip, worst of both hands, from the thing first moves until it is let go
var gap_tick := 0
var _start := {}
var _flat := 0.0
var _all := 0.0
var _prev_prop := Vector3.INF
var _prev: Array[Quaternion] = []
var _runner_tick := -1
const REACH_TICKS := 8           ## to get the hands up to a thing on the wall
var _strain := 0

func _init(a: Actor) -> void:
	actor = a


func sample(tick: int) -> void:
	var b := actor.body
	var r := actor.runner
	if r.active() and r.tick <= r.def.contact_tick():
		if r.tick < _runner_tick or _runner_tick < 0:
			_start.clear()
		_runner_tick = r.tick
		for f in b.planter.feet:
			if f.planted:
				if not _start.has(f.side):
					_start[f.side] = f.actual
				else:
					slide_ticks += 1
					var at := f.actual
					slide_cm = maxf(slide_cm, (at - (_start[f.side] as Vector3)).slide(Vector3.UP).length() * 100.0)
			else:
				_start.erase(f.side)
	else:
		_runner_tick = -1
		_start.clear()
	if r.swinging() and actor.held:
		var p := b.prop_world * Vector3.ZERO
		if _prev_prop != Vector3.INF:
			var d := p - _prev_prop
			_flat += d.slide(Vector3.UP).length()
			_all += d.length()
			level = _flat / maxf(_all, 0.001)
		_prev_prop = p
	else:
		_prev_prop = Vector3.INF
	_strain = _strain + 1 if b.prop and b.prop.state == Defs.PropState.STRAINING else 0
	if b.prop and (actor.held or b.pick > 0.0 or _strain > REACH_TICKS):
		b.show_tick()
		var gap := maxf(b.hand_gap(), b.hand_gap(false)) * 100.0
		if gap > gap_cm:
			gap_cm = gap
			gap_tick = tick
	var now: Array[Quaternion] = []
	for i in b._body_bones:
		now.append(b._cur[i].basis.get_rotation_quaternion())
	if not _prev.is_empty() and not r.swinging():
		for k in now.size():
			var a := rad_to_deg(now[k].angle_to(_prev[k]))
			if a > jump_deg:
				jump_deg = a
				jump_bone = b.skeleton.get_bone_name(b._body_bones[k])
				jump_tick = tick
	_prev = now


func result() -> Dictionary:
	return {"fodglid_maalt_paa_ticks": slide_ticks, "fodglid_cm": snappedf(slide_cm, 0.01), "vandret_andel": snappedf(level, 0.01), "greb_cm": snappedf(gap_cm, 0.1), "greb_tick": gap_tick,
		"stoerste_spring_grader": snappedf(jump_deg, 0.1),
		"spring_knogle": jump_bone, "spring_tick": jump_tick}
