extends PropTrait
## So loud that every opponent near looks that way for two seconds, but for the one who makes it.

const HEARD_M := 6.0
const LOOK_S := 2.0
const RUNS_M := 2.6              ## how far the arcs get
const ARCS := 6
const EVERY_S := 0.22
const LASTS_S := 0.75
const COLOR := Color(1.0, 0.9, 0.55, 0.9)
var _rung := false               ## once for each throw
var _at_tick := -1               ## and once for a blow, however many it hits


func _init() -> void:
	on_light = false


func on_taken(_by: Node3D) -> void:
	_rung = false


func on_launched(_v: Vector3) -> void:
	_rung = false


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	_ring(e.point, thrown)


func on_ground_hit(point: Vector3, _impulse: float) -> void:
	_ring(point, true)


func _ring(at: Vector3, thrown: bool) -> void:
	if _rung or _at_tick == Engine.get_physics_frames():
		return
	_rung = thrown
	_at_tick = Engine.get_physics_frames()
	for a in around(at, HEARD_M, [prop.instigator]):
		if not a is Player:
			a.distract(at, LOOK_S)
	_draw(at)
	fired(at)


## Two and two they run out to both sides, a few at a time.
func _draw(at: Vector3) -> void:
	var all := Node3D.new()
	room().add_child(all)
	all.global_position = Vector3(at.x, maxf(at.y, 0.1), at.z)
	var mesh := _arcs()
	for i in ARCS:
		var mi := MeshInstance3D.new()
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		m.albedo_color = Color(COLOR, 0.0)
		mi.mesh = mesh
		mi.material_override = m
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.scale = Vector3.ONE * 0.12
		all.add_child(mi)
		var t := mi.create_tween()
		t.tween_interval(i * EVERY_S + 0.001)
		t.tween_property(m, "albedo_color", COLOR, 0.05)
		t.parallel().tween_property(mi, "scale", Vector3.ONE, LASTS_S)
		t.parallel().tween_property(m, "albedo_color", Color(COLOR, 0.0), LASTS_S * 0.6).set_delay(LASTS_S * 0.4)
	all.create_tween().tween_callback(all.queue_free).set_delay(ARCS * EVERY_S + LASTS_S)


static func _arcs() -> Mesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side: float in [0.0, PI]:
		for i in 14:
			var a := Vector3.RIGHT.rotated(Vector3.UP, side + (i / 14.0 - 0.5) * 1.5) * RUNS_M
			var b := Vector3.RIGHT.rotated(Vector3.UP, side + ((i + 1) / 14.0 - 0.5) * 1.5) * RUNS_M
			for v: Vector3 in [a, b, b * 0.975, a, b * 0.975, a * 0.975]:
				st.add_vertex(v)
	return st.commit()
