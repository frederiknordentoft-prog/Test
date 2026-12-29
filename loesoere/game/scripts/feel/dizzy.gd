class_name Dizzy
extends Node3D
## Three small stars going round low over his head for as long as he is stunned, standing or lying.

const STARS := 3
const RING_M := 0.3
const HIS := 1.25                          ## the player's own are so much bigger, and blue: he is yellow himself
const HEAD := Vector3(0.0, 0.12, 0.02)     ## the middle of it, from its joint, m
const OVER_M := 0.1                        ## and the ring so far above that, also when he lies down
const STAR_M := 0.08
const EDGE := 1.4                          ## a dark one so much bigger under each of them, or yellow is lost beside the player
const TURN := 5.5                          ## rad/s
const BOB_M := 0.03
const AFTER_S := 0.2                       ## they come when the blow has been seen, not on top of it
const YELLOW := Color(0.98, 0.8, 0.25)
const BLUE := Color(0.08, 0.26, 0.95)
static var _stars := {}
var who: Actor
var _t := 0.0


## One ring at a time; a longer stun keeps the one he has.
static func on(a: Actor) -> void:
	if a.has_node("Dizzy"):
		return
	var d := Dizzy.new()
	d.name = "Dizzy"
	d.who = a
	d.top_level = true
	d.process_physics_priority = 50        # after the bodies have moved
	for i in STARS:
		var mi := MeshInstance3D.new()
		mi.mesh = _mesh(BLUE if a is Player else YELLOW)
		mi.scale = Vector3.ONE * (HIS if a is Player else 1.0)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		d.add_child(mi)
	a.add_child(d)
	d._place()
	d.reset_physics_interpolation()


static func clear() -> void:
	_stars.clear()


func _physics_process(delta: float) -> void:
	_t += delta
	if who.stun_s <= 0.0:
		name = "Gone"
		queue_free()
		return
	_place()


func _place() -> void:
	visible = _t >= AFTER_S and not (who is Opponent and (who as Opponent).limbs.gone.has(Limbs.HEAD))       # with no head there is nothing to go round
	global_position = who.bone_now(&"Head") * HEAD + Vector3.UP * OVER_M
	for i in STARS:
		var a := TAU * i / STARS + _t * TURN
		(get_child(i) as Node3D).position = Vector3(cos(a), 0.0, sin(a)) * RING_M * (HIS if who is Player else 1.0) + Vector3.UP * sin(a * 2.0) * BOB_M


static func _mesh(c: Color) -> ArrayMesh:
	if _stars.has(c):
		return _stars[c]
	_stars[c] = _star(_star(null, c, 1.0, 0.0), Contour.INK, EDGE, -0.01)
	return _stars[c]


static func _star(onto: ArrayMesh, c: Color, size: float, y: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 10:
		for k: int in [-1, i, i + 1]:
			st.set_normal(Vector3.UP)
			st.add_vertex(Vector3.UP * y + (Vector3.ZERO if k < 0 else Vector3.FORWARD.rotated(Vector3.UP, TAU * k / 10.0) * STAR_M * size * (1.0 if k % 2 == 0 else 0.55)))
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	st.set_material(m)
	return st.commit(onto)
