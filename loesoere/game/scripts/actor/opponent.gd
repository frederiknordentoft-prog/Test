class_name Opponent
extends Actor
## Always a physical body that follows its animation (puppet). A blow is momentum into one bone; whether he stays up is
## decided by the body, not by a table of animations.

enum Do { FIGHT, ATTACK, DOWN, RISING, OUT }

const TOUGHNESS_NS := 260.0
const NEAR := 1.1
const FAR := 1.6
const PACE := 1.7
const RUN := 3.8                ## as fast as he comes when the other one is far away, m/s
const CATCH_UP := 1.4           ## and how much faster he goes for each metre there is between them
const BACK_OFF_KG := 8.0
const TRIP_HEIGHT := 0.15
const SEAT_HEIGHT := 0.4        ## something this high catches his legs: the rest of him goes on, over and onto it
const OVER_S := 0.24            ## how long his hips are on the way to the middle of it
const OVER_ABOVE := 0.75        ## how high they are then, m
const OVER_SPIN := 2.6          ## how fast he goes over backwards meanwhile, rad/s
## No lower than this with the middle of what he lands on, m: half as high as it is thick.
const LOWEST := {"Head": 0.06, "LeftLowerArm": 0.025, "RightLowerArm": 0.025}
const LIFT := 20.0              ## how fast it is brought back, m/s per m
const DOWN_MIN_S := 0.7
const QUIET_S := 0.12           ## his hips have lain still for this long: he starts to get up
const RISE_SPEED := 1.35
const FRONT_FROM_S := 0.25      ## the clip from face down begins with lying still; he has done that already
const LUNGE_TICKS := 12
const LUNGE := 0.035            ## how far a blow carries him in on the other one, m a tick
const LANDED_TICKS := 8         ## after the hit stop his back foot has come through and is down
const CAUGHT_UP_M := 0.1
const BONE_MS := 9.0
const STAGGER := 0.045          ## m/s he is sent backwards per N·s of a blow that makes him stumble
const STRUCK_NS := 90.0         ## a blow this hard bends him all the way
const OWN_DRIFT := 0.6
## How firmly his legs are held to the animation while he stands on them: loose, they trail after the hips and hang.
const FIRM := {"UpperLeg": 0.6, "LowerLeg": 0.7, "Foot": 0.95}
const SINK := 0.08              ## how far the hips go down over the feet after his own blow, m
const SINK_STEP := 0.01         ## m a tick, down; up again at a third of it
const HOP_TICKS := 16
const HOP := 3.4                ## how fast he gets away from something hot, m/s
const HOP_REELING := 2.4        ## and so much faster than he staggers, when he is staggering; any more and he falls
const BAIT_M := 9.0             ## he sees something he wants from so far
const BAIT_S := 2.6             ## and stands there with it in his mind for so long
const BAIT_AT := 0.55            ## so far from it he gets down on one knee, m
const REACH_S := 0.6            ## it takes his hand so long to get to it
const TAKES_KG := 6.0           ## what is no heavier than this he picks up; at the rest he keeps tugging
const SLIP_UP := 1.9            ## his feet go up this fast when they slide from under him, m/s
const STANDS: Array[String] = ["shocked", "stooping", "beholding", "tangled"]
const REEL := 1.3               ## how fast he backs out of a jet he cannot see through, m/s
## How much harder than physics a blow moves the body. A film punch, not a real one.
const PUNCH := {Defs.Reaction.FLINCH: 1.8, Defs.Reaction.STUMBLE: 1.25, Defs.Reaction.KNOCKDOWN: 1.7}
## What flies up when he gets something down on him where he lies, and how fast, m/s
const JOLTED: Array[String] = ["Head", "LeftLowerArm", "RightLowerArm", "LeftLowerLeg", "RightLowerLeg"]
const JOLT := 4.0
const LOW: Array[StringName] = [&"Hips", &"LeftUpperLeg", &"RightUpperLeg", &"LeftLowerLeg", &"RightLowerLeg", &"LeftFoot", &"RightFoot"]
const RADII := {
	"UpperChest": 0.15, "Head": 0.12, "LeftUpperArm": 0.06, "RightUpperArm": 0.06, "LeftLowerArm": 0.05, "RightLowerArm": 0.05,
	"LeftFoot": 0.03, "RightFoot": 0.03,          # any thicker and the floor holds the ball of the foot up, toes hanging
}

signal gone

var ragdoll: ActiveRagdoll
var doing := Do.FIGHT
var enemy: Actor
var rng := RandomNumberGenerator.new()
var passive := false             ## stands there; for tests and pictures
var tripped := 0                 ## how often he fell over something
var fell_back := 0

