class_name ImpactFx
## Dust, chips and powder. No flashes: only things that would really be in the air.

const COLOR := {
	Defs.Mat.WOOD: Color(0.62, 0.45, 0.28), Defs.Mat.METAL: Color(0.45, 0.46, 0.48), Defs.Mat.GLASS: Color(0.75, 0.85, 0.88),
	Defs.Mat.CERAMIC: Color(0.78, 0.45, 0.32), Defs.Mat.PLASTIC: Color(0.2, 0.21, 0.23), Defs.Mat.PAPER: Color(0.93, 0.92, 0.88),
	Defs.Mat.FABRIC: Color(0.45, 0.42, 0.4), Defs.Mat.SOIL: Color(0.24, 0.16, 0.1),
}
const BEATEN := Color(0.84, 0.8, 0.72, 0.6)   ## the dust that is beaten out of an opponent
const FAN := 2.4               ## how wide it opens when the blow went across him, radians
const FAN_LEANS := 32.0        ## and how far it leans back from upright then: square to the camera it left him for the air, degrees
static var _soft: Texture2D
static var _blind := DisplayServer.get_name() == "headless"


static func clear() -> void:
	_soft = null


static func dust(room: Node3D, at: Vector3, size: float, amount: int, color := Color(0.6, 0.58, 0.54, 0.16)) -> void:
	if _blind or room == null:
		return
	var p := _soft_particles(color, size * 0.2, size * 0.6)
	p.amount = amount
	p.lifetime = 0.7
	p.explosiveness = 0.95
	p.direction = Vector3.UP
	p.spread = 80.0
	p.initial_velocity_min = 0.4 * size
	p.initial_velocity_max = 1.6 * size
	p.gravity = Vector3(0, -0.6, 0)
	p.damping_min = 2.0
	p.damping_max = 3.0
	_go(room, p, at)


## What a bare fist beats out of him: a short puff that goes on along the blow.
static func slap(room: Node3D, at: Vector3, dir: Vector3, size: float, color := BEATEN) -> void:
	if _blind or room == null:
		return
	var p := _soft_particles(color, size * 0.35, size * 0.9)
	p.amount = 12
	p.lifetime = 0.33
	p.explosiveness = 1.0
	p.direction = (dir + Vector3.UP * 0.1).normalized()
	p.spread = 50.0
	p.initial_velocity_min = size * 2.0
	p.initial_velocity_max = size * 9.0
	p.gravity = Vector3(0, -1.0, 0)
	p.damping_min = size * 12.0
	p.damping_max = size * 18.0
	_go(room, p, at)


## What a thing beats out of him: a ring that opens around where it struck, square to the game's camera, so the dust is
## seen and still does not hide what hit him. A blow that swept `across` him takes it along: then only the side it went
## to is there, and it stays on him where he was struck.
static func ring(room: Node3D, at: Vector3, size: float, across := Vector3.ZERO) -> void:
	if _blind or room == null:
		return
	var p := _soft_particles(BEATEN, size * 0.3, size * 0.7)
	var fan := across != Vector3.ZERO
	var seen := Basis(Vector3.RIGHT, deg_to_rad(-FAN_LEANS if fan else -CameraRig.PITCH))
	var out := PackedVector3Array()
	var on := seen.inverse() * across
	var mid := Vector2(on.x, on.y).angle()
	var many := 14 if fan else 24
	for i in many:
		var a := mid + FAN * (i / (many - 1.0) - 0.5) if fan else TAU * i / many
		out.append(seen * Vector3.RIGHT.rotated(Vector3.BACK, a))
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_DIRECTED_POINTS
	p.emission_normals = out
	for i in out.size():
		out[i] *= size * (0.1 if fan else 0.3)
	p.emission_points = out
	p.amount = many
	p.lifetime = 0.33
	p.explosiveness = 1.0
	p.direction = Vector3.BACK       # along each point's own normal
	p.spread = 15.0
	p.initial_velocity_min = size * (1.8 if fan else 3.0)
	p.initial_velocity_max = size * (4.5 if fan else 7.0)
	p.damping_min = size * 12.0
	p.damping_max = size * 18.0
	p.gravity = Vector3(0, -1.0, 0)
	_go(room, p, at)


static func chips(room: Node3D, at: Vector3, dir: Vector3, mat: Defs.Mat, amount: int, speed := 3.5) -> void:
	if _blind or room == null:
		return
	var p := CPUParticles3D.new()
	var m := BoxMesh.new()
	m.size = Vector3(0.035, 0.012, 0.024)
	var sm := StandardMaterial3D.new()
	sm.albedo_color = COLOR[mat]
	sm.roughness = 0.8
	m.material = sm
	p.mesh = m
	p.amount = amount
	p.lifetime = 0.75
	p.explosiveness = 1.0
	p.direction = (dir + Vector3.UP * 0.6).normalized()
	p.spread = 38.0
	p.initial_velocity_min = speed * 0.4
	p.initial_velocity_max = speed
	p.gravity = Vector3(0, -9.8, 0)
	p.angle_max = 360.0
	p.scale_amount_min = 0.5
	p.scale_amount_max = 1.5
	p.particle_flag_rotate_y = true
	_go(room, p, at)


