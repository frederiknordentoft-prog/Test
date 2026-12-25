extends PropTrait
## Something they want. Lying where he threw or dropped it, it draws them away from him, twice before they know better.

const USES := 2
const LOOK := 10                 ## ticks it has lain there, and between each time it is looked for somebody who wants it
const STILL := 1.5               ## slower than this it as good as lies there, m/s
var _left := USES
var _out := false                ## he has had it, and since then nobody has gone for it
var _flew := false
var _t := 0


func on_taken(_by: Node3D) -> void:
	_out = _left > 0


func on_launched(_v: Vector3) -> void:
	_out = _left > 0


func tick(_delta: float) -> void:
	if prop.state == Defs.PropState.THROWN and not _flew:
		_out = _left > 0             # pushed over, too
	_flew = prop.state == Defs.PropState.THROWN
	if not _out or prop.holder != null or prop.freeze:
		return
	_t = _t + 1 if prop.linear_velocity.length() < STILL else 0
	if _t > 0 and _t % LOOK == 0:
		_draw_to(prop)


## What is left of it will do as well, as soon as there is somebody on his feet who can see it.
func on_break(at: Vector3, _v: Vector3) -> void:
	if _out and not prop.def.breaks_into.is_empty():
		prop.get_parent().add_child(Rest.new(at, prop.def.breaks_into))


class Rest extends Node:
	const FOR := 360                 ## ticks
	var _at: Vector3
	var _ids: Array[StringName]
	var _t := 0


	## How many go for it.
	static func draw_to(p: Prop) -> int:
		var many := 0
		for n in p.get_tree().get_nodes_in_group("opponents"):
			many += int((n as Opponent).tempt(p))
		if many > 0:
			p.add_child(Glints.new(p))
		return many


	func _init(at: Vector3, ids: Array[StringName]) -> void:
		_at = at
		_ids = ids
		add_to_group("torn")             # goes when the room starts again


	func _physics_process(_delta: float) -> void:
		_t += 1
		if _t > FOR:
			queue_free()
		if _t % LOOK != 0:
			return
		for n in get_tree().get_nodes_in_group("props"):
			var p := n as Prop
			if p.holder == null and not p.freeze and p.def.id in _ids and p.linear_velocity.length() < STILL and p.global_position.distance_to(_at) < 2.5 and draw_to(p) > 0:
				Events.trait_fired.emit(p, &"BAIT", p.global_position)
				queue_free()
				return


func _draw_to(p: Prop) -> void:
	if Rest.draw_to(p) > 0:
		_out = false
		_left -= 1
		fired(p.global_position)


## Three small gold stars that twinkle over it for as long as somebody is after it.
class Glints extends Node3D:
	const GOLD := Color(1.0, 0.72, 0.1)
	const AT: Array[Vector3] = [Vector3(-0.27, 0.0, 0.05), Vector3(0.05, 0.24, 0.0), Vector3(0.3, 0.02, 0.1)]
	const BIG := 0.19
	var prop: Prop
	var _t := 0


	func _init(p: Prop) -> void:
		prop = p
		top_level = true
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 8:
			for v: Vector3 in [Vector3.ZERO, _point(i), _point(i + 1)]:
				st.add_vertex(v)
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = GOLD
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		var mesh := st.commit()
		for at in AT:
			var mi := MeshInstance3D.new()
			mi.mesh = mesh
			mi.material_override = m
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			mi.position = at
			add_child(mi)


	static func _point(i: int) -> Vector3:
		return Vector3.UP.rotated(Vector3.BACK, TAU * i / 8.0) * (BIG if i % 2 == 0 else BIG * 0.22)


	func _physics_process(_delta: float) -> void:
		_t += 1
		if _t % 10 == 0 and not get_tree().get_nodes_in_group("opponents").any(func(o: Opponent) -> bool: return o.bait == prop):
			queue_free()
		global_transform = Transform3D(Basis(Vector3.RIGHT, deg_to_rad(-CameraRig.PITCH)), prop.global_position + Vector3.UP * (prop.height * 0.5 + 0.2))
		for i in get_child_count():
			(get_child(i) as Node3D).scale = Vector3.ONE * (0.55 + 0.45 * sin(_t * 0.13 + i * 2.1))