var _tick := 0
var _cool := 60
var _strafe := 1.0
var _back_off := 0
var _down_t := 0.0
var _quiet := 0.0               ## s his hips have lain still
var _step_v := Vector3.ZERO
var _flat := Vector3.ZERO
var _rise_clip := ""
var _rise_t := 0.0
var _rolling := false
var _held_v := {}
var _struck: StruckPose          ## what the last blow does to him, until it has run through him
var _struck_t := 0.0             ## s since the hit stop let him go
var _guide: FallGuide            ## leads him over the edge when a blow knocks him down
var _last_seen := Vector3.ZERO
var _hurt_floor := false
var _still_ticks := 0
var _lunge := 0
var _max_drift := 0.0
var _jet := 0                    ## ticks he still counts as standing in the jet
var _hop := 0
var _hop_dir := Vector3.ZERO
var bait: Prop:                  ## what he goes for instead of the other one; when he has had enough of it he drops it
	set(p):
		if p == null and _has_bait() and bait.has_node("Attached"):
			(bait.get_node("Attached") as Attached).let_go()
		bait = p
var _bait_s := 0.0
var _shows := ""                 ## the clip for what is the matter with him
var _reel := Vector3.ZERO        ## the way he staggers while he cannot see


func _ready() -> void:
	super()
	add_to_group("opponents")
	max_ns = TOUGHNESS_NS
	_last_seen = enemy.global_position if enemy else global_position
	body.physical = true
	body.tint(Color(0.2, 0.3, 0.42), Color(0.75, 0.2, 0.16))
	var profile := RagdollProfile.humanoid()
	for bone: String in RADII:
		profile.bones[bone]["radius"] = RADII[bone]
	ragdoll = ActiveRagdoll.create(body.skeleton, profile)
	ragdoll.collision_layer = Layers.RAGDOLL
	ragdoll.collision_mask = Layers.WORLD | Layers.PROPS
	ragdoll.lateral_steps = true
	ragdoll.wall_mask = Layers.WORLD
	_max_drift = ragdoll.balance_max_drift
	ragdoll.balance_lost.connect(_on_balance_lost)
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.set_meta(&"actor", self)
	Events.prop_state_changed.connect(_on_prop_state)
	for i in 3:
		await get_tree().process_frame
	if doing == Do.FIGHT and not ragdoll.is_running():
		ragdoll.puppet(true)


func is_down() -> bool:
	return doing == Do.DOWN or doing == Do.OUT or doing == Do.RISING


func is_physical() -> bool:
	return ragdoll != null and ragdoll.is_running()


func bone_at(point: Vector3) -> StringName:
	var best := &"UpperChest"
	var d := INF
	for n: String in ragdoll.bones:
		var x := (ragdoll.bones[n] as Node3D).global_position.distance_squared_to(point)
		if x < d:
			d = x
			best = StringName(n)
	return best


func body_at() -> Vector3:
	return hips().slide(Vector3.UP) if doing == Do.DOWN or doing == Do.OUT else global_position


func head() -> Transform3D:
	var pb := ragdoll.bones["Head"] as PhysicalBone3D
	return pb.global_transform * pb.body_offset.affine_inverse() if is_physical() else super()


func hips() -> Vector3:
	return (ragdoll.bones["Hips"] as Node3D).global_position


func sees_enemy() -> bool:
	return enemy != null and not enemy.dead and blind_s <= 0.0 and not Cloud.hides(global_position, enemy.global_position)