## Bursts out thick and is gone within half a second; what stays lies low over the floor, so whoever stands in it is
## seen from the waist up.
static func powder(parent: Node3D, radius: float, seconds: float) -> void:
	if _blind:
		return
	var at := parent.global_position
	var p := _soft_particles(Color(0.9, 0.9, 0.87, 0.34), radius * 0.2, radius * 0.55)
	p.amount = 16
	p.lifetime = 0.5
	p.explosiveness = 0.95
	p.direction = Vector3.UP
	p.spread = 180.0
	p.initial_velocity_min = 1.0
	p.initial_velocity_max = 3.6
	p.gravity = Vector3(0, -5.0, 0)
	p.damping_min = 2.0
	p.damping_max = 4.0
	_go(parent, p, at)
	var low := _soft_particles(Color(0.9, 0.9, 0.87, 0.13), radius * 0.45, radius * 0.9)
	low.amount = 44
	low.lifetime = seconds
	low.explosiveness = 0.95
	low.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	low.emission_sphere_radius = radius * 0.4
	low.direction = Vector3.RIGHT
	low.spread = 180.0
	low.flatness = 1.0
	low.initial_velocity_min = radius * 0.7
	low.initial_velocity_max = radius * 1.7
	low.gravity = Vector3.ZERO
	low.damping_min = radius * 1.4
	low.damping_max = radius * 2.2
	_go(parent, low, Vector3(at.x, 0.2, at.z))


## The powder out of a horn, `mouth` m along +Y from it: narrow and dense at the mouth, thinner as it spreads. Nothing comes
## until it is told to; see Hose.
static func jet(horn: Node3D, mouth: float) -> CPUParticles3D:
	if _blind:
		return null
	var white := Color(0.9, 0.9, 0.88)
	var p := _soft_particles(white, 0.13, 0.7)
	p.color_ramp.colors = PackedColorArray([Color(white, 0.55), Color(white, 0.2), Color(white, 0.05), Color(white, 0.0)])
	p.color_ramp.offsets = PackedFloat32Array([0.0, 0.12, 0.4, 1.0])
	p.amount = 220
	p.lifetime = 0.75
	p.local_coords = false
	p.direction = Vector3.UP
	p.spread = 5.0
	p.initial_velocity_min = Hose.SPEED * 0.9
	p.initial_velocity_max = Hose.SPEED
	p.gravity = Vector3(0, -1.2, 0)
	p.emitting = false
	p.position.y = mouth
	horn.add_child(p)
	return p


## Something stuck in the face for as long as the victim cannot see.
static func face_dirt(victim: Actor, mat: Defs.Mat) -> void:
	if _blind or victim.body == null:
		return
	var at := BoneAttachment3D.new()
	at.bone_name = "Head"
	victim.body.skeleton.add_child(at)
	var c: Color = COLOR[Defs.Mat.SOIL if mat == Defs.Mat.CERAMIC else mat]
	var sm := StandardMaterial3D.new()
	sm.albedo_color = c
	sm.roughness = 1.0
	for i in 6:
		var mi := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.055 + 0.012 * (i % 3)
		s.height = s.radius * 1.3
		s.radial_segments = 10
		s.rings = 5
		s.material = sm
		mi.mesh = s
		mi.position = Vector3(sin(i * 2.1) * 0.07, 0.1 + cos(i * 1.7) * 0.07, 0.1)
		at.add_child(mi)
	var t := Timer.new()
	t.wait_time = 0.1
	t.autostart = true
	t.timeout.connect(func() -> void:
		if victim.blind_s <= 0.0:
			at.queue_free())
	at.add_child(t)


static func _soft_particles(color: Color, from: float, to: float) -> CPUParticles3D:
	if _soft == null:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 1))
		g.set_color(1, Color(1, 1, 1, 0))
		var t := GradientTexture2D.new()
		t.gradient = g
		t.fill = GradientTexture2D.FILL_RADIAL
		t.fill_from = Vector2(0.5, 0.5)
		t.fill_to = Vector2(0.98, 0.5)
		_soft = t
	var p := CPUParticles3D.new()
	var q := QuadMesh.new()
	q.size = Vector2.ONE
	var m := StandardMaterial3D.new()
	m.albedo_texture = _soft
	m.albedo_color = Color.WHITE
	m.vertex_color_use_as_albedo = true
	m.vertex_color_is_srgb = true
	m.proximity_fade_enabled = true
	m.proximity_fade_distance = 0.25
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.billboard_keep_scale = true   # or unborn particles, scaled to nothing, show as big black squares
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	q.material = m
	p.mesh = q
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var curve := Curve.new()
	curve.max_value = 4.0
	curve.add_point(Vector2(0.0, from))
	curve.add_point(Vector2(0.25, lerpf(from, to, 0.7)))
	curve.add_point(Vector2(1.0, to))
	p.scale_amount_curve = curve
	var ramp := Gradient.new()
	ramp.set_color(0, color)
	ramp.set_color(1, Color(color, 0.0))
	ramp.add_point(0.6, color)
	p.color_ramp = ramp
	return p


static func _go(parent: Node3D, p: CPUParticles3D, at: Vector3) -> void:
	p.one_shot = true
	p.use_fixed_seed = true
	p.seed = int(absf(at.x * 971.0 + at.z * 313.0)) + p.amount
	p.position = parent.global_transform.affine_inverse() * at   # before it enters, or it is interpolated from the middle of the room
	parent.add_child(p)
	p.emitting = true
	p.finished.connect(p.queue_free)
