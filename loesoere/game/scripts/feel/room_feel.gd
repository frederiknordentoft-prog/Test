class_name RoomFeel
extends Node
## The room answers: dust off the floor, chips off the thing, loose things jump, and the controller shakes.

const JUMP_M := 1.4
const THUD_NS := 150.0           ## only the heaviest thing shakes the floor when it comes down
const THUD_M := 0.1              ## and the camera with it
const RING_MAN_M := 0.9
const LIMB_BREAKS := Vector2i(30, 4)     ## so many pixels and bits come out of a joint that breaks
const LIMB_OFF := Vector2i(70, 7)        ## and of one that is torn open
const ACROSS_DEG := 35.0         ## further than this off the line to him, a blow sweeps across him


var _bites := 0


func _ready() -> void:
	Events.hit_landed.connect(_on_hit)
	Events.crashed.connect(func(e: HitEvent) -> void: PixelBlood.struck(_room(), e))
	Events.limb_broken.connect(func(_o: Node3D, _part: StringName, at: Vector3, way: Vector3) -> void:
		PixelBlood.burst(_room(), at, way, LIMB_BREAKS.x, LIMB_BREAKS.y)
		ImpactFx.sparks(_room(), at, 0.28, false, 0.3)
		(_room() as TestRoom).camera.kick(way, THUD_M))
	Events.limb_torn.connect(func(_o: Node3D, _part: StringName, at: Vector3, way: Vector3) -> void:
		PixelBlood.burst(_room(), at, way, LIMB_OFF.x, LIMB_OFF.y)
		ImpactFx.sparks(_room(), at, 0.4, false, 0.35)
		(_room() as TestRoom).camera.kick(way, THUD_M * 1.6))
	Events.fixed_struck.connect(_on_fixed)
	Events.cocked.connect(func(_a: Node3D) -> void:
		if Input.get_connected_joypads().size() > 0:
			Input.start_joy_vibration(0, 0.3, 0.0, 0.06))
	Events.prop_broken.connect(_on_broken)
	Events.prop_bumped.connect(_on_bump)
	Events.prop_torn.connect(_on_torn)
	Events.body_landed.connect(_on_body)
	Events.rack_struck.connect(_on_rack)
	Events.prop_state_changed.connect(_on_state)


func _room() -> Node3D:
	return get_parent() as Node3D


## How big a ring of dust a thing beats out of an opponent, m: the heavier the blow, the bigger, and always more than a
## fist does. None for what goes to pieces on him; the pieces say it, and dust would hide them.
static func ring_of(e: HitEvent) -> float:
	if e.prop == null and e.kg > 0.0:
		return RING_MAN_M           # a whole man
	if e.jet or e.prop == null or not e.victim is Opponent or (e.prop as Prop).def.durability_hits == 1:
		return 0.0
	return remap(clampf(e.impulse_ns, 55.0, 130.0), 55.0, 130.0, 0.45, 0.75) * sqrt(e.power)


## To which side of him a blow swept; zero for one that came straight at him, up or down.
static func across(e: HitEvent) -> Vector3:
	var flat := e.swing.slide(Vector3.UP)
	return flat.slide(e.direction).normalized() if flat.length() > absf(e.swing.y) * 2.0 and flat.angle_to(e.direction) > deg_to_rad(ACROSS_DEG) else Vector3.ZERO


func _on_hit(e: HitEvent) -> void:
	if e.burns:
		return
	if e.grinds:
		_bitten(e)
		return
	if e.shot:
		_is_shot(e)
		return
	var heavy := clampf(e.harm_ns() / 110.0, 0.0, 1.0)
	var human := e.attacker is Player or e.victim is Player
	if human and Input.get_connected_joypads().size() > 0:
		Input.start_joy_vibration(0, 0.25 + 0.4 * heavy, 0.2 + 0.8 * heavy, 0.08 + 0.12 * heavy)
	if e.met:
		# the thing took it: what flies is off that, and nothing is beaten out of him
		ImpactFx.chips(_room(), e.point, -e.direction, (e.met as Prop).def.material, 10, 3.0)
	if e.prop and not e.jet:
		ImpactFx.chips(_room(), e.seen_at(), e.direction, (e.prop as Prop).def.material, 4 + int(10.0 * heavy), 2.0 + 3.0 * heavy)
	if e.victim is Prop:
		var p := e.victim as Prop
		_out_of(e, p.def.material, Harm.color_of(p))
	var size := ring_of(e)
	if size > 0.0:
		ImpactFx.ring(_room(), e.seen_at() - e.direction * 0.1, size, across(e))
	var fist := Actor.fist_of(e)
	if fist and fist.bends > 0.0 and e.victim is Opponent and e.met == null:
		# from under a sole it comes out on this side of him and up; along the kick it would be gone behind his back
		var kick := fist.id == &"kick"
		ImpactFx.slap(_room(), e.point - e.direction * (0.1 if kick else 0.0), Vector3.UP - e.direction * 0.5 if kick else fist.drives(e.direction), (0.4 if kick else 0.5) * fist.bends)
	if e.victim is Opponent and e.met == null and not e.jet:
		PixelBlood.struck(_room(), e)
	if e.victim is Actor and e.impulse_ns > 40.0:
		# out from under one who lies there it goes to all sides
		var down := (e.victim as Actor).is_down()
		ImpactFx.dust(_room(), (e.victim as Actor).body_at() + Vector3.UP * 0.08, (0.6 + 0.5 * heavy) * (1.5 if down else 1.0), (5 + int(7.0 * heavy)) * (2 if down else 1))
	if e.impulse_ns < 60.0:
		return
	_jump(e.point, JUMP_M, heavy, [e.prop, e.victim])
	if e.prop == null and e.kg > 0.0:
		(_room() as TestRoom).camera.kick(e.direction, THUD_M * 2.0)