func _physics_process(delta: float) -> void:
	_tick += 1
	_tick_status(delta)
	if _hold_body():
		return
	body.frozen = false
	if doing in [Do.DOWN, Do.OUT, Do.RISING]:
		_on_the_floor(delta)
		return
	var want := Vector3.ZERO
	if doing == Do.FIGHT:
		_show_status(delta)
	if ragdoll.stumbling():
		if runner.active():
			interrupt()
	elif doing == Do.ATTACK:
		_attack()
	elif _jet > 0:
		want = _reel * REEL + _reel.cross(Vector3.UP) * sin(_tick * 0.13) * 0.5
	elif _hop > 0:
		_hop -= 1
		want = _hop_dir * HOP
	elif shock_s > 0.0 or stun_s > 0.0:
		pass
	elif look_s > 0.0:
		face((look_to - global_position).slide(Vector3.UP), 0.2)
	elif _wants_bait():
		want = _after_bait(delta)
	elif not passive:
		want = _decide()
	if blind_s > 0.0 and _jet == 0 and doing == Do.FIGHT and stun_s <= 0.0:
		want = _stagger_about()
	_flat = _flat.move_toward(want * pace(), (30.0 if _hop > 0 else 9.0) * delta)
	if ragdoll.stumbling():
		_hop = maxi(_hop - 1, 0)         # away from the heat now, on whatever feet he has
		_flat = ragdoll.stumble_velocity() + _hop_dir * (HOP_REELING if _hop > 0 else 0.0)
	velocity.y = 0.0 if is_on_floor() else velocity.y - FALL_G * delta
	# the hips were knocked off the animation: step under them, or the feet stay and the body folds
	# (his own lunge also leaves the body behind the animation for a moment; that is not losing his balance)
	_lunge = LUNGE_TICKS if runner.active() else maxi(_lunge - 1, 0)
	ragdoll.balance_max_drift = OWN_DRIFT if _lunge > 0 else _max_drift
	var off := Vector3.ZERO if _lunge > 0 else ragdoll.drift()
	_step_v = (_step_v + off * 18.0 * delta) * exp(-4.0 * delta) if ragdoll.is_puppet() else Vector3.ZERO
	var move := _flat + _step_v + _shove + (runner.glide_step() * 60.0 if runner.active() and root_s <= 0.0 else Vector3.ZERO)
	velocity.x = move.x
	velocity.z = move.z
	move_and_slide()
	body.velocity = Vector3(_flat.x + _step_v.x, 0.0, _flat.z + _step_v.z)
	if ragdoll.side_stepping():
		body.velocity = Vector3.ZERO
	body.guard = 0.0 if stun_s > 0.0 or shock_s > 0.0 or look_s > 0.0 or bait != null else 1.0
	body.footwork = blind_s <= 0.0 and stun_s <= 0.0 and not ragdoll.stumbling()
	body.lean = Vector2.ZERO
	if held:
		_hold_arms()
	_catch_himself()
	_tell_body()
	body.max_turn = PI if runner.swinging() else deg_to_rad(42.0)
	body.evaluate(delta)
	if held:
		held.hold_at(body.prop_world)
	if _struck:
		_struck_t += delta
		if not _struck.run_on(_struck_t):
			_struck = null
	if runner.active():
		strike()
	_trip_check()
	_tear_things()


# --- what things do to him --------------------------------------------------------------------------------------------

func bone_now(bone: StringName) -> Transform3D:
	var pb := ragdoll.bones.get(String(bone)) as PhysicalBone3D if is_physical() else null
	if pb == null:
		return super(bone)
	return (pb.global_transform * pb.body_offset.affine_inverse()).interpolate_with(super(bone), _at_hood)


func distract(at: Vector3, s: float) -> void:
	super(at, s)
	interrupt()


func shock_for(s: float) -> void:
	super(s)
	interrupt()


func hop_from(at: Vector3) -> void:
	super(at)
	if is_down():
		return
	interrupt()
	_hop_dir = (global_position - at).slide(Vector3.UP).normalized()
	if _hop_dir == Vector3.ZERO:
		_hop_dir = -facing()
	_hop_dir = _around(_hop_dir)
	_hop = HOP_TICKS


## Both feet on ahead and up, and the rest of him comes down behind them.
func slip(v: Vector3) -> void:
	_lose_footing(v, 1.0)


## The feet stay and the rest goes on, face first.
func trip(v: Vector3) -> void:
	_lose_footing(v, -1.0)


func _lose_footing(v: Vector3, feet: float) -> void:
	if is_down():
		return
	tripped += 1
	interrupt()
	var dir := v.slide(Vector3.UP).normalized()
	_go_down()
	ragdoll.release("fall")
	var spin := Vector3.UP.cross(dir) * -feet * 3.4
	var at := hips()
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.linear_velocity = v * 0.9 + spin.cross(pb.global_position - at) + Vector3.UP * SLIP_UP * 0.5
		pb.angular_velocity = spin
	for side: String in ["Left", "Right"]:
		for part: String in ["Foot", "LowerLeg"]:
			(ragdoll.bones[side + part] as PhysicalBone3D).linear_velocity += dir * feet * 1.6 + Vector3.UP * SLIP_UP * maxf(feet, 0.0)
	Events.actor_tripped.emit(self)


func _wants_bait() -> bool:
	if bait != null and (not is_instance_valid(bait) or bait.state == Defs.PropState.BROKEN or bait.holder != null and not _has_bait() or _bait_s <= 0.0):
		bait = null
	return bait != null


func _has_bait() -> bool:
	return is_instance_valid(bait) and bait.holder == self


## Told of something he wants, over there on the floor.
func tempt(by_thing: Prop) -> bool:
	if is_down() or dead or blind_s > 0.0 or global_position.distance_to(by_thing.global_position) > BAIT_M:
		return false
	interrupt()
	bait = by_thing
	_bait_s = BAIT_S
	return true


