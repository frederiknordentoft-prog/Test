class_name MotionProbe
extends RefCounted
## Measures one actor while a scenario runs: sliding feet from the start of an attack to the hit, how level the thing
## moves in the swing, how far any bone turns from one tick to the next outside swings, and how deep the thing in the
## hands goes into head, trunk and legs.

var actor: Actor
var slide_cm := 0.0
var slide_ticks := 0
var level := 1.0
var jump_deg := 0.0
var jump_bone := ""
var jump_tick := 0
var gap_cm := 0.0                ## palm to grip, worst of both hands, from the thing first moves until it is let go
var gap_tick := 0
var deep_cm := 0.0               ## the thing inside the body, deepest point
var deep_tick := 0
var deep_bone := ""
var deep_ticks := 0              ## how many ticks more than DEEP_CM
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
	if b.prop:
		_depth(tick)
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
	return {"krop_cm": snappedf(deep_cm, 0.1), "krop_tick": deep_tick, "krop_knogle": deep_bone, "krop_ticks": deep_ticks,
		"fodglid_maalt_paa_ticks": slide_ticks, "fodglid_cm": snappedf(slide_cm, 0.01), "vandret_andel": snappedf(level, 0.01), "greb_cm": snappedf(gap_cm, 0.1), "greb_tick": gap_tick,
		"stoerste_spring_grader": snappedf(jump_deg, 0.1),
		"spring_knogle": jump_bone, "spring_tick": jump_tick}


# --- the thing against the body --------------------------------------------------------------------------------------

const DEEP_CM := 2.0
const SOLID: Array[String] = ["Hips", "Spine", "Chest", "UpperChest", "Neck", "Head", "LeftUpperLeg", "LeftLowerLeg", "RightUpperLeg", "RightLowerLeg"]
const ROWS := 8
const SECTORS := 12
static var _limbs := {}          ## bone -> {"from", "to" along the bone, "r": how far out the skin is, by row and sector}
var _points := {}                ## thing -> points on its surface


func _depth(tick: int) -> void:
	var b := actor.body
	if _limbs.is_empty():
		_measure_body(b)
	if not _points.has(b.prop.def.id):
		_points[b.prop.def.id] = _surface(b.prop)
	b.show_tick()
	var deepest := 0.0
	for n: String in _limbs:
		var l: Dictionary = _limbs[n]
		var from_prop := (b.bone_world(n).affine_inverse() * b.prop_world)
		for p: Vector3 in _points[b.prop.def.id]:
			var q := from_prop * p
			var row := inverse_lerp(l["from"], l["to"], q.y) * ROWS
			if row < 0.0 or row >= ROWS:
				continue
			var d := (float(l["r"][int(row) * SECTORS + _sector(q)]) - Vector2(q.x, q.z).length()) * 100.0
			if d > deepest:
				deepest = d
				if d > deep_cm:
					deep_cm = d
					deep_tick = tick
					deep_bone = n
	deep_ticks += 1 if deepest > DEEP_CM else 0


static func _sector(q: Vector3) -> int:
	return int((atan2(q.x, q.z) + PI) / TAU * SECTORS) % SECTORS


static func _measure_body(b: ActorBody) -> void:
	var by_bone := {}
	for n in b.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		if mi.skin == null:
			continue                      # a cap, a badge: hung on him, not him
		for s in mi.mesh.get_surface_count():
			var a := mi.mesh.surface_get_arrays(s)
			var verts: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
			var each := (a[Mesh.ARRAY_BONES] as PackedInt32Array).size() / verts.size()
			for v in verts.size():
				var best := 0
				for k in each:
					if a[Mesh.ARRAY_WEIGHTS][v * each + k] > a[Mesh.ARRAY_WEIGHTS][v * each + best]:
						best = k
				var bind: int = a[Mesh.ARRAY_BONES][v * each + best]
				var bone := String(mi.skin.get_bind_name(bind))
				if bone == "":
					bone = b.skeleton.get_bone_name(mi.skin.get_bind_bone(bind))
				if bone in SOLID:
					by_bone.get_or_add(bone, []).append(mi.skin.get_bind_pose(bind) * verts[v])
	for bone: String in by_bone:
		var ys: Array = by_bone[bone].map(func(q: Vector3) -> float: return q.y)
		var from: float = ys.min()
		var to: float = ys.max()
		var r := PackedFloat32Array()
		r.resize(ROWS * SECTORS)
		for q: Vector3 in by_bone[bone]:
			var i := mini(int(inverse_lerp(from, to, q.y) * ROWS), ROWS - 1) * SECTORS + _sector(q)
			r[i] = maxf(r[i], Vector2(q.x, q.z).length())
		_limbs[bone] = {"from": from, "to": to, "r": r}


## Points no more than 3 cm apart along every edge of what is seen of it.
static func _surface(p: Prop) -> PackedVector3Array:
	var out := PackedVector3Array()
	if p is HeldBody:
		return out
	for mi: MeshInstance3D in [p.get_node("Mesh")] if p.has_node("Mesh") else p.find_children("*", "MeshInstance3D", true, false):       # a stack has one for each
		var on := p.global_transform.affine_inverse() * mi.global_transform if mi.get_parent() != p else mi.transform
		var f := mi.mesh.get_faces()
		for i in f.size():
			var a := on * f[i]
			var b := on * f[i + 1 if i % 3 < 2 else i - 2]
			var n := maxi(ceili(a.distance_to(b) / 0.03), 1)
			for k in n:
				out.append(a.lerp(b, k / float(n)).snappedf(0.004))
	var once := {}
	for q in out:
		once[q] = true
	return PackedVector3Array(once.keys())
