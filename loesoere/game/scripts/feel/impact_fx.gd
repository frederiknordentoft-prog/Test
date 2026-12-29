class_name ImpactFx
## Dust, chips and powder. No flashes: only things that would really be in the air.

const COLOR := {
	Defs.Mat.WOOD: Color(0.62, 0.45, 0.28), Defs.Mat.METAL: Color(0.45, 0.46, 0.48), Defs.Mat.GLASS: Color(0.75, 0.85, 0.88),
	Defs.Mat.CERAMIC: Color(0.78, 0.45, 0.32), Defs.Mat.PLASTIC: Color(0.2, 0.21, 0.23), Defs.Mat.PAPER: Color(0.93, 0.92, 0.88),
	Defs.Mat.FABRIC: Color(0.45, 0.42, 0.4), Defs.Mat.SOIL: Color(0.24, 0.16, 0.1),
}
const BEATEN := Color(0.84, 0.8, 0.72, 0.6)   ## the dust that is beaten out of an opponent
const HIS_SWEAT := Color(1.0, 0.76, 0.1)   ## the player's own colour, so it is not taken for what comes out of the robot he has just hit
const BEHIND := Vector3(0, -0.788, -0.616) * 0.5   ## and it hangs so far behind them, straight away from the camera: it is seen round the two and never over them, m
const FAN := 2.4               ## how wide it opens when the blow went across him, radians
const FAN_LEANS := 32.0        ## and how far it leans back from upright then: square to the camera it left him for the air, degrees
const DIRT_WIDE := deg_to_rad(65.0)   ## so much of his head one handful of it covers
const FIRE: Array[Color] = [Color(1.0, 0.45, 0.05), Color(1.0, 0.62, 0.08), Color(0.92, 0.28, 0.04), Color(1.0, 0.78, 0.2), Color(0.7, 0.16, 0.03)]
const SMOKE: Array[Color] = [Color(0.3, 0.3, 0.31), Color(0.42, 0.42, 0.43), Color(0.2, 0.2, 0.21), Color(0.52, 0.51, 0.5)]
static var chips_flown := 0        ## for the tests, that see nothing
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
	_go(room, p, at + BEHIND)


## The sweat a blow knocks off the player: it goes on the way the blow went, so it says where he was hit, and from which side, also
## when the dust is gone and the two are small on the screen. What comes out of a robot is PixelBlood. `hard`: 0..1.
static func sweat(room: Node3D, at: Vector3, dir: Vector3, hard: float) -> void:
	if _blind or room == null:
		return
	var p := CPUParticles3D.new()
	var drop := SphereMesh.new()
	drop.radius = 0.028
	drop.height = 0.16
	drop.radial_segments = 6
	drop.rings = 4
	var m := StandardMaterial3D.new()
	m.albedo_color = HIS_SWEAT
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	drop.material = m
	p.mesh = drop
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	p.amount = roundi(lerpf(9.0, 22.0, hard))
	p.lifetime = 0.42
	p.explosiveness = 1.0
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = 0.07
	p.direction = (dir.normalized() + Vector3.UP * 0.45).normalized()
	p.spread = 30.0
	p.initial_velocity_min = lerpf(1.6, 2.6, hard)
	p.initial_velocity_max = lerpf(3.4, 6.0, hard)
	p.gravity = Vector3(0, -9.8, 0)
	p.particle_flag_align_y = true
	p.scale_amount_min = 0.6
	p.scale_amount_max = 1.3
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
	_go(room, p, at + BEHIND)


## `color`: when it is not that of the material. `big`: square bits, so much bigger, for what is knocked out of a thing.
static func chips(room: Node3D, at: Vector3, dir: Vector3, mat: Defs.Mat, amount: int, speed := 3.5, color := Color.TRANSPARENT, big := 0.0) -> void:
	chips_flown += amount
	if _blind or room == null:
		return
	var p := CPUParticles3D.new()
	var m := BoxMesh.new()
	m.size = Vector3(0.035, 0.012, 0.024) if big <= 0.0 else Vector3.ONE * 0.035 * big
	var sm := StandardMaterial3D.new()
	sm.albedo_color = color if color.a > 0.0 else COLOR[mat]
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