func _after_bait(delta: float) -> Vector3:
	if _has_bait():
		_bait_s -= delta
		return Vector3.ZERO
	var to := (bait.global_position - global_position).slide(Vector3.UP)
	face(to, 0.15)
	var far := to.length() - BAIT_AT
	if far > 0.12:
		return _around(to.normalized()) * minf(RUN * 0.8, PACE * 0.4 + far * 3.0)       # he does not run it over
	_bait_s -= delta
	var been := BAIT_S - _bait_s
	body.fist_left = false
	body.fist_to = bait.global_position
	body.fist = smoothstep(0.1, REACH_S, been)
	if been > REACH_S + 0.1 and bait.mass <= TAKES_KG and bait.can_grab() and not bait.is_anchored():
		Attached.on(bait, self, &"RightHand", LimbIK.grip_from_wrist(Transform3D.IDENTITY, false) * bait.grip_a(false).affine_inverse(), BAIT_S)
	return Vector3.ZERO


# --- fighting --------------------------------------------------------------------------------------------------------

func _decide() -> Vector3:
	if enemy == null or enemy.dead:
		return Vector3.ZERO
	var seen := sees_enemy()
	if seen:
		_last_seen = enemy.global_position
	_cool -= 1
	var to := (_last_seen - global_position).slide(Vector3.UP)
	if not seen and blind_s > 0.0:
		# swings at where he thinks somebody is
		face(to.rotated(Vector3.UP, sin(_tick * 0.05) * 1.2), 0.06)
		if _cool <= 0:
			_begin(AttackLib.get_attack(&"foe_swing"))
		return Vector3.ZERO
	var d := to.length()
	if not seen and d < NEAR:
		_last_seen = enemy.global_position      # nobody there: he looks round for him instead of waiting in the powder
	face(to, 0.12)
	if _back_off > 0:
		_back_off -= 1
		return -to.normalized() * PACE
	if d > FAR:
		return _around(to.normalized()) * clampf(PACE + (d - FAR) * CATCH_UP, PACE, RUN)
	if d < NEAR:
		return -to.normalized() * PACE * 0.7
	if _cool <= 0 and seen:
		var blow := AttackLib.get_attack(&"foe_swing" if rng.randf() < 0.45 else &"foe_jab")
		if d - blow.stand_m > blow.contact_tick() * LUNGE:
			return to.normalized() * PACE       # too far for it to land: a step closer first
		_begin(blow)
		return Vector3.ZERO
	if _tick % 90 == 0:
		_strafe = 1.0 if rng.randf() < 0.5 else -1.0
	return to.normalized().cross(Vector3.UP) * _strafe * 0.7


## Straight on when nothing is in the way, else the nearest free way round.
func _around(dir: Vector3) -> Vector3:
	var space := get_world_3d().direct_space_state
	for a: float in [0.0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]:
		var d := dir.rotated(Vector3.UP, a * _strafe)
		var q := PhysicsRayQueryParameters3D.create(global_position + Vector3.UP * 0.35, global_position + Vector3.UP * 0.35 + d * 1.1, Layers.WORLD | Layers.PROPS)
		if space.intersect_ray(q).is_empty():
			return d
	return dir


func _begin(d: AttackDef) -> void:
	doing = Do.ATTACK
	begin_attack(d)
	var to := (_last_seen - global_position).slide(Vector3.UP)
	var far := d.contact_tick() * LUNGE
	var end := to.length() - clampf(to.length() - d.stand_m, 0.0, far)
	# to the side that brings his fist round to where the camera sees it, not in behind the other one's head
	runner.glide = to - _beside_the_view(to, d.side_deg, end, far, -1.0 if to.z > 0.0 else 1.0) * end
	_hold_arms()


## The arms go where the animation has them, not loosely after it.
func _hold_arms() -> void:
	for side: String in ["Left", "Right"]:
		ragdoll.pin_override[side + "UpperArm"] = 0.7
		ragdoll.pin_override[side + "LowerArm"] = 0.85


## What is the matter with him, the worst of it first. "" when nothing is.
func _status() -> String:
	if shock_s > 0.0:
		return "shocked"
	if is_instance_valid(hood):
		return "hooded"
	if _jet > 0:
		return "sprayed"
	if blind_s > 0.0:
		return "blinded"
	if stun_s > 0.0:
		return "dizzy"
	if look_s > 0.0:
		return "listening"
	if is_instance_valid(bait) and _bait_s < BAIT_S:
		return "beholding" if _has_bait() else "stooping"       # he has got to it
	return "tangled" if root_s > 0.0 else ""