## A bullet: what is in the one it gets into comes out of him along it, and a thing gives squares in its own colour.
func _is_shot(e: HitEvent) -> void:
	if e.met:
		ImpactFx.chips(_room(), e.point, -e.direction, (e.met as Prop).def.material, 10, 3.0)
	elif e.victim is Prop:
		_out_of(e, (e.victim as Prop).def.material, Harm.color_of(e.victim as Prop))
	elif e.victim is Opponent:
		PixelBlood.struck(_room(), e)


## Twelve times a second, so it is little each time: pixels out of a robot, and grit in its own colour, or sparks, out of a thing.
func _bitten(e: HitEvent) -> void:
	_bites += 1
	var back := (-e.direction + e.direction.cross(Vector3.UP) * (0.9 if _bites % 2 else -0.9)).normalized()
	if e.victim is Opponent:
		PixelBlood.burst(_room(), e.point, back, 7, int(_bites % 5 == 0))
		if (e.prop as Prop).has_node("Disc"):       # a disc on iron
			ImpactFx.grit(_room(), e.point, back, Color.BLACK, true)
	elif e.victim is Prop:
		_grit(e, back, (e.victim as Prop).def.material, Harm.color_of(e.victim as Prop))


func _grit(e: HitEvent, back: Vector3, mat: Defs.Mat, color: Color) -> void:
	ImpactFx.grit(_room(), e.point, back, color, mat in [Defs.Mat.METAL, Defs.Mat.CERAMIC])


## What a blow knocks out of a thing: squares in its own colour, back at whoever struck it and up. Something soft gives few.
func _out_of(e: HitEvent, mat: Defs.Mat, color: Color) -> void:
	var hard := clampf(e.impulse_ns * Harm.hardness(e) / 150.0, 0.0, 1.0)
	ImpactFx.chips(_room(), e.point - e.direction * 0.05, -e.direction + Vector3.UP * 0.4, mat, 5 + int(13.0 * hard), 2.0 + 2.5 * hard, color, 1.0 + 0.6 * hard)


## A wall, a shelf, a counter.
func _on_fixed(e: HitEvent) -> void:
	var stuff: Array = e.victim.get_meta(&"stuff")
	if e.grinds:
		_bites += 1
		_grit(e, (-e.direction + e.direction.cross(Vector3.UP) * (0.8 if _bites % 2 else -0.8)).normalized(), stuff[0], stuff[1])
		return
	_out_of(e, stuff[0], stuff[1])
	if e.shot:
		return
	if e.prop:
		ImpactFx.chips(_room(), e.point, -e.direction, (e.prop as Prop).def.material, 4, 2.5)
	if e.attacker is Player and e.impulse_ns >= 60.0:
		(_room() as TestRoom).camera.kick(-e.direction, 0.04)


func _jump(at: Vector3, far: float, hard: float, but: Array) -> void:
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var d := p.global_position.distance_to(at)
		if not p in but and not p.freeze and d < far:
			p.apply_central_impulse(Vector3.UP * p.mass * 0.7 * hard * (1.0 - d / far))


func _on_broken(p: Node3D, _by: Node3D) -> void:
	if p is LooseLimb:
		(p as LooseLimb).breaks_open()
	ImpactFx.chips(_room(), p.global_position, Vector3.UP, (p as Prop).def.material, 18, 4.5)
	ImpactFx.dust(_room(), p.global_position, 0.9, 10)


func _on_bump(p: Node3D, at: Vector3, ns: float) -> void:
	if ns > 25.0:
		ImpactFx.dust(_room(), at, clampf(ns / 90.0, 0.35, 1.2), 5)
	if ns > THUD_NS:
		_jump(at, JUMP_M * 2.0, 2.0, [p])
		(_room() as TestRoom).camera.kick(Vector3.DOWN, THUD_M)


func _on_torn(p: Node3D, _by: Node3D) -> void:
	var at := (p as Prop).anchor.rest.origin if (p as Prop).anchor else p.global_position
	ImpactFx.dust(_room(), at, 0.9, 14, Color(0.72, 0.71, 0.68, 0.2))
	ImpactFx.chips(_room(), at, Vector3.BACK, Defs.Mat.PAPER, 16, 3.0)


func _on_body(_a: Node3D, at: Vector3, speed: float) -> void:
	ImpactFx.dust(_room(), Vector3(at.x, 0.06, at.z), clampf(0.5 + speed * 0.2, 0.5, 1.3), 10)


## A man against a rack; what is swung at one is a bump and shakes the room already.
func _on_rack(who: Node3D, at: Vector3, push: Vector3) -> void:
	if who is Actor:
		ImpactFx.dust(_room(), at, 1.0, 10)
		(_room() as TestRoom).camera.kick(push.normalized(), THUD_M * minf(push.length() / 4.0, 1.0))


func _on_state(p: Node3D, _from: Defs.PropState, to: Defs.PropState) -> void:
	if to == Defs.PropState.STRAINING:
		ImpactFx.dust(_room(), p.global_position + Vector3.UP * 0.1, 0.3, 5, Color(0.72, 0.71, 0.68, 0.2))
