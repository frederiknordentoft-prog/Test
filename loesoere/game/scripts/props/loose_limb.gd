class_name LooseLimb
extends Prop
## An arm, a leg or a head that has come off a robot: his own, in his colours and with what he wore on it. It lies there as a thing like
## any other, to be picked up, struck with and thrown, but the shop never sold it: it costs nothing and is counted nowhere.

const DRIPS_S := 5.0
const DRIPS := 25                 ## ticks between two drops
const LIT := 80                   ## ticks what glows on it flickers before it goes out
const CLEAR := 30                 ## ticks it passes the one it came off
const HIGH := 0.1                 ## nobody falls over it, m
const BENT := {"LowerArm": 0.45, "LowerLeg": -0.35}      ## at the elbow and the knee it is bent so much as it lies, radians
const FLIES_MS := Vector2(2.6, 6.0)      ## off the way of the blow: by one that just did it, and by the hardest
const UP_MS := Vector2(2.2, 3.4)
const SPINS := 13.0
## id, name, kg, how it is held and bite
const KINDS := {
	"UpperArm": [&"loose_arm", "Arm", 3.6, Defs.Grip.ONE_HAND, 0.85], "LowerArm": [&"loose_forearm", "Underarm", 2.0, Defs.Grip.ONE_HAND, 0.85],
	"UpperLeg": [&"loose_leg", "Ben", 7.0, Defs.Grip.LONG, 0.85], "LowerLeg": [&"loose_shin", "Underben", 3.8, Defs.Grip.ONE_HAND, 0.9],
	"Head": [&"loose_head", "Hoved", 4.0, Defs.Grip.ONE_HAND, 1.0],
}
## how thick each half of it is and how far that goes on, m
const SOLID := {"UpperArm": Vector2(0.06, 0.28), "LowerArm": Vector2(0.05, 0.43), "UpperLeg": Vector2(0.085, 0.4), "LowerLeg": Vector2(0.065, 0.42)}
const FOOT := Vector3(0.09, 0.07, 0.25)
const SKULL_M := 0.125
static var _defs := {}

var _his: Opponent
var _lights: Array[MeshInstance3D] = []


static func clear() -> void:
	_defs.clear()


static func _def(kind: String) -> PropDef:
	if not _defs.has(kind):
		var k: Array = KINDS[kind]
		var d := PropDef.new()
		d.id = k[0]
		d.display_name = k[1]
		d.mass_kg = k[2]
		d.grip = k[3]
		d.bite = k[4]
		d.material = Defs.Mat.METAL
		d.durability_hits = 6
		d.throw_speed_ms = 11.0
		var how := "long" if d.grip == Defs.Grip.LONG else "one"
		d.light = AttackLib.get_attack(how + "_light")
		d.heavy = AttackLib.get_attack(how + "_heavy")
		_defs[kind] = d
	return _defs[kind]


## What hangs from `bone` of his comes off by that blow, and is on its way.
static func off(o: Opponent, bone: String, e: HitEvent) -> LooseLimb:
	var kind := bone.trim_prefix("Left").trim_prefix("Right")
	var l := LooseLimb.new()
	l._his = o
	l.def = _def(kind)
	var sk := o.body.skeleton
	var first := sk.get_bone_global_rest(sk.find_bone(bone))
	for n in RobotParts.from(bone):
		var rest := sk.get_bone_global_rest(sk.find_bone(n))
		var at := first.affine_inverse() * rest
		var half := n.trim_prefix("Left").trim_prefix("Right")
		if n != bone:
			at.basis = at.basis * Basis((rest.basis.inverse() * rest.basis.y.cross(Vector3.BACK)).normalized(), BENT[half])
		l._looks_like(o, n, at)
		l._is_solid(half, at)
	var end := Clothes._socket(bone, Vector3.DOWN)
	l.add_child(end)
	var hand := 0.36 if def_is_long(l.def) else 0.1
	l._mark("GripA", hand)
	if def_is_long(l.def):
		l._mark("GripB", hand - 0.25)
	o.get_parent().add_child(l)
	l.global_transform = o.bone_now(StringName(bone)).orthonormalized()
	l.reset_physics_interpolation()
	var hard := clampf(inverse_lerp(100.0, 450.0, e.harm_ns()), 0.0, 1.0)
	var rng := o.rng
	l.instigator = e.attacker
	l.linear_velocity = e.way() * lerpf(FLIES_MS.x, FLIES_MS.y, hard) + Vector3.UP * lerpf(UP_MS.x, UP_MS.y, hard)
	l.angular_velocity = (Vector3.UP.cross(e.way()) + Vector3(rng.randf_range(-0.6, 0.6), rng.randf_range(-0.6, 0.6), rng.randf_range(-0.6, 0.6))).normalized() * SPINS
	o.passes(l, true)
	DebrisBudget.add_limb(l)
	return l