## And it shows, with the whole body when he stays where he is, else with the upper half while the legs walk.
func _show_status(delta: float) -> void:
	_jet = maxi(_jet - 1, 0)
	body.fist = 0.0
	var clip := _status()
	_hold_hood(clip == "hooded")
	if clip == "":
		if body.action != "" and body.action == _shows:
			body.stop_action(12)
			ragdoll.pin_override.clear()
		_shows = ""
		return
	var upper := not clip in STANDS or ragdoll.stumbling()
	if body.action != clip:
		body.play(clip, 0.0, upper, 7)
	elif body.action_upper != upper:
		body.action_upper = upper
		body.transition(7)
	_shows = clip
	body.action_time = fposmod(body.action_time + delta, ClipLibrary.get_clip(clip).length)
	_hold_arms()
	_hold_trunk()


const AT_HOOD := 1.0 / 8.0
var _at_hood := 0.0              ## how much of him is drawn straight from the pose, 0..1

## His shoulders do not turn far enough for both hands to get up at what is over his head, so he is drawn there. Not from a
## blow until he has himself again.
func _hold_hood(on: bool) -> void:
	body.hood = hood if on else null
	if not on and _at_hood == 0.0:
		return
	_at_hood = move_toward(_at_hood, 1.0 if on and _struck == null and (ragdoll.tone.values().min() as float) > 0.9 else 0.0, AT_HOOD)
	for n: String in ragdoll.bones:
		ragdoll.kinematic[n] = _at_hood
	if _at_hood == 0.0:
		ragdoll.kinematic.clear()


func _hold_trunk() -> void:
	for b: String in ["Spine", "Chest", "UpperChest"]:
		ragdoll.pin_override[b] = 0.8


## This way and that without looking where he goes, and on until he trips or can see again.
func _stagger_about() -> Vector3:
	return _reel.rotated(Vector3.UP, sin(_tick * 0.047) * 1.3) * (0.55 + 0.35 * sin(_tick * 0.11))


func _attack() -> void:
	if not runner.advance():
		_end_attack()
		return
	if runner.tick <= runner.def.windup:
		face((_last_seen - global_position - runner.glide_left()).slide(Vector3.UP), 0.35)
	body.frozen = runner.frozen()
	body.action_time = runner.clip_time()
	_aim_fist(enemy)
	# his body comes some 7 ticks after the animation: from the swing until it has caught up again (the hit stop gives it
	# the time) he is drawn where the blow is, or it would land before the fist does
	if runner.swinging():
		for n: String in ragdoll.bones:
			ragdoll.kinematic[n] = true
	elif runner.recovery_tick() == 1:
		_hold_trunk()
		ragdoll.pin_override["Head"] = 0.8
	elif runner.recovery_tick() > LANDED_TICKS:
		var arm := ragdoll.bones["RightLowerArm"] as PhysicalBone3D
		if (arm.global_transform * arm.body_offset.affine_inverse()).origin.distance_to(body.bone_world(&"RightLowerArm").origin) < CAUGHT_UP_M:
			ragdoll.kinematic.clear()


## His own blow carried him in: the hips sink over both feet until he has it again, and then come up.
func _catch_himself() -> void:
	var sinks := runner.recovery_tick() > 0 or (_lunge > 0 and not runner.active())
	body.crouch = move_toward(body.crouch, SINK if sinks else 0.0, SINK_STEP if sinks else SINK_STEP / 3.0)
	for part: String in FIRM:
		for side: String in ["Left", "Right"]:
			if ragdoll.stumbling():
				ragdoll.pin_override.erase(side + part)
			else:
				ragdoll.pin_override[side + part] = FIRM[part]


func _end_attack() -> void:
	runner.stop()
	ragdoll.pin_override.clear()
	ragdoll.kinematic.clear()
	body.fist = 0.0
	if doing == Do.ATTACK:
		doing = Do.FIGHT
	body.stop_action(14)
	_cool = rng.randi_range(39, 94)


func interrupt() -> void:
	if doing == Do.ATTACK:
		_end_attack()


func parried(by: Actor) -> void:
	interrupt()
	var dir := (global_position - by.global_position).slide(Vector3.UP).normalized()
	ragdoll.puppet_hit(&"UpperChest", dir * 62.0, 1.0, 0.6, 0.3)
	_cool = 90


func _on_prop_state(p: Node3D, _from: Defs.PropState, to: Defs.PropState) -> void:
	if to == Defs.PropState.HELD and (p as Prop).def.mass_kg > BACK_OFF_KG and (p as Prop).holder == enemy:
		_back_off = 26


# --- being hit -------------------------------------------------------------------------------------------------------