## Squares that are drawn as they are: fire and smoke in this game are made of pixels.
static func _squares(colors: Array[Color], from: float, to: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	var m := BoxMesh.new()
	m.size = Vector3.ONE
	var sm := StandardMaterial3D.new()
	sm.vertex_color_use_as_albedo = true
	sm.vertex_color_is_srgb = true
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.material = sm
	p.mesh = m
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var ramp := Gradient.new()
	ramp.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_CONSTANT
	ramp.colors = PackedColorArray(colors)
	ramp.offsets = PackedFloat32Array(range(colors.size()).map(func(i: int) -> float: return float(i) / colors.size()))
	p.color_initial_ramp = ramp
	var curve := Curve.new()
	curve.add_point(Vector2(0.0, 1.0))
	curve.add_point(Vector2(0.45, 0.85))
	curve.add_point(Vector2(1.0, 0.0))
	p.scale_amount_curve = curve
	p.scale_amount_min = from
	p.scale_amount_max = to
	p.angle_max = 360.0
	p.particle_flag_rotate_y = true
	return p


const TRACE := Color(1.0, 0.66, 0.16, 0.8)
const TRACE_TICKS := 5
const TRACE_M := 0.018
const BRASS := Color(0.95, 0.68, 0.18)
static var casings := 0            ## for the tests, like chips_flown

## A shot from `mouth` to where it stops: orange squares out of the mouth, a streak that is gone at once and a wisp of grey.
static func shot(room: Node3D, mouth: Vector3, stop: Vector3, dir: Vector3, big := 1.0) -> void:
	if _blind or room == null:
		return
	var fire := _squares(FIRE, 0.05 * big, 0.14 * big)
	fire.amount = int(14 * big)
	fire.lifetime = 0.15
	fire.explosiveness = 1.0
	fire.direction = dir
	fire.spread = 26.0
	fire.initial_velocity_min = 0.5
	fire.initial_velocity_max = 6.0 * big
	fire.gravity = Vector3.ZERO
	_go(room, fire, mouth)
	var smoke := _squares(SMOKE, 0.03, 0.07 * big)
	smoke.amount = 5
	smoke.lifetime = 0.5
	smoke.explosiveness = 0.9
	smoke.direction = dir + Vector3.UP * 0.6
	smoke.spread = 20.0
	smoke.initial_velocity_min = 0.3
	smoke.initial_velocity_max = 1.0
	smoke.gravity = Vector3(0, 0.8, 0)
	_go(room, smoke, mouth)
	trace(room, mouth, stop)


static func trace(room: Node3D, from: Vector3, to: Vector3) -> void:
	if _blind or room == null or from.distance_to(to) < 0.05:
		return
	var line := beam(TRACE)
	room.add_child(line)
	stretch(line, from, to, TRACE_M)
	var t := line.create_tween().set_process_mode(Tween.TWEEN_PROCESS_PHYSICS)
	t.tween_property(line, "transparency", 1.0, TRACE_TICKS / 60.0)
	t.tween_callback(line.queue_free)


## A straight thin line, drawn over everything when `over`. See stretch.
static func beam(color: Color, over := false) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = Vector3.ONE
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.no_depth_test = over
	m.albedo_color = color
	b.material = m
	mi.mesh = b
	mi.top_level = true
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	return mi


static func stretch(line: MeshInstance3D, from: Vector3, to: Vector3, thick: float) -> void:
	var z := to - from
	if z.length() < 0.01:
		return
	line.global_transform = Transform3D(Basis.looking_at(z, Vector3.UP if absf(z.normalized().y) < 0.99 else Vector3.RIGHT).scaled_local(Vector3(thick, thick, z.length())), (from + to) * 0.5)


## An empty case hops out to `side`, bounces and lies there until it is swept up.
static func casing(room: Node3D, at: Vector3, side: Vector3, color := BRASS, size := Vector3(0.028, 0.028, 0.065)) -> void:
	casings += 1
	if _blind or room == null:
		return
	var b := RigidBody3D.new()
	b.mass = 0.1
	b.collision_layer = Layers.DEBRIS
	b.collision_mask = Layers.WORLD
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.4
	bm.material = m
	mi.mesh = bm
	var c := CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	(c.shape as BoxShape3D).size = size
	b.add_child(mi)
	b.add_child(c)
	b.position = room.global_transform.affine_inverse() * at
	room.add_child(b)
	var other := fposmod(casings * 0.618, 1.0)          # no two alike
	b.linear_velocity = side * lerpf(1.4, 2.2, other) + Vector3.UP * lerpf(2.6, 1.8, other)
	b.angular_velocity = Vector3(12.0, 26.0 * other - 8.0, 18.0)
	DebrisBudget.add(b)


## Something goes off, `r` m to each side: a burst of orange squares, grey ones that hang and rise after them, and dust along the floor.
static func blast(room: Node3D, at: Vector3, r: float) -> void:
	if _blind or room == null:
		return
	# by an outer wall it goes up and into the room: squares do not stop at a wall
	var way := Vector3.UP
	var half := (room as TestRoom).extent() * 0.5 if room is TestRoom else Vector2(INF, INF)
	way.x = -signf(at.x) * 2.0 * maxf(1.0 - (half.x - absf(at.x)) / r, 0.0)
	way.z = -signf(at.z) * 2.0 * maxf(1.0 - (half.y - absf(at.z)) / r, 0.0)
	var open := way == Vector3.UP
	var fire := _squares(FIRE, 0.1, 0.3)
	fire.amount = 90
	fire.lifetime = 0.55
	fire.explosiveness = 0.95
	fire.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	fire.emission_sphere_radius = 0.3
	fire.direction = way.normalized()
	fire.spread = 110.0 if open else 65.0
	fire.initial_velocity_min = r * 1.2
	fire.initial_velocity_max = r * 4.4
	fire.damping_min = r * 3.0
	fire.damping_max = r * 6.0
	fire.gravity = Vector3(0, 1.5, 0)
	_go(room, fire, at)
	var smoke := _squares(SMOKE, 0.16, 0.38)
	smoke.amount = 46
	smoke.lifetime = 1.5
	smoke.explosiveness = 0.85
	smoke.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	smoke.emission_sphere_radius = r * 0.3
	smoke.direction = way.normalized()
	smoke.spread = 75.0 if open else 50.0
	smoke.initial_velocity_min = r * 0.4
	smoke.initial_velocity_max = r * 1.5
	smoke.damping_min = r * 0.7
	smoke.damping_max = r * 1.2
	smoke.gravity = Vector3(0, 1.2, 0)
	_go(room, smoke, at)
	dust(room, Vector3(at.x, 0.1, at.z), r * 0.9, 24, Color(0.45, 0.43, 0.4, 0.3))


## A cracker: squares of its own colours out to `r` m, that sink and go out. Nothing white, and nothing that covers anything.
static func burst(room: Node3D, at: Vector3, r: float, colors: Array[Color]) -> void:
	if _blind or room == null:
		return
	var p := _squares(colors, 0.05, 0.13)
	p.amount = 30
	p.lifetime = 0.6
	p.explosiveness = 0.97
	p.direction = Vector3.UP
	p.spread = 180.0
	p.initial_velocity_min = r * 2.0
	p.initial_velocity_max = r * 5.0
	p.damping_min = r * 4.0
	p.damping_max = r * 7.0
	p.gravity = Vector3(0, -2.5, 0)
	_go(room, p, at)


## What a burning ball leaves behind it on its way.
static func tail(ball: Node3D, colors: Array[Color]) -> void:
	if _blind:
		return
	var p := _squares(colors, 0.03, 0.08)
	p.amount = 12
	p.lifetime = 0.3
	p.local_coords = false
	p.spread = 180.0
	p.initial_velocity_max = 0.5
	p.gravity = Vector3(0, -1.5, 0)
	ball.add_child(p)


## What burns, `r` to each side: squares that rise and get smaller, a few of them smoke. For as long as whoever asked for it wants.
static func flames(room: Node3D, at: Vector3, r: float) -> CPUParticles3D:
	if _blind:
		return null
	var hot := FIRE.duplicate()
	hot.append(SMOKE[0])
	var p := _squares(hot, 0.06, 0.17)
	p.amount = 34
	p.lifetime = 0.6
	p.local_coords = false
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = r
	p.direction = Vector3.UP
	p.spread = 14.0
	p.initial_velocity_min = 0.7
	p.initial_velocity_max = 2.2
	p.gravity = Vector3(0, 1.5, 0)
	p.position = at
	room.add_child(p)
	return p


## The flame out of a gas torch, along +Y.
static func torch(on: Node3D) -> CPUParticles3D:
	if _blind:
		return null
	var p := _squares(FIRE, 0.07, 0.22)
	(p.scale_amount_curve as Curve).set_point_value(0, 0.3)
	(p.scale_amount_curve as Curve).set_point_value(1, 1.0)
	p.amount = 90
	p.lifetime = 0.35
	p.local_coords = false
	p.direction = Vector3.UP
	p.spread = 7.0
	p.initial_velocity_min = 5.0
	p.initial_velocity_max = 7.0
	p.gravity = Vector3(0, 2.0, 0)
	p.emitting = false
	on.add_child(p)
	return p


## What something that runs tears out of what it bites: a spray of small squares, back along `way`; `hot`: they are sparks.
static func grit(room: Node3D, at: Vector3, way: Vector3, color: Color, hot: bool) -> void:
	chips_flown += 8
	if _blind or room == null:
		return
	var its: Array[Color] = [color, color.darkened(0.25), color.lightened(0.12)]
	var p := _squares(FIRE if hot else its, 0.025 if hot else 0.035, 0.05 if hot else 0.075)
	p.amount = 14 if hot else 9
	p.lifetime = 0.42
	p.explosiveness = 0.75
	p.direction = (way + Vector3.UP * 0.5).normalized()
	p.spread = 24.0
	p.initial_velocity_min = 2.0
	p.initial_velocity_max = 6.5 if hot else 4.0
	p.gravity = Vector3(0, -9.8, 0)
	_go(room, p, at)


## Grey squares out of a small motor. It is started and stopped by Motor.
static func exhaust() -> CPUParticles3D:
	var p := _squares(SMOKE, 0.025, 0.06)
	p.amount = 14
	p.lifetime = 0.6
	p.local_coords = false
	p.spread = 22.0
	p.initial_velocity_min = 0.6
	p.initial_velocity_max = 1.4
	p.gravity = Vector3(0, 1.0, 0)
	p.emitting = false
	return p


## A flame out of a broken valve, at `at` on the thing and up from it, for as long as the thing is there.
static func valve(on: Node3D, at: Vector3) -> CPUParticles3D:
	if _blind:
		return null
	var p := _squares(FIRE, 0.05, 0.13)
	p.amount = 60
	p.lifetime = 0.32
	p.local_coords = false
	p.direction = Vector3.UP
	p.spread = 16.0
	p.initial_velocity_min = 2.5
	p.initial_velocity_max = 5.0
	p.gravity = Vector3(0, 2.0, 0)
	p.position = at
	on.add_child(p)
	return p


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
static func jet(horn: Node3D, mouth: float, white := Color(0.9, 0.9, 0.88)) -> CPUParticles3D:
	if _blind:
		return null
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


## Something stuck in the face for as long as the victim cannot see. `from`: the side it came from; there it is too, and all
## the way round to his eyes.
static func face_dirt(victim: Actor, mat: Defs.Mat, from := Vector3.ZERO) -> void:
	if _blind or victim.body == null:
		return
	var at := BoneAttachment3D.new()
	at.bone_name = "Head"
	victim.body.skeleton.add_child(at)
	var c: Color = COLOR[Defs.Mat.SOIL if mat == Defs.Mat.CERAMIC else mat]
	var sm := StandardMaterial3D.new()
	sm.albedo_color = c
	sm.roughness = 1.0
	var side := victim.bone_now(&"Head").basis.inverse() * from
	var turn := atan2(side.x, side.z) if from else 0.0
	var many := 6 + 6 * ceili(absf(turn) / DIRT_WIDE - 0.5)
	for i in many:
		var mi := MeshInstance3D.new()
		var s := SphereMesh.new()
		s.radius = 0.055 + 0.012 * (i % 3)
		s.height = s.radius * 1.3
		s.radial_segments = 10
		s.rings = 5
		s.material = sm
		mi.mesh = s
		var on := Basis(Vector3.UP, turn * (i / 6) / maxf(many / 6 - 1, 1.0))
		mi.transform = Transform3D(on, on * Vector3(sin(i * 2.1) * 0.07, 0.1 + cos(i * 1.7) * 0.07, 0.1 - 0.042 * (1.0 - on.z.z)))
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


## Current: thin crooked sparks that jump about for `seconds`, over a body or `flat` over water. Blue, small and never a flash.
static func sparks(parent: Node3D, at: Vector3, size: float, flat := false, seconds := 0.5) -> void:
	if _blind:
		return
	var mi := MeshInstance3D.new()
	var im := ImmediateMesh.new()
	mi.mesh = im
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Color(0.45, 0.72, 1.0)
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = at
	parent.add_child(mi)
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(at) + int(size * 100.0)
	var draw := func() -> void:
		im.clear_surfaces()
		im.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 7:
			var a := Vector3.RIGHT.rotated(Vector3.UP, rng.randf() * TAU) * size * rng.randf_range(0.3, 1.0)
			a.y = 0.0 if flat else rng.randf_range(-size * 1.5, size * 1.5)
			for k in 4:
				var b := a + Vector3(rng.randf_range(-1, 1), 0.15 if flat else rng.randf_range(-1, 1), rng.randf_range(-1, 1)) * size * 0.35
				if flat:
					b.y = rng.randf_range(0.0, 0.08)
				var w := (b - a).cross(Vector3.UP + Vector3.BACK).normalized() * 0.011
				for v: Vector3 in [a - w, a + w, b + w, a - w, b + w, b - w]:
					im.surface_add_vertex(v)
				a = b
		im.surface_end()
	draw.call()
	var t := Timer.new()
	t.wait_time = 0.05
	t.autostart = true
	t.process_callback = Timer.TIMER_PROCESS_PHYSICS
	t.timeout.connect(draw)
	mi.add_child(t)
	mi.create_tween().tween_callback(mi.queue_free).set_delay(seconds)


## Thin steam off something hot, `r` wide. The caller starts it.
static func steam(r: float) -> CPUParticles3D:
	var p := _soft_particles(Color(0.94, 0.94, 0.94, 0.3), 0.2, 0.55)
	p.amount = 20
	p.lifetime = 1.1
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	p.emission_sphere_radius = r * 0.6
	p.direction = Vector3.UP
	p.spread = 12.0
	p.gravity = Vector3.ZERO
	p.initial_velocity_min = 0.5
	p.initial_velocity_max = 0.9
	p.use_fixed_seed = true
	return p


## Sheets of paper that burst out from `r` / 3 round the middle and down on the floor: over whoever stands there, or beside it
## on the side of the camera, they would hide him.
static func sheets(r: float) -> CPUParticles3D:
	var p := CPUParticles3D.new()
	var q := PlaneMesh.new()
	q.size = Vector2(0.21, 0.297)
	var m := StandardMaterial3D.new()
	m.albedo_color = PatchLook.PAPER
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	q.material = m
	p.mesh = q
	p.amount = 34
	p.one_shot = true
	p.explosiveness = 0.95
	p.lifetime = 0.85
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_DIRECTED_POINTS
	var from := PackedVector3Array()
	var out := PackedVector3Array()
	for i in p.amount:
		var way := Vector3.RIGHT.rotated(Vector3.UP, TAU * i / p.amount)
		from.append(way * r / 3.0)
		out.append((way + Vector3.UP * 0.3).normalized())
	p.emission_points = from
	p.emission_normals = out
	p.position.y = 0.8
	p.direction = Vector3.BACK       # along each point's own normal
	p.spread = 12.0
	p.initial_velocity_min = 0.9 * r
	p.initial_velocity_max = 2.2 * r
	p.damping_min = 0.4
	p.damping_max = 0.9
	p.gravity = Vector3(0, -3.2, 0)
	p.angular_velocity_min = -220.0
	p.angular_velocity_max = 220.0
	p.particle_flag_rotate_y = true
	p.use_fixed_seed = true
	return p