static func def_is_long(d: PropDef) -> bool:
	return d.grip == Defs.Grip.LONG


## The half of it that hung from `bone`, dyed as he is now and with his clothes on; not what was burnt on it when it broke.
func _looks_like(o: Opponent, bone: String, at: Transform3D) -> void:
	var on := Node3D.new()
	on.transform = at
	add_child(on)
	var mi := MeshInstance3D.new()
	mi.mesh = RobotParts.loose[bone]
	RobotParts.dyed(mi, RobotParts._whole(o))
	on.add_child(mi)
	for n in Clothes._on(o, bone).get_children():
		if n is MeshInstance3D and not n.has_meta(&"alone"):
			var worn := n.duplicate() as MeshInstance3D
			worn.material_override = null
			worn.material_overlay = null      # the line is round who is in the fight
			worn.visible = true
			on.add_child(worn)
			if n.has_meta(&"light"):
				_lights.append(worn)


func _is_solid(half: String, at: Transform3D) -> void:
	if half == "Head":
		var ball := SphereShape3D.new()
		ball.radius = SKULL_M
		_shape(ball, Transform3D(Basis.IDENTITY, Vector3(0.0, 0.12, 0.0)))
		angular_damp = 2.0
		return
	var s: Vector2 = SOLID[half]
	var c := CylinderShape3D.new()
	c.radius = s.x
	c.height = s.y
	_shape(c, at * Transform3D(Basis.IDENTITY, Vector3.UP * s.y * 0.5))
	if half == "LowerLeg":
		var b := BoxShape3D.new()
		b.size = FOOT
		_shape(b, at * Transform3D(Basis.IDENTITY, Vector3(0.0, s.y + FOOT.y * 0.5, FOOT.z * 0.25)))


func _shape(s: Shape3D, at: Transform3D) -> void:
	var c := CollisionShape3D.new()
	c.shape = s
	c.transform = at
	add_child(c)
	c.owner = self                    # Prop only finds what is its own


## By the torn end, with the hand or the foot out ahead.
func _mark(called: String, up: float) -> void:
	var m := Marker3D.new()
	m.name = called
	m.transform = Transform3D(Basis(Vector3.UP.cross(Vector3.FORWARD), Vector3.UP, Vector3.FORWARD), Vector3.UP * up)
	add_child(m)


func _ready() -> void:
	super()
	height = HIGH


func _physics_process(delta: float) -> void:
	super(delta)
	if _tick == CLEAR and is_instance_valid(_his):
		_his.passes(self, false)
	if _tick <= LIT:
		for mi in _lights:
			mi.visible = _tick == LIT or hash(_tick / 4) % 3 > 0
			if _tick == LIT:
				mi.set_surface_override_material(0, Clothes._dye(Clothes.OFF))
	if _tick < DRIPS_S * 60.0 and _tick % DRIPS == 0:
		PixelBlood.burst(get_parent(), global_position, Vector3.ZERO, 2)


## In pieces it is only what was in it.
func breaks_open() -> void:
	PixelBlood.burst(get_parent(), global_position, Vector3.ZERO, 30, 6)