## Hit stop: every bone stays exactly where the blow put it, and gets its speed back afterwards.
func _hold_body() -> bool:
	if freeze_ticks <= 0:
		return false
	if _held_v.is_empty() and ragdoll.is_running():
		for n: String in ragdoll.bones:
			var pb := ragdoll.bones[n] as PhysicalBone3D
			_held_v[n] = [pb.linear_velocity, pb.angular_velocity, pb.gravity_scale, pb.global_transform]
			pb.gravity_scale = 0.0
		ragdoll.set_physics_process(false)
	elif _struck and _struck_t == 0.0:
		# the second picture of the hit: the shoulders and the head have come along, and there he is held
		_struck_t = 0.001
		_struck.hold(1.0)
		for n: String in _held_v:
			_held_v[n][3] = (ragdoll.bones[n] as Node3D).global_transform
	for n: String in _held_v:
		var pb := ragdoll.bones[n] as PhysicalBone3D
		pb.global_transform = _held_v[n][3]
		pb.linear_velocity = Vector3.ZERO
		pb.angular_velocity = Vector3.ZERO
	body.frozen = true
	if freeze_ticks <= 2 and not ragdoll.kinematic.is_empty():
		ragdoll.kinematic.clear()
		body.show_tick()
	if freeze_ticks == 1:
		for n: String in _held_v:
			var pb := ragdoll.bones[n] as PhysicalBone3D
			pb.linear_velocity = _held_v[n][0]
			pb.angular_velocity = _held_v[n][1]
			pb.gravity_scale = _held_v[n][2]
		_held_v.clear()
		ragdoll.set_physics_process(ragdoll.is_running())
	return tick_freeze()


## He is in the pose of the hit from the tick it lands, and the hit stop holds him there.
func on_struck(e: HitEvent) -> void:
	if e.jet or not ragdoll.is_puppet() or is_down() or not _held_v.is_empty():
		return
	_at_hood = 0.0
	_struck = StruckPose.new(ragdoll, e, _bends(e))
	_struck_t = 0.0
	_struck.hold(0.5)
	# what is drawn of a physical bone comes a tick late: this once he is drawn straight from the pose
	for n: String in ragdoll.bones:
		ragdoll.kinematic[n] = true


func _bends(e: HitEvent) -> float:
	var fist := fist_of(e)
	return fist.bends if fist and fist.bends > 0.0 else clampf(remap(e.harm_ns(), 0.0, STRUCK_NS, 0.2, 1.0), 0.0, 1.0)


func react(e: HitEvent, r: Defs.Reaction) -> void:
	bait = null
	# a light blow does not stop a blow he has already begun: bare fists trade, a thing in the hands decides
	if r != Defs.Reaction.FLINCH or taken_ns >= max_ns:
		interrupt()
	var hit := e.direction * e.impulse_ns * float(PUNCH[r])
	var at := e.point
	var out := taken_ns >= max_ns
	if root_s > 0.0 and r == Defs.Reaction.STUMBLE:
		r = Defs.Reaction.KNOCKDOWN       # his legs are tied: there is no step to catch himself with
	var low := e.bone in LOW
	if doing == Do.OUT or doing == Do.DOWN or doing == Do.RISING:
		_guide = null
		_knock(e.bone, hit + Vector3.UP * hit.length() * 0.25, "fall", at)
		for n in JOLTED:
			(ragdoll.bones[n] as PhysicalBone3D).linear_velocity.y += JOLT * clampf(e.impulse_ns / 100.0, 0.6, 1.2)
		if out:
			_knocked_out()
		elif doing == Do.RISING:
			_go_down()
		return
	if out or r == Defs.Reaction.KNOCKDOWN:
		var struck := _struck
		_go_down()
		var how := "die" if out else "fall"
		if low or not ragdoll.is_puppet():
			_knock(e.bone, hit + Vector3.UP * hit.length() * 0.18, how, at)      # his legs are knocked away: nothing to step with
		else:
			ragdoll.release(how)
			_guide = FallGuide.new(ragdoll, e, global_position.y, struck)
		if out:
			_knocked_out()
	elif not ragdoll.is_puppet():
		return
	elif r == Defs.Reaction.STUMBLE:
		_shove += e.direction * e.impulse_ns * STAGGER
		if low:
			# a leg that is struck away cannot catch him: most of the blow goes on into the hips, and he staggers
			ragdoll.puppet_hit(e.bone, hit * 0.3, 0.6, 0.3, 0.1, at)
			ragdoll.puppet_hit(&"Hips", hit * 0.7, 0.9, 0.6, 0.3)
		else:
			ragdoll.puppet_hit(e.bone, hit, 1.0, 0.6, 0.3, at)
	elif low:
		ragdoll.puppet_hit(e.bone, hit * 0.65, 0.6, 0.25, 0.1, at)
	else:
		ragdoll.puppet_hit(e.bone, hit, 0.95, 0.35, 0.1, at)


