class_name DebrisBudget
extends Node
## Small pieces live 20 seconds, and never more than the budget at a time: the oldest go first.

const LIFE_S := 20.0
const MAX_PIECES := 110
const FADE_S := 0.6
static var _pieces: Array[RigidBody3D] = []
static var _born: Array[int] = []


static func add(b: RigidBody3D) -> void:
	_pieces.append(b)
	_born.append(Engine.get_physics_frames())
	while _pieces.size() > MAX_PIECES:
		_drop(0)


static func count() -> int:
	return _pieces.size()


static func clear() -> void:
	while not _pieces.is_empty():
		_drop(0)


static func _drop(i: int) -> void:
	var b := _pieces[i]
	_pieces.remove_at(i)
	_born.remove_at(i)
	if is_instance_valid(b):
		b.queue_free()


func _physics_process(_delta: float) -> void:
	var now := Engine.get_physics_frames()
	while not _pieces.is_empty() and (not is_instance_valid(_pieces[0]) or now - _born[0] > int(LIFE_S * 60.0)):
		_drop(0)
	var i := 0
	while i < _pieces.size() and now - _born[i] > int((LIFE_S - FADE_S) * 60.0):
		if is_instance_valid(_pieces[i]):
			for c in _pieces[i].get_children():
				if c is MeshInstance3D:
					(c as MeshInstance3D).scale *= 0.9
		i += 1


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
