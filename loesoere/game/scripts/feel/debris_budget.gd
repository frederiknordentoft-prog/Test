class_name DebrisBudget
extends Node
## Small pieces live 20 seconds, and never more than the budget at a time: the oldest go first. What the shop sold stays lying
## where it fell for as long as there is room, and is swept up when nobody looks: from SWEEPS on, whatever is out of the picture.

const LIFE_S := 20.0
const MAX_PIECES := 170
const SWEEPS := 110                    ## and no more than so many of those that do not stay
const LOOKS := 3                       ## so many of them are looked at a tick
const FADE_S := 0.6
const EDGE_M := 0.5
const LIMBS := 10                      ## arms and legs that came off lie there for good, but no more than so many: the oldest goes when nobody looks,
const LIMBS_MOST := 16                 ## or when there is no end to them
static var _limbs: Array[LooseLimb] = []
static var _pieces: Array[RigidBody3D] = []
static var _born: Array[int] = []      ## the tick it is reckoned from; STAYS when it stays
const STAYS := -1
var _look := 0


static func add(b: RigidBody3D, stays := false) -> void:
	_pieces.append(b)
	_born.append(STAYS if stays else Engine.get_physics_frames())
	while _pieces.size() > MAX_PIECES:
		_drop(0)
	if not stays and _born.size() - _born.count(STAYS) > SWEEPS:
		for i in _born.size():
			if _born[i] != STAYS:
				_drop(i)
				break


static func add_limb(l: LooseLimb) -> void:
	_limbs.append(l)


func _sweep_limbs() -> void:
	_limbs = _limbs.filter(func(l: Variant) -> bool: return is_instance_valid(l))
	for i in _limbs.size() - 1:
		if _limbs[i].holder == null and (_limbs.size() > LIMBS_MOST or not _seen(_limbs[i].global_position)):
			_limbs[i].queue_free()
			_limbs.remove_at(i)
			return


static func count() -> int:
	return _pieces.size()


static func clear() -> void:
	while not _pieces.is_empty():
		_drop(0)
	_limbs.clear()


## What held up all that lies in `box` is gone: what sleeps there would never find out.
static func wake(box: AABB) -> void:
	for b in _pieces:
		if is_instance_valid(b) and b.sleeping and box.has_point(b.global_position):
			b.sleeping = false


static func _drop(i: int) -> void:
	var b := _pieces[i]
	_pieces.remove_at(i)
	_born.remove_at(i)
	if is_instance_valid(b):
		b.queue_free()


func _physics_process(_delta: float) -> void:
	if _limbs.size() > LIMBS:
		_sweep_limbs()
	var now := Engine.get_physics_frames()
	var i := 0
	while i < _pieces.size():
		if not is_instance_valid(_pieces[i]) or _born[i] != STAYS and now - _born[i] > int(LIFE_S * 60.0):
			_drop(i)
			continue
		if _born[i] != STAYS and now - _born[i] > int((LIFE_S - FADE_S) * 60.0):
			for c in _pieces[i].get_children():
				if c is MeshInstance3D:
					(c as MeshInstance3D).scale *= 0.9
		i += 1
	for n in LOOKS:
		if _pieces.size() <= SWEEPS:
			return
		_look = (_look + 1) % _pieces.size()
		if not _seen(_pieces[_look].global_position):
			_drop(_look)


func _seen(at: Vector3) -> bool:
	var cam := get_viewport().get_camera_3d()
	return cam == null or cam.get_frustum().all(func(side: Plane) -> bool: return side.distance_to(at) < EDGE_M)


static func awake_bodies(tree: SceneTree) -> int:
	var n := 0
	for b in _pieces:
		if is_instance_valid(b) and not b.sleeping:
			n += 1
	for p in tree.get_nodes_in_group("props"):
		var r := p as RigidBody3D
		if not r.sleeping and not r.freeze:
			n += 1
	return n