## One bone takes no more than makes it fly off at BONE_MS; the rest of the momentum goes into the whole body.
func _knock(bone: StringName, impulse: Vector3, how: String, at: Vector3) -> void:
	var pb := ragdoll.bones.get(String(bone)) as PhysicalBone3D
	var one := impulse.limit_length((pb.mass if pb else 10.0) * BONE_MS)
	ragdoll.knock(bone, one, how, _flat, at)
	var total := 0.0
	for b: PhysicalBone3D in ragdoll.bones.values():
		total += b.mass
	for b: PhysicalBone3D in ragdoll.bones.values():
		b.linear_velocity += (impulse - one) / total


func blind_for(s: float) -> void:
	if blind_s <= 0.0:
		_reel = -facing()
	super(s)
	interrupt()


func shove(impulse: Vector3) -> void:
	super(impulse)
	_jet = 4
	_reel = impulse.normalized()
	_cool = maxi(_cool, 50)


func stun_for(s: float) -> void:
	super(s)
	interrupt()


func _on_balance_lost() -> void:
	if doing == Do.FIGHT or doing == Do.ATTACK:
		interrupt()
		_go_down()
		ragdoll.release("fall")


## Knocked off his feet by the furniture.
func fall_over(dir: Vector3, speed: float, over: Prop) -> void:
	if is_down():
		return
	tripped += 1
	interrupt()
	_go_down()
	if (over.global_transform * over.bounds()).end.y > SEAT_HEIGHT:
		over.wedge()
		_fall_onto(dir, over)
	else:
		over.apply_impulse(dir * minf(over.mass, 12.0) * 0.9, Vector3.UP * 0.1)
		ragdoll.knock(&"UpperChest", dir * 75.0 * clampf(speed, 0.8, 2.2) * 0.8, "fall", dir * speed)
		for side: String in ["Left", "Right"]:
			(ragdoll.bones[side + "Foot"] as PhysicalBone3D).linear_velocity = Vector3.UP * 1.4 - dir * 0.6
			(ragdoll.bones[side + "LowerLeg"] as PhysicalBone3D).linear_velocity = Vector3.UP * 1.0
	Events.actor_tripped.emit(self)


## His legs are caught, so he turns about them: the hips go up and over in the arc that ends on top of it.
func _fall_onto(dir: Vector3, over: Prop) -> void:
	ragdoll.release("fall")
	var from := hips()
	var way := over.global_position - from
	var v := way.slide(Vector3.UP) / OVER_S
	v.y = (OVER_ABOVE - from.y) / OVER_S + FALL_G * OVER_S * 0.5
	var spin := Vector3.UP.cross(dir) * OVER_SPIN
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.linear_velocity = v + spin.cross(pb.global_position - from)
		pb.angular_velocity = spin


## Going backwards or being pushed he does not look where he puts his feet.
func _trip_check() -> void:
	if not ragdoll.is_puppet() or is_down():
		return
	var v := Vector3(velocity.x, 0.0, velocity.z)
	var speed := v.length()
	if speed < 0.7 or (v.normalized().dot(facing()) > 0.25 and not ragdoll.stumbling()):
		return
	var q := PhysicsShapeQueryParameters3D.new()
	var s := SphereShape3D.new()
	s.radius = 0.17
	q.shape = s
	q.collision_mask = Layers.PROPS
	q.transform.origin = global_position + v.normalized() * 0.26 + Vector3.UP * 0.2
	for hit in get_world_3d().direct_space_state.intersect_shape(q, 4):
		var p := hit["collider"] as Prop
		if p == null or p.freeze or p.linear_velocity.length() > 2.5:
			continue
		if p.global_position.y + p.height * 0.35 > TRIP_HEIGHT:
			fall_over(v.normalized(), speed, p)
			return


## A body thrown against something on the wall takes it along.
func _tear_things() -> void:
	if _tick % 2 == 1 or not (is_down() or ragdoll.stumbling()):
		return
	for n in get_tree().get_nodes_in_group("anchored"):
		var p := n as Prop
		if not p.is_anchored() or p.global_position.distance_squared_to(hips()) > 4.0:
			continue
		var box := p.bounds().grow(0.1)
		var inv := p.global_transform.affine_inverse()
		for b: String in ["UpperChest", "Hips", "Head", "LeftUpperArm", "RightUpperArm"]:
			var pb := ragdoll.bones[b] as PhysicalBone3D
			if not box.has_point(inv * pb.global_position) and not box.grow(0.12).has_point(inv * (pb.global_position + pb.linear_velocity / 60.0)):
				continue
			var to := (p.global_position - pb.global_position).slide(Vector3.UP).normalized()
			var ns := 75.0 * maxf(maxf(pb.linear_velocity.dot(to), ragdoll.root_velocity().dot(to)), pb.linear_velocity.length() * 0.8)
			if ns >= p.def.anchor_break_ns:
				p.come_loose(pb.linear_velocity.slide(Vector3.UP) * -4.0)
				for t in p.traits:
					t.on_bumped(to, enemy)
				Events.prop_torn.emit(p, self)
				break


