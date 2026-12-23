class_name FloorPatch
extends Node3D
## Something on the floor that makes a difference to whoever steps or falls there.

enum Kind { SHARDS }
var kind := Kind.SHARDS
var radius := 0.9
var life := 20.0
var fall_ns := 0.0


func _ready() -> void:
	add_to_group("patches")


func _physics_process(delta: float) -> void:
	life -= delta
	if life <= 0.0:
		queue_free()


## Extra harm for a body that lands at `at`.
static func fall_ns_at(tree: SceneTree, at: Vector3) -> float:
	var ns := 0.0
	for n in tree.get_nodes_in_group("patches"):
		var p := n as FloorPatch
		if (p.global_position - at).slide(Vector3.UP).length() < p.radius:
			ns = maxf(ns, p.fall_ns)
	return ns
