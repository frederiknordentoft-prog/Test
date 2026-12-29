class_name Trail
extends MeshInstance3D
## The way a thing has just come: a pale band behind it, square to the camera in the air, flat along the floor when it
## slides. It narrows and is gone a moment later.

const COLOR := Color(0.93, 0.89, 0.8, 0.75)
const LASTS := 24                ## ticks each bit of it is seen
const FLOOR_Y := 0.014

var prop: Prop
var wide := 0.1
var flat := false
var at := Vector3.ZERO             ## where on the thing
var color := COLOR
var _way: Array[Vector3] = []     ## oldest first; INF where nothing is added any more
var _on := true


static func behind(p: Prop, room: Node3D, width: float, on_floor := false) -> Trail:
	var t := Trail.new()
	t.prop = p
	t.wide = width
	t.flat = on_floor
	t.mesh = ImmediateMesh.new()
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	t.material_override = m
	t.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	t.process_physics_priority = 60           # after the thing has moved
	t.add_to_group("trails")
	room.add_child(t)
	return t


## It gets no longer, and is gone when the last of it has faded.
func done() -> void:
	_on = false


func _physics_process(_delta: float) -> void:
	_on = _on and is_instance_valid(prop) and prop.state != Defs.PropState.BROKEN
	_way.append(prop.global_transform * at if _on else Vector3.INF)
	if _way.size() > LASTS:
		_way.remove_at(0)
	var im := mesh as ImmediateMesh
	im.clear_surfaces()
	var many := _way.find(Vector3.INF)
	if many < 0:
		many = _way.size()
	if many < 2:
		if not _on:
			queue_free()
		return
	var seen := Vector3.UP if flat else Vector3.BACK.rotated(Vector3.RIGHT, deg_to_rad(-CameraRig.PITCH))
	im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in many:
		var here := _way[i]
		if flat:
			here.y = FLOOR_Y
		var along := _way[mini(i + 1, many - 1)] - _way[maxi(i - 1, 0)]
		var k := (i + LASTS - _way.size()) / float(LASTS)
		var side := along.cross(seen).normalized() * wide * 0.5 * (1.0 if flat else k)
		for s: float in [-1.0, 1.0]:
			im.surface_set_color(Color(color, color.a * k * (0.6 if flat else 1.0)))
			im.surface_add_vertex(here + side * s)
	im.surface_end()