# --- down and up again -----------------------------------------------------------------------------------------------

func _go_down() -> void:
	if doing != Do.OUT:
		doing = Do.DOWN
	runner.stop()
	_at_hood = 0.0
	ragdoll.pin_override.clear()
	ragdoll.kinematic.clear()
	body.fist = 0.0
	ragdoll.strength = 1.0
	body.crouch = 0.0
	_down_t = 0.0
	_quiet = 0.0
	_rolling = false
	_hurt_floor = false
	_guide = null
	_struck = null
	_step_v = Vector3.ZERO
	_flat = Vector3.ZERO
	collision_layer = 0
	drop_item()
	bait = null
	_hop = 0
	Events.actor_down.emit(self)


func _knocked_out() -> void:
	if dead:
		return
	dead = true
	doing = Do.OUT
	gone.emit()


func _on_the_floor(delta: float) -> void:
	velocity = Vector3.ZERO
	_down_t += delta
	if _guide and not _guide.step(delta):
		_guide = null
	_tear_things()
	# a head or an arm with the whole body coming after it is pressed into the floor: up with it
	for n: String in LOWEST:
		var pb := ragdoll.bones[n] as PhysicalBone3D
		var deep: float = global_position.y + LOWEST[n] - pb.global_position.y
		if deep > 0.0:
			pb.linear_velocity.y = maxf(pb.linear_velocity.y, deep * LIFT)
	if not _hurt_floor and hips().y < 0.35:
		_hurt_floor = true
		taken_ns += FloorPatch.fall_ns_at(get_tree(), hips())
		Events.body_landed.emit(self, hips(), ragdoll.hips_speed())
		if taken_ns >= max_ns and doing != Do.OUT:
			_knocked_out()
	match doing:
		Do.OUT:
			# lies there; once still, the body costs nothing more
			_still_ticks = _still_ticks + 1 if ragdoll.is_running() and ragdoll.hips_speed() < 0.05 else 0
			if _still_ticks == 120:
				ragdoll.set_physics_process(false)
		Do.DOWN:
			_quiet = _quiet + delta if ragdoll.hips_speed() < ragdoll.settle_speed else 0.0
			if _down_t < DOWN_MIN_S or pin_s > 0.0 or stun_s > 0.0:
				return
			if _quiet < QUIET_S and _down_t < 2.2:
				return
			if not _rolling and not ragdoll.lying_face_down() and not ragdoll.lying_on_back():
				_rolling = true
				ragdoll.roll_over()
			if _rolling and ragdoll.rolling() and _down_t < 4.0:
				return
			_rise()
		Do.RISING:
			_rise_t += delta
			var clip := ClipLibrary.get_clip(_rise_clip)
			body.action_time += delta * RISE_SPEED * lerpf(0.4, 1.0, clampf(_rise_t / 0.45, 0.0, 1.0))
			body.velocity = Vector3.ZERO
			body.evaluate(delta)
			if body.action_time >= clip.length + 0.1:
				doing = Do.FIGHT
				collision_layer = Layers.ACTOR
				body.planter.enabled = true
				body.stop_action(10)
				_cool = 40
				Events.actor_up.emit(self)


func _rise() -> void:
	doing = Do.RISING
	_rise_t = 0.0
	_rise_clip = "GetUpFront" if ragdoll.lying_face_down() else "GetUp"
	var clip := ClipLibrary.get_clip(_rise_clip)
	global_transform = ragdoll.get_up_transform(self, ActiveRagdoll.clip_pose(body.skeleton, clip.anim, "Hips", 0.0))
	_stay_inside()
	reset_physics_interpolation()
	yaw = rotation.y
	body.planter.enabled = false
	body.lean = Vector2.ZERO
	body.play(_rise_clip, FRONT_FROM_S if _rise_clip == "GetUpFront" else 0.0, false, 0)
	body.snap()
	ragdoll.get_up(clip.length / RISE_SPEED + 0.6, 0.35)


## The clip stands him up a little way from his hips: not on the far side of a wall he lies against.
func _stay_inside() -> void:
	var from := Vector3(hips().x, 0.6, hips().z)
	var to := Vector3(global_position.x, 0.6, global_position.z)
	var way := (to - from).normalized() * 0.3
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to + way, Layers.WORLD))
	if not hit.is_empty():
		global_position += (hit["position"] as Vector3) - way - to
