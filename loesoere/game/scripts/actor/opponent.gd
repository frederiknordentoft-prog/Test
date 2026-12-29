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
const RAISED := {&"shield_bash": &"foe_bash", &"shield_charge": &"foe_charge", &"throw_over": &"foe_throw_over"}   ## what he does to be seen from above
const SHIELD_STAND_M := 1.32     ## and with it he does not go right up in the other one's fists
const CROWDED := 24             ## so long he backs off when he could strike, ticks; then he strikes from where he stands
const WALKS := 0.12             ## rather a little hidden than a long way round, for each radian
const BESIDE := 0.3              ## this near where he is best seen he stays, radians,
const STEP_OUT_M := 0.9          ## when there is no such place near him he goes so much further out,
const STEP_OUT_TICKS := 25       ## if it is so long until he may strike,
const STAYS := 0.3               ## and it is so much better there
const HURRIES := 1.4             ## and else he goes there so fast, m/s
const BACK_OFF_KG := 8.0
const TRIP_HEIGHT := 0.15
const SEAT_HEIGHT := 0.4        ## something this high catches his legs: the rest of him goes on, over and onto it
const OVER_S := 0.24            ## how long his hips are on the way to the middle of it
const OVER_ABOVE := 0.75        ## how high they are then, m
const OVER_SPIN := 2.6          ## how fast he goes over backwards meanwhile, rad/s
## No lower than this with the middle of what he lands on, m: half as high as it is thick.
const LOWEST := {"Head": 0.06, "LeftLowerArm": 0.025, "RightLowerArm": 0.025}
const PRESS_DOWN := 12           ## ticks down under it before it goes up over his head
const PRESS_M := 0.24            ## and so far
const WOBBLES := Vector3(0.09, 0.025, 0.2)     ## with it up there he stays so far down, m, and goes so much up and down, radians a tick
const LIFT := 20.0              ## how fast it is brought back, m/s per m
const DOWN_MIN_S := 0.7
const QUIET_S := 0.12           ## his hips have lain still for this long: he starts to get up
const RISE_SPEED := 1.35
const FRONT_FROM_S := 0.25      ## the clip from face down begins with lying still; he has done that already
const LUNGE_TICKS := 12
const LUNGE := 0.035            ## how far a blow carries him in on the other one, m a tick
const LANDED_TICKS := 8         ## after his fist has dragged through his back foot has come through and is down
const CAUGHT_UP_M := 0.1
const BONE_MS := 9.0
const LANDS := 0.85             ## so far into the pose of the hit a thing that leaves him on his feet has him on the tick it lands; the rest comes after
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
const BAIT_LOW := 0.7            ## what lies higher he stands up to, m
const BAIT_WAY_S := 9.0          ## when he has not got there by now he forgets it
const BAIT_STUCK_S := 0.7        ## and when he has got no further for so long
const REACH_S := 0.6            ## it takes his hand so long to get to it
const TAKES_KG := 6.0           ## what is no heavier than this he picks up; at the rest he keeps tugging
const SLIP_UP := 1.9            ## his feet go up this fast when they slide from under him, m/s
const STANDS: Array[String] = ["shocked", "stooping", "beholding", "tangled", "calling"]
const REEL := 1.3               ## how fast he backs out of a jet he cannot see through, m/s
const WEAK := 0.6                ## with this much of what he can take behind him he sways and hangs, and can be picked up
const WEAK_PACE := 0.65
const LIFTING_PACE := 0.3
const WEAK_DEG := 20.0
const WEAK_SINKS := 0.1          ## and his knees give so much, m
const SHAKEN_S := Vector2(0.55, 1.3)  ## struck by a thing and still on his feet he has the pain of it so long before he is on guard again: after next to nothing (by then he walks) and after a hard one
const FOLDS_S := 0.1             ## first the blow goes through him for so long
const THING_BENDS := 0.5         ## and however light it was, it bends him so much of the way
const DROPS_NS := 60.0           ## a blow that hurts this much makes him let go of what he has
const FLOORS_NS := 90.0          ## what is harder than this puts the other one down
const FLOORS: Array[StringName] = [&"PIN", &"SHATTER", &"ROLL", &"SLIDE"]      ## and what has one of these does too
const READABLE := Vector2i(24, 18)   ## so long is his windup with a thing at least, when it does and when it does not, ticks
const HEAVES := 32               ## and what he has over his head he goes down with first and then back, ticks
const HARD := 0.3                ## how often he takes the hard blow with it
const GUARD_COS := 0.35
const COVER_Y := Vector2(1.0, 1.35)  ## between these heights a fist goes for what he holds up
const STOPS_SHOT_NS := 90.0      ## and a bullet for his body or his arms that comes with less than this
const KICK_Y := 0.9                ## and a foot, m
const JARRED := 0.7                ## how hard it goes through him, of the hardest a fist can do
const HURLED_UP := 0.22          ## who is sent off goes up with so much of it
const GUARD_SHOVE := 1.4         ## what he is sent back when he stops a blow, m/s
const OWN_TICKS := 24            ## what he threw does not strike himself for so long
const GIVES := 0.3               ## of the momentum he is thrown with, what the one he strikes gets
const KEEPS := 0.35              ## and so much of his speed he has left himself after a man
const SLEWS := 5.0               ## who stopped the one end of him: the rest comes round and he goes down across, rad/s
const FLUNG_NS := 55.0           ## and what each thing he strikes costs himself
const STRIKES_MS := 2.4          ## slower than this he only lands there
const STOPS_KG := 25.0           ## what weighs more stops him
const FLUNG_R := 0.5
const GONE_Y := -2.0
const SHOWS: Array[String] = ["UpperChest", "Hips", "LeftLowerLeg", "RightLowerLeg"]     ## when these are seen he is seen to lie there
const CLEAR_MS := 1.5             ## he slides out from behind a shelf this fast, for so many ticks at most
const CLEAR_TICKS := 90
const HANGS_S := 0.8             ## hanging over it he does not come down by himself: off it after so long
const AIR_M := 0.55              ## his hips this near the floor he has stopped kicking, m
const STAYS_S := 1.7             ## and he lies there so much longer than after a blow
## How much harder than physics a blow moves the body. A film punch, not a real one.
const PUNCH := {Defs.Reaction.FLINCH: 1.8, Defs.Reaction.STUMBLE: 1.25, Defs.Reaction.KNOCKDOWN: 1.7}
## What flies up when he gets something down on him where he lies, and how fast, m/s
const JOLTED: Array[String] = ["Head", "LeftLowerArm", "RightLowerArm", "LeftLowerLeg", "RightLowerLeg"]
const JOLT := 4.0
const SAWN_NS := 9.0             ## what each bite of a saw shakes the bone it is in with
const SAWN_TICKS := 25
const RUNS_BURNING := 2.4          ## so fast he runs about on fire, m/s
const STUCK_TICKS := 9            ## and he does not get off it either
const LOW: Array[StringName] = [&"Hips", &"LeftUpperLeg", &"RightUpperLeg", &"LeftLowerLeg", &"RightLowerLeg", &"LeftFoot", &"RightFoot"]
const HEAD_NS := 15.0            ## what is hard and no lighter than this against his head goes a step further than it would in the chest,
const FIRST_M := 0.03            ## as near to an arm as to the chest behind it, it was the arm that took it, m
const DIZZY_S := Vector2(0.6, 1.0)   ## and he is dizzy for so long once he is on his feet: after next to nothing and after STRUCK_NS
const FLICKERS := 90             ## ticks his visor does not hold after that
const SHUTS_DOWN_S := 3.0        ## with nothing left to fight with he lies there so long before he goes out
const HEADLESS := 48             ## ticks the rest of him stays on its feet when his head has gone,
const HEADLESS_NS := 110.0       ## with no more than this of the blow in him: his head has the rest,
const HEADLESS_KG := 45.0        ## but driven off by all of it
const RADII := {
	"UpperChest": 0.15, "Head": 0.12, "LeftUpperArm": 0.06, "RightUpperArm": 0.06, "LeftLowerArm": 0.05, "RightLowerArm": 0.05,
	"LeftFoot": 0.03, "RightFoot": 0.03,          # any thicker and the floor holds the ball of the foot up, toes hanging
}

signal gone

var kind := OpponentKind.of(OpponentKind.OFFICE)
var brain: Brain
var limbs := Limbs.new(self)
var takes_things := true
var bow := 0.0                   ## how far down he is after something on the floor, 0..1
var low := 1.0                   ## how far he has to go down for it at most, 0..1
var over := 0.0                  ## and how far over it he leans, degrees
var press := -1                  ## ticks since he got something heavy up to his chest; -1: not on its way over his head
var sent_ticks := 0              ## until what he threw is there
var stuns := 0                   ## and so long the other one can do nothing after this blow or throw, ticks
var seizer: Player               ## has hold of him
var carrier: Player              ## and has him in his hands
var ragdoll: ActiveRagdoll
var doing := Do.FIGHT
var enemy: Actor
var rng := RandomNumberGenerator.new()
var passive := false             ## stands there; for tests and pictures
var paused := false:             ## his brain has stopped, and the blow he was at; what is done to him he feels as ever
	set(on):
		paused = on
		if on:
			interrupt()
var has_met := {}                ## the things he has been struck with: the first of a kind takes him unprepared
var tripped := 0                 ## how often he fell over something
var fell_back := 0

var _tick := 0
var _cool := 60
var _strafe := 1.0
var _back_off := 0
var _place := Vector3.RIGHT      ## from the other one
var _thinks_at := 0
var _down_t := 0.0
var _quiet := 0.0               ## s his hips have lain still
var _step_v := Vector3.ZERO
var _flat := Vector3.ZERO
var _rise_clip := ""
var _rise_t := 0.0
var _rolling := false
var _struck: StruckPose          ## what the last blow does to him, until it has run through him
var _struck_t := 0.0             ## s since it landed
var _struck_on := -1             ## the tick it did: on that one he stands as it left him
var _guide: FallGuide            ## leads him over the edge when a blow knocks him down
var _air: AirGuide               ## and this is what he does with his arms and legs when he is thrown
var _last_seen := Vector3.ZERO
var _hurt_floor := false
var _still_ticks := 0
var _clear := CLEAR_TICKS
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
var _bait_way := 0.0             ## s he has been on his way to it
var _bait_stuck := 0.0
var _shows := ""                 ## the clip for what is the matter with him
var _sunk := 0.0                 ## see _catch_himself
var _broke := false
var _sawn := 1.0
var _sawn_until := 0
var _own: Prop                   ## what he has just thrown, or what has just hit him in flight
var _sent: Prop                  ## and as long as it is on its way to the other one
var _own_ticks := 0
var _flung: Actor                ## who threw him
var _met := {}                   ## whom and what he has struck on the way
var _shaken := 0.0               ## s left of the pain of the last blow
var _sore := ""                  ## and how it shows: the clip for where it was
var _flickers := 0
var _headless := 0               ## ticks until he falls who has lost his head
var _dizzy := 0.0                ## s he will be dizzy, from when he stands
var burn_s := 0.0                ## on fire
var charred := false             ## and black of it from then on
var _reel := Vector3.ZERO        ## the way he staggers while he cannot see


func _ready() -> void:
	super()
	add_to_group("opponents")
	max_ns = kind.max_ns
	brain = Brain.of(self)
	_last_seen = enemy.global_position if enemy else global_position
	body.physical = true
	body.tint(kind.main, kind.joints)
	Clothes.dress(self)
	add_child(WeakMark.new(self))
	add_child(Contour.new(self))
	var profile := RagdollProfile.humanoid()
	for bone: String in RADII:
		profile.bones[bone]["radius"] = RADII[bone]
	ragdoll = ActiveRagdoll.create(body.skeleton, profile)
	var world_hips := WorldHips.new(ragdoll)
	body.skeleton.add_child(world_hips)
	body.skeleton.move_child(world_hips, ragdoll.simulator.get_index() + 1)
	body.skeleton.add_child(BetweenTicks.new())
	ragdoll.collision_layer = Layers.RAGDOLL
	ragdoll.collision_mask = Layers.WORLD | Layers.PROPS
	ragdoll.lateral_steps = true
	ragdoll.wall_mask = Layers.WORLD
	_max_drift = ragdoll.balance_max_drift
	ragdoll.balance_lost.connect(_on_balance_lost)
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.set_meta(&"actor", self)
	Events.prop_state_changed.connect(_on_prop_state)
	Events.actor_down.connect(func(a: Actor) -> void: brain.sees_fall(a))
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
		if limbs.lacks(n):
			continue
		var c := ragdoll._capsule(ragdoll.bones[n])      # from the outside of it: seen from its middle a forearm is nearer than the chest it lies on
		var x := Geometry3D.get_closest_point_to_segment(point, c[0], c[1]).distance_to(point) - float(c[2])
		if Limbs.part_of(n):
			x -= FIRST_M
		if x < d:
			d = x
			best = StringName(n)
	return best


## He can hardly stand any more.
func weak() -> bool:
	return not dead and taken_ns >= max_ns * WEAK


## Up with it first and then round, or it goes through him on the way.
func face(dir: Vector3, amount := 1.0) -> void:
	super(dir, amount * (pow(body.pick, 4.0) if held else 1.0))


func can_be_seized() -> bool:
	return weak() and not is_down() and carrier == null


func pace() -> float:
	return super() * kind.pace * (Limbs.PACE if limbs.legs() < 2 else 1.0) * (WEAK_PACE if weak() else 1.0) * (LIFTING_PACE if press >= 0 else 1.0)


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
	brain.marks.tend()
	_tick_status(delta)
	limbs.tick()
	burn_s = maxf(burn_s - delta, 0.0)
	_flicker()
	sent_ticks = _under_way()
	_past_himself()
	if carrier:
		_hangs()
		return
	if tick_freeze() or _struck_on == Engine.get_physics_frames():
		return
	if body.recoil:
		body.recoil.let_go()
		if not body.recoil.advance(delta, doing != Do.FIGHT):
			body.recoil = null
	if doing in [Do.DOWN, Do.OUT, Do.RISING]:
		_on_the_floor(delta)
		return
	var want := Vector3.ZERO
	body.gaze = Vector3.INF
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
	elif shock_s > 0.0 or stun_s > 0.0 or _shaken > SHAKEN_S.x:
		pass
	elif burn_s > 0.0:
		want = _around(_stagger_about().normalized()) * RUNS_BURNING
		face(want, 0.2)
	elif paused:
		pass
	elif look_s > 0.0:
		face((look_to - global_position).slide(Vector3.UP), 0.2)
	elif _wants_bait():
		want = _after_bait(delta)
	elif is_instance_valid(seizer) and seizer.doing == Player.Do.SEIZE:
		face((seizer.global_position - global_position).slide(Vector3.UP), 0.2)
	elif _hears_it_coming():
		var to := (enemy.global_position - global_position).slide(Vector3.UP)
		face(to, TURNS_TO_IT)
		body.gaze = enemy.head().origin
	elif not passive:
		want = brain.decide()
	if blind_s > 0.0 and _jet == 0 and doing == Do.FIGHT and stun_s <= 0.0:
		want = _stagger_about()
	_flat = _flat.move_toward(want * pace(), (30.0 if _hop > 0 else 9.0) * delta)
	if ragdoll.stumbling():
		_hop = maxi(_hop - 1, 0)         # away from the heat now, on whatever feet he has
		_flat = ragdoll.stumble_velocity()
		if _hop_dir:                     # and the blow does not carry him back into it
			_flat += _hop_dir * ((HOP_REELING if _hop > 0 else 0.0) - minf(_flat.dot(_hop_dir), 0.0))
	elif _hop == 0:
		_hop_dir = Vector3.ZERO
	velocity.y = 0.0 if is_on_floor() else velocity.y - FALL_G * delta
	# the hips were knocked off the animation: step under them, or the feet stay and the body folds
	# (his own lunge also leaves the body behind the animation for a moment; that is not losing his balance)
	_lunge = LUNGE_TICKS if runner.active() else maxi(_lunge - 1, 0)
	ragdoll.balance_max_drift = OWN_DRIFT if _lunge > 0 else _max_drift
	var off := Vector3.ZERO if _lunge > 0 else ragdoll.drift()
	_step_v = (_step_v + off * 18.0 * delta) * exp(-4.0 * delta) if ragdoll.is_puppet() else Vector3.ZERO
	var move := _flat + _step_v + _shove + (runner.glide_step() * 60.0 if runner.active() and root_s <= 0.0 else Vector3.ZERO)
	if enemy and not enemy.dead and not ragdoll.stumbling():
		move = keeps_off(move, enemy)
	velocity.x = move.x
	velocity.z = move.z
	move_and_slide()
	body.velocity = Vector3(_flat.x + _step_v.x, 0.0, _flat.z + _step_v.z)
	if ragdoll.side_stepping():
		body.velocity = Vector3.ZERO
	body.guard = 0.0 if stun_s > 0.0 or shock_s > 0.0 or look_s > 0.0 or bait != null or brain.thing != null or held != null or kind.timid or weak() or _shaken > 0.0 else 1.0
	body.runs = limbs.legs() == 2
	body.footwork = body.runs and blind_s <= 0.0 and stun_s <= 0.0 and not ragdoll.stumbling()
	body.lean = Vector2(kind.stance.x + (WEAK_DEG if weak() else 0.0), 0.0)
	if held:
		_hold_arms()
	_catch_himself()
	_bow_down()
	_tell_body()
	body.max_turn = PI if runner.swinging() else deg_to_rad(42.0)
	body.evaluate(delta)
	limbs.bend(body.skeleton)
	if held or brain.reaching():
		var p := held if held else body.prop
		p.hold_at(_in_hand(body.prop_world, p))
	if _struck:
		_struck_t += delta
		if not _struck.run_on(_struck_t):
			_struck = null
	if runner.active():
		strike()
		if runner.active() and runner.at_contact() and runner.def.impulse_ns <= 0.0 and held:
			_send()
	if _broke and not runner.frozen():
		_broke = false
		if held:
			var p := held
			lose_item()
			PropBreaker.shatter(p, facing() * 2.0, self)
	_trip_check()
	_tear_things()


# --- with a thing in his hands ----------------------------------------------------------------------------------------

func _bow_down() -> void:
	if held and body.pick < 1.0:
		body.pick = minf(body.pick + 1.0 / (Brain.LIFT_TICKS if press == 0 else Brain.UP_TICKS), 1.0)
		bow = 1.0 - smoothstep(0.0, 1.0, body.pick)
	elif not brain.reaching():
		bow = move_toward(bow, 0.0, 0.1)
		body.pick = 1.0                 # also when something came between and he never got hold of it: his hands are his own again
	var how := (Player.SQUAT if body.prop and body.prop.is_heavy() else Player.BEND) * low
	body.crouch = _sunk + kind.stance.y + how.x * bow + (WEAK_SINKS if weak() or _shaken > 0.0 else 0.0) + _under_the_weight() + limbs.dips(_flat)
	body.stoop = how.y * bow
	body.lean.x += (how.z + over) * bow


## Down under what he has at his chest and up with it over his head; there his knees are never quite still. How far down, m.
func _under_the_weight() -> float:
	if held == null or not kind.lifts or not held.is_heavy():
		press = -1
		return 0.0
	if press >= 0 and body.pick >= 1.0:
		press += 1
		if press == PRESS_DOWN:
			body.carry_as = Brain.carried(self, held)
			body.transition(int(Brain.LIFT_TICKS))
		if press < PRESS_DOWN + int(Brain.LIFT_TICKS):
			return lerpf(PRESS_M, WOBBLES.x, smoothstep(PRESS_DOWN + 6.0, PRESS_DOWN + Brain.LIFT_TICKS, press)) if press > PRESS_DOWN else PRESS_M * smoothstep(0.0, PRESS_DOWN, press)
		press = -1
	return 0.0 if press >= 0 or runner.active() else WOBBLES.x + WOBBLES.y * sin(_tick * WOBBLES.z)


## While he is drawn from the pose the thing is where that has it, else it goes with the part of him that has it.
func _in_hand(at: Transform3D, p: Prop) -> Transform3D:
	if _at_hood >= 1.0 or not is_physical() or runner.active():
		return at
	var bone := (&"LeftLowerArm" if main_left else &"RightLowerArm") if p.def.grip in [Defs.Grip.ONE_HAND, Defs.Grip.LONG] else &"UpperChest"
	return (bone_now(bone) * body.bone_world(bone).affine_inverse() * at).orthonormalized()


## The same blows and throws as the player's, but wound up long enough to be seen coming.
func _readable(base: AttackDef) -> AttackDef:
	if held == null:
		return base
	var d := AttackLib.for_prop(base, held.def)
	if RAISED.has(d.clip):
		d = d.duplicate() as AttackDef
		d.clip = RAISED[d.clip]
		d.stand_m = maxf(d.stand_m, SHIELD_STAND_M)
	var least := READABLE.x if _floors(d) else READABLE.y
	if d.impulse_ns <= 0.0 and kind.lifts:
		least = HEAVES
	if d.windup < least:
		d = d.duplicate() as AttackDef
		d.windup = least
	return d


func _floors(d: AttackDef) -> bool:
	return _weighs(d) > FLOORS_NS or held != null and FLOORS.any(held.has_trait)


func _weighs(d: AttackDef) -> float:
	return d.impulse_ns * (held.strike_bonus() if held else 1.0) if d.impulse_ns > 0.0 or held == null else held.def.mass_kg * held.def.throw_speed_ms


## Is it his turn for this one?
func may_begin(base: AttackDef) -> bool:
	return Turns.may(self, _readable(base).contact_tick() + _flight(base))


## Ticks until his blow, or what he throws, is there. INF: nothing is on its way.
func lands_in() -> float:
	if sent_ticks > 0:
		return sent_ticks
	if brain.marks.aiming():
		return brain.marks.lands_in()
	if not runner.active() or runner.tick >= runner.def.contact_tick():
		return INF
	return runner.def.contact_tick() - runner.tick + freeze_ticks + _flight(runner.def)


func _flight(d: AttackDef) -> int:
	return roundi(maxf(global_position.distance_to(enemy.global_position) - Turns.FROM_HANDS_M - 2.0 * Turns.sticks_out(held), 0.0) / held.def.throw_speed_ms * 60.0) if d.impulse_ns <= 0.0 and held and enemy else 0


func _send() -> void:
	var p := held
	var to := (enemy.body_at() + enemy.velocity * 0.12 - p.global_position).slide(Vector3.UP)
	sent_ticks = _flight(runner.def)
	_sent = p
	clear_of(p, OWN_TICKS)
	throw_held(to.normalized(), maxf(to.length() - 0.2, 0.4), 1.1)


## Ticks until what he threw is there, from where it is and how fast it comes now. 0: it is there, or it never will be.
func _under_way() -> int:
	if not is_instance_valid(_sent) or enemy == null or _sent.state != Defs.PropState.THROWN or _sent._hits.has(enemy) or _sent.instigator != self:
		_sent = null
		return 0
	if _sent.freeze_ticks > 0:
		return sent_ticks
	var to := (enemy.body_at() - _sent.global_position).slide(Vector3.UP)
	var on := _sent.linear_velocity.dot(to.normalized())
	return ceili(maxf(to.length() - Turns.TOUCHES_M - Turns.sticks_out(_sent), 0.0) / on * 60.0) + 1 if on > Prop.THROWN_MIN_SPEED else 0


## For so long the two of them do not touch.
func clear_of(p: Prop, ticks: int) -> void:
	if is_instance_valid(_own) and _own != p:
		passes(_own, false)
	_own = p
	_own_ticks = ticks
	passes(p, true)


## His limbs go past it instead of pushing it.
func passes(p: Prop, on: bool) -> void:
	if not is_instance_valid(p):
		return
	for pb: PhysicalBone3D in ragdoll.bones.values():
		if on:
			p.add_collision_exception_with(pb)
		else:
			p.remove_collision_exception_with(pb)


func _past_himself() -> void:
	_own_ticks = maxi(_own_ticks - 1, 0)
	if _own_ticks == 0 and is_instance_valid(_own):
		passes(_own, false)
		_own = null


func on_contact(hits: int) -> void:
	_broke = held != null and hits > 0 and held.wear()


## What he holds up before him takes a light blow from the front. Not a hard one, a kick or a throw, of a thing or of a man.
func _guards(e: HitEvent) -> bool:
	if e.shot:
		return e.impulse_ns < STOPS_SHOT_NS and e.bone != &"Head" and not e.bone in LOW and _holds_up(e.direction)
	return e.attacker is Actor and not e.jet and (e.prop == null and e.kg == 0.0 or e.prop and (e.prop as Prop).holder == e.attacker) \
		and _covers(e.attacker as Actor, e.direction) and (e.attacker as Actor).runner.def.id != &"kick"


func _covers(by: Actor, way: Vector3) -> bool:
	return by.runner.active() and not by.runner.heavy and _holds_up(way)


func _holds_up(way: Vector3) -> bool:
	return kind.guards and held != null and held.def.grip in [Defs.Grip.WIDE, Defs.Grip.SHIELD] and body.pick >= 1.0 and doing == Do.FIGHT and _status() == "" \
		and facing().dot(-way) > GUARD_COS


## There a light blow or a kick from `by` meets what he holds up before him. INF: nothing is in its way.
func cover(by: Actor) -> Vector3:
	var to := (body_at() - by.global_position).slide(Vector3.UP)
	if not _covers(by, to.normalized()):
		return Vector3.INF
	var at := held.global_transform
	var y := KICK_Y if by.runner.def.id == &"kick" else clampf((at * held.bounds().get_center()).y, COVER_Y.x, COVER_Y.y)
	var a := at.affine_inverse() * Vector3(by.global_position.x, y, by.global_position.z)
	# straight at him, else at the thing: from a little to the side it is still that he has in front of him
	for goal: Vector3 in [body_at(), at * held.bounds().get_center()]:
		var b := at.affine_inverse() * Vector3(goal.x, y, goal.z)
		var best := Vector3.INF
		for c in held.shapes:
			var inv := c.transform.affine_inverse()
			var p: Variant = c.shape.get_debug_mesh().get_aabb().intersects_segment(inv * a, inv * b)
			if p != null and (c.transform * (p as Vector3)).distance_squared_to(a) < best.distance_squared_to(a):
				best = c.transform * (p as Vector3)
		if best.is_finite():
			return at * best
	return Vector3.INF


# --- what things do to him --------------------------------------------------------------------------------------------

func bone_now(bone: StringName) -> Transform3D:
	var pb := ragdoll.bones.get(String(bone)) as PhysicalBone3D if is_physical() else null
	if pb == null:
		return super(bone)
	return (pb.global_transform * pb.body_offset.affine_inverse()).interpolate_with(super(bone), _at_hood)


func distract(at: Vector3, s: float) -> void:
	if not is_down() and brain.hears(at):
		return
	super(at, s)
	interrupt()


func shock_for(s: float) -> void:
	super(s)
	interrupt()
	_empty_arms()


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


## On fire he drops what he has and runs about, this way and that. Fires sees to the rest.
func burn_for(s: float) -> void:
	if burn_s <= 0.0:
		_reel = facing().rotated(Vector3.UP, 1.9 if _tick % 2 else -1.9)
	burn_s = maxf(burn_s, s)
	drop_item()
	brain.let_be()


## As good as new: only a dummy gets that.
func mend() -> void:
	taken_ns = 0.0
	charred = burn_s > 0.0
	limbs.mend()
	Nails.out_of(self)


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


## What is thrown at his face from behind he turns round and gets in it. Not one who is bent over something, and not for as long
## as it is held back.
func _hears_it_coming() -> bool:
	_hears = maxi(_hears - 1, 0)
	var p := enemy as Player
	if passive or kind.dummy or held or brain.reaching() or p == null or not sees_enemy():
		return false
	if p.target == self and p.zone > 0 and p.held and p.charge <= Player.CHARGE_FROM and p.runner.active() and p.runner.def.impulse_ns <= 0.0 and p.held.traits.any(func(t: PropTrait) -> bool: return t.zone > 0):
		_hears = HEARS_TICKS                 # and until it is there
	return _hears > 0


## Told of something he wants, over there on the floor.
func tempt(by_thing: Prop) -> bool:
	if is_down() or dead or kind.dummy or blind_s > 0.0 or limbs.arms() == 0 or global_position.distance_to(by_thing.global_position) > BAIT_M \
			or not (get_parent() as TestRoom).beside(global_position, by_thing.global_position, BAIT_AT).is_finite():
		return false
	interrupt()
	bait = by_thing
	_bait_s = BAIT_S
	_bait_way = 0.0
	_bait_stuck = 0.0
	return true


func _after_bait(delta: float) -> Vector3:
	if _has_bait():
		_bait_s -= delta
		return Vector3.ZERO
	var to := (bait.global_position - global_position).slide(Vector3.UP)
	var at := (get_parent() as TestRoom).beside(global_position, bait.global_position, BAIT_AT)
	var way := (at - global_position).slide(Vector3.UP) if at.is_finite() else Vector3.INF
	if _bait_s == BAIT_S and way.length() > 0.12:
		_bait_way += delta
		_bait_stuck = _bait_stuck + delta if get_real_velocity().length() < 0.3 else 0.0
		if not at.is_finite() or _bait_way > BAIT_WAY_S or _bait_stuck > BAIT_STUCK_S:
			bait = null
			return Vector3.ZERO
		var dir := _way(at)
		if way.length() > Brain.NEARLY_M:
			dir = _around(dir)
		face(dir if way.length() > Brain.NEARLY_M else to, 0.15)
		return dir * minf(RUN * 0.8, PACE * 0.4 + way.length() * 3.0)       # he does not run it over
	face(to, 0.15)
	_bait_s -= delta
	var been := BAIT_S - _bait_s
	body.fist_left = main_left
	body.fist_to = bait.global_position
	body.fist = smoothstep(0.1, REACH_S, been)
	if been > REACH_S + 0.1 and bait.mass <= TAKES_KG and bait.can_grab() and not bait.is_anchored():
		Attached.on(bait, self, &"LeftHand" if main_left else &"RightHand", LimbIK.grip_from_wrist(Transform3D.IDENTITY, main_left) * bait.grip_a(main_left).affine_inverse(), BAIT_S)
	return Vector3.ZERO


# --- fighting --------------------------------------------------------------------------------------------------------

## Round the other one and at him when it is his turn, with what he has in his hands or without.
func fight() -> Vector3:
	if _tick < _sawn_until:             # it has hold of him
		return Vector3.ZERO
	var seen := sees_enemy()
	if seen:
		_last_seen = enemy.global_position
	_cool -= 1
	var to := (_last_seen - global_position).slide(Vector3.UP)
	if not seen and blind_s > 0.0:
		# swings at where he thinks somebody is
		face(to.rotated(Vector3.UP, sin(_tick * 0.05) * 1.2), 0.06)
		if _cool <= 0 and may_begin(_bare(true)):
			_begin(_bare(true))
		return Vector3.ZERO
	var d := to.length()
	var ring := brain.ring()
	if not seen and d < NEAR:
		_last_seen = enemy.global_position      # nobody there: he looks round for him instead of waiting in the powder
	face(to, 0.12)
	if _back_off > 0:
		_back_off -= 1
		return -to.normalized() * PACE
	_look_for_a_place(ring)
	if d > maxf(ring.y, _place.length()):
		var there := _last_seen - to.normalized().rotated(Vector3.UP, clampf(_astray(), -1.0, 1.0)) * _place.length()
		return _around(_way(there)) * clampf(PACE + (d - ring.y) * CATCH_UP, PACE, RUN)
	if d < ring.x and (_cool > -CROWDED or ring == Brain.WAITS_M):
		return (_round_him(to) - to.normalized() * PACE * 0.7).limit_length(HURRIES)
	if _cool <= 0 and seen and body.pick >= 1.0 and ring != Brain.WAITS_M and (d < Marksman.FROM_M or brain.marks.gun() == null):
		var hard := rng.randf() < (HARD if held else kind.swings)
		var blow := _bare(hard)
		if held:
			hard = hard and held.def.heavy != null and not held.def.can_be_held_down()
			blow = held.def.heavy if hard else held.def.light
		if d - (blow.stand_m if blow.stand_m > 0.0 else blow.reach_m * 0.78 + 0.1) > maxf(blow.contact_tick() * LUNGE, blow.glide_m):
			return to.normalized() * PACE       # too far for it to land: a step closer first
		if may_begin(blow):
			_begin(blow, held != null and hard)
			return Vector3.ZERO
	brain.waiting()
	return _round_him(to)


## His blow without a thing: what he likes, as long as he has the arms for it. With none he kicks.
func _bare(hard: bool) -> AttackDef:
	var id := kind.swing if hard else kind.jab
	return AttackLib.get_attack(&"foe_kick" if limbs.arms() == 0 else &"foe_jab" if id == &"foe_shove" and limbs.arms() < 2 else id)


## Over to his place, round the other one and not through him; there he goes a little to and fro.
func _round_him(to: Vector3) -> Vector3:
	_change_sides()
	var on := to.normalized().cross(Vector3.UP) * _strafe
	if absf(_astray()) < BESIDE:
		on *= 0.7 / HURRIES
	if _place.length() > Brain.WAITS_M.x * 0.85:
		on -= to.normalized() * clampf(_place.length() - to.length(), 0.0, 1.0)      # and out to it
	return on.limit_length(1.0) * HURRIES


## Round the other way now and then, and at once when there is a wall that way or his place is there.
func _change_sides() -> void:
	if is_on_wall():
		_strafe = 1.0 if facing().cross(Vector3.UP).dot(get_wall_normal()) > 0.0 else -1.0
	elif absf(_astray()) > BESIDE:
		_strafe = signf(_astray())
	elif _tick % 90 == 0:
		_strafe = 1.0 if rng.randf() < 0.5 else -1.0


## How far round the other one it is to his place, radians.
func _astray() -> float:
	return (global_position - _last_seen).slide(Vector3.UP).signed_angle_to(_place, Vector3.UP)


## His place is where the camera sees him beside the other one and clear of the rest, not one on top of another. Until he may
## strike again it can be a step further out. It is thought over a few times a second.
func _look_for_a_place(ring: Vector2) -> void:
	if _tick < _thinks_at:
		return
	_thinks_at = _tick + 10
	var others: Array[Opponent] = []      # who lies there too
	others.assign(get_tree().get_nodes_in_group("opponents").filter(func(a: Opponent) -> bool: return a != self and a.carrier == null))
	var out := (global_position - _last_seen).slide(Vector3.UP).normalized()
	var least := INF
	var near := (ring.x + ring.y) * 0.5
	for r: float in [near, near + STEP_OUT_M] if _cool > STEP_OUT_TICKS else [near]:
		for i in 16:
			var turn := wrapf(TAU * i / 16.0, -PI, PI)
			var place := out.rotated(Vector3.UP, turn) * r
			var at := _last_seen + place
			var cost := in_the_way(at, others) + absf(turn) * WALKS + (STAYS if r > near else 0.0)
			if cost < least and _free_place(at):
				least = cost
				_place = place


func _free_place(at: Vector3) -> bool:
	var q := PhysicsRayQueryParameters3D.create(_last_seen + Vector3.UP * 0.5, at + Vector3.UP * 0.5, Layers.WORLD | Layers.PROPS | Layers.RACK)
	return get_world_3d().direct_space_state.intersect_ray(q).is_empty()


## How much he and the rest would hide of one another if he stood there.
func in_the_way(at: Vector3, others: Array[Opponent]) -> float:
	return others.reduce(func(sum: float, a: Opponent) -> float: return sum + _hides(at, a.seen_at()), _hides(at, _last_seen))


## Round what stands there for good.
func _way(to: Vector3) -> Vector3:
	return (get_parent() as TestRoom).way(global_position, to)


## Straight on when nothing is in the way, else the nearest free way round.
func _around(dir: Vector3) -> Vector3:
	var free := _free_way(dir)
	return dir if free == Vector3.ZERO else free


## The same, but nowhere when there is something whichever way he turns.
func _free_way(dir: Vector3) -> Vector3:
	var q := PhysicsShapeQueryParameters3D.new()
	var foot := SphereShape3D.new()
	foot.radius = 0.13
	q.shape = foot
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.RACK
	q.transform.origin = global_position + Vector3.UP * 0.25
	for a: float in [0.0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]:
		var d := dir.rotated(Vector3.UP, a * _strafe)
		q.motion = d * 1.1
		if get_world_3d().direct_space_state.cast_motion(q)[0] >= 1.0:
			return d
	return Vector3.ZERO


func _begin(d: AttackDef, heavy := false) -> void:
	doing = Do.ATTACK
	stuns = Player.HURT_TICKS[Defs.Reaction.KNOCKDOWN if _floors(d) else reaction_for(_weighs(d))] + 2    # that counts from the tick after, and he is on the move from it
	begin_attack(d, heavy)
	_hold_arms()
	var to := (_last_seen - global_position).slide(Vector3.UP)
	if held:
		d = _readable(d)
		runner.def = d
		body.action = String(d.clip)
		runner.reach = maxf(runner.reach, d.stand_m)      # from there it lies against his arms
		if d.impulse_ns <= 0.0:
			runner.glide = to.normalized() * 0.2
			return
	var far := maxf(d.contact_tick() * LUNGE, d.glide_m)
	var end := to.length() - clampf(to.length() - _stands(), -Player.BACK_M, far)
	# to the side that brings his fist round to where the camera sees it, not in behind the other one's head
	runner.glide = to - _clear_of_the_rest(to, _beside_the_view(to, d.side_deg, end, far, -1.0 if to.z > 0.0 else 1.0), end, far, enemy) * end


## The arms go where the animation has them, not loosely after it.
func _hold_arms() -> void:
	for side: String in ["Left", "Right"]:
		ragdoll.pin_override[side + "UpperArm"] = 0.7
		ragdoll.pin_override[side + "LowerArm"] = 0.85


## What is the matter with him, the worst of it first. "" when nothing is.
func _status() -> String:
	if held and held.def.grip in [Defs.Grip.WIDE, Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]:
		return ""                       # his arms are full
	if shock_s > 0.0:
		return "shocked"
	if is_instance_valid(hood):
		return "hooded"
	if burn_s > 0.0:
		return "burning"
	if _jet > 0:
		return "sprayed"
	if blind_s > 0.0:
		return "blinded"
	if stun_s > 0.0:
		return "dizzy"
	if look_s > 0.0:
		return "listening"
	if is_instance_valid(bait) and _bait_s < BAIT_S:
		return "beholding" if _has_bait() else "stooping" if bait.global_position.y - global_position.y < BAIT_LOW else ""       # he has got to it
	if root_s > 0.0:
		return "tangled"
	if brain.calling():
		return "calling"
	if weak():
		return "weak"
	if _shaken > 0.0 and (_struck == null or _struck_t > FOLDS_S):
		return _sore
	return "taunt" if brain.taunt > 0 and held == null else ""


## And it shows, with the whole body when he stays where he is, else with the upper half while the legs walk.
func _show_status(delta: float) -> void:
	_jet = maxi(_jet - 1, 0)
	_shaken = 0.0 if held else maxf(_shaken - delta, 0.0)
	body.fist = 0.0
	if weak() and held:
		drop_item()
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


const TURNS_TO_IT := 0.22
const HEARS_TICKS := 20
var _hears := 0
const AT_HOOD := 1.0 / 8.0
var _at_hood := 0.0              ## how much of him is drawn straight from the pose, 0..1

## His shoulders do not turn far enough for both hands to get up at what is over his head, so he is drawn there. Not from a
## blow until he has himself again.
func _hold_hood(on: bool) -> void:
	body.hood = hood if on else null
	on = on or held != null or brain.reaching()       # and so he is with a thing in his hands: they are on it
	if not on and _at_hood == 0.0:
		return
	_at_hood = move_toward(_at_hood, 1.0 if on and _struck == null and (ragdoll.tone.values().min() as float) > 0.9 else 0.0, AT_HOOD)
	for n: String in ragdoll.bones:
		ragdoll.kinematic[n] = _at_hood
	limbs.let_hang()
	if _at_hood == 0.0:
		ragdoll.kinematic.clear()


func _hold_trunk() -> void:
	for b: String in ["Spine", "Chest", "UpperChest"]:
		ragdoll.pin_override[b] = 0.8


## This way and that without looking where he goes, and on until he trips or can see again.
func _stagger_about() -> Vector3:
	return _reel.rotated(Vector3.UP, sin(_tick * 0.047) * 1.3) * (0.55 + 0.35 * sin(_tick * 0.11))


func _attack() -> void:
	if runner.tick < runner.def.windup and Turns.waits(self):
		return
	if not runner.advance():
		_end_attack()
		return
	if runner.tick <= runner.def.windup:
		face((_last_seen - global_position - runner.glide_left()).slide(Vector3.UP), 0.35)
	body.action_time = runner.clip_time()
	if held == null and runner.def.impulse_ns > 0.0:
		_aim_fist(enemy)
	# his body comes some 7 ticks after the animation: from the swing until it has caught up again he is drawn where the blow is, or it would land before the fist does
	if runner.swinging() or held:
		for n: String in ragdoll.bones:
			ragdoll.kinematic[n] = true
		limbs.let_hang()
	elif runner.recovery_tick() == 1:
		_hold_trunk()
		ragdoll.pin_override["Head"] = 0.8
	elif runner.recovery_tick() > LANDED_TICKS:
		var name_ := &"LeftLowerArm" if main_left else &"RightLowerArm"
		var arm := ragdoll.bones[String(name_)] as PhysicalBone3D
		if limbs.arms() == 0 or (arm.global_transform * arm.body_offset.affine_inverse()).origin.distance_to(body.bone_world(name_).origin) < CAUGHT_UP_M:
			ragdoll.kinematic.clear()


## His own blow carried him in: the hips sink over both feet until he has it again, and then come up.
func _catch_himself() -> void:
	var sinks := runner.recovery_tick() > 0 or (_lunge > 0 and not runner.active())
	_sunk = move_toward(_sunk, SINK if sinks else 0.0, SINK_STEP if sinks else SINK_STEP / 3.0)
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
	if held:
		_at_hood = 1.0


func interrupt() -> void:
	brain.let_be()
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

## On the tick it lands he is in the pose of the hit, and every part of him has the speed that took it there: what was hit
## goes fastest, and nothing ever holds him.
func on_struck(e: HitEvent) -> void:
	if _guards(e):
		e.stopped = true
		taken_ns -= costs(e)
		_pending = null
		_broke = held.wear() or _broke
		_shove += e.direction * GUARD_SHOVE
		# it goes back in his face, and his shoulders after it
		body.recoil = Recoil.new(e.direction, JARRED, false)
		body.evaluate(1.0 / 60.0)
		held.hold_at(_in_hand(body.prop_world, held))
		_struck_on = Engine.get_physics_frames()
		return
	var lost := limbs.torn_by(e, taken_ns - e.startles >= max_ns and not kind.dummy)      # as with an arm: how it startles him takes nothing off
	var part := limbs.takes(e)
	for p in lost:
		_loses(p, e)
	if part and not part in lost:
		_breaks(part, e.way())
		if e.grinds and (limbs.done_for() or not part in [Limbs.ARM_L, Limbs.ARM_R]):
			escalate(Defs.Reaction.KNOCKDOWN)      # what is in it lets him shake where he stands, but not on that
	if e.prop and not PixelBlood.is_soft(e) and not e.jet and e.bone == &"Head" and e.blow_ns() >= HEAD_NS and not limbs.gone.has(Limbs.HEAD):
		# off his feet by that alone only when it was meant for his head: a pot always comes down on it
		escalate(mini(reaction_for(e.blow_ns()) + 1, Defs.Reaction.KNOCKDOWN if e.meant else Defs.Reaction.STUMBLE) as Defs.Reaction)
		_flickers = FLICKERS
		_dizzy = lerpf(DIZZY_S.x, DIZZY_S.y, minf(e.blow_ns() / STRUCK_NS, 1.0))
	if e.startles > 0.0:
		has_met[(e.prop as Prop).def.id] = true
	if carrier:
		carrier.bears(e)
		return
	if e.jet or e.grinds or not ragdoll.is_puppet() or is_down():
		return
	_at_hood = 0.0
	_struck = StruckPose.new(ragdoll, e, _bends(e))
	_struck_t = -1.0
	_struck_on = Engine.get_physics_frames()
	_struck.strike(LANDS if _reaction != Defs.Reaction.KNOCKDOWN and e.kg > 0.0 else 1.0)
	ragdoll.set_physics_process(false)
	# what is drawn of a physical bone comes a tick late: this once he is drawn straight from the pose
	for n: String in ragdoll.bones:
		ragdoll.kinematic[n] = true
	limbs.let_hang()                 # but not a broken arm: that was not in the pose


func costs(e: HitEvent) -> float:
	return super(e) * limbs.share(e)


## An arm or a leg has had enough. What he had in it he has no longer.
func _breaks(part: StringName, way: Vector3) -> void:
	limbs.breaks(part, way)
	_does_without(part)


func _does_without(part: StringName) -> void:
	if part in [Limbs.ARM_L, Limbs.ARM_R]:
		main_left = not limbs.whole(Limbs.ARM_R) and limbs.whole(Limbs.ARM_L)
		if held == null or held.def.grip != Defs.Grip.ONE_HAND or body.main_left != main_left or limbs.arms() == 0:
			drop_item()
		body.main_left = main_left
		bait = null
	interrupt()


## And this one is off. Without his head he is out, but for a dummy, who gets it back.
func _loses(part: StringName, e: HitEvent) -> void:
	limbs.comes_off(part, e)
	_does_without(part)
	escalate(Defs.Reaction.STUMBLE if part in [Limbs.ARM_L, Limbs.ARM_R] else Defs.Reaction.KNOCKDOWN)
	if part == Limbs.HEAD:
		stun_s = 0.0
		_dizzy = 0.0
		if not kind.dummy:
			taken_ns = maxf(taken_ns, max_ns)


## His head has gone and the rest of him has not heard of it yet: he goes on for a moment, the way the blow sent him, and then falls.
## He is out all the same, and whoever waits at the door does not wait for this.
func _goes_on_headless(e: HitEvent) -> void:
	drop_item()
	_headless = HEADLESS
	_reel = e.way()
	_flat = _reel * clampf(e.impulse_ns / HEADLESS_KG, 1.5, 4.0)
	_struck = null
	body.stop_action(8)
	body.crouch = 0.0
	ragdoll.pin_override.clear()
	ragdoll.puppet_hit(&"UpperChest", e.way() * minf(e.impulse_ns, HEADLESS_NS), 0.7, 0.55, 0.1)
	_knocked_out()


func _headless_on(delta: float) -> void:
	_headless -= 1
	_flat = _flat.move_toward(_reel.rotated(Vector3.UP, sin(_headless * 0.12) * 1.1) * PACE + ragdoll.stumble_velocity(), 6.0 * delta)
	velocity = Vector3(_flat.x, 0.0 if is_on_floor() else velocity.y - FALL_G * delta, _flat.z)
	move_and_slide()
	body.velocity = Vector3(_flat.x, 0.0, _flat.z)
	body.guard = 0.0
	body.evaluate(delta)
	limbs.bend(body.skeleton)
	if _headless == 0 or not ragdoll.is_puppet() or hips().y < 0.5:
		_headless = 0
		_go_down()
		ragdoll.release("die")


func _bends(e: HitEvent) -> float:
	var fist := fist_of(e)
	return fist.bends if fist and fist.bends > 0.0 else clampf(remap(e.blow_ns(), 0.0, STRUCK_NS, THING_BENDS if e.kg > 0.0 else 0.2, 1.0), 0.0, 1.0)


## The tick after: from here on his muscles, or the fall, have what it left him with.
func _lets_go() -> void:
	if _struck_t >= 0.0:
		return
	_struck_t = 0.0
	ragdoll.kinematic.clear()
	body.show_tick()
	ragdoll._prev_target_w.clear()   # the blow put him there, not his own muscles: they do not go on with it
	ragdoll.set_physics_process(ragdoll.is_running())


func react(e: HitEvent, r: Defs.Reaction) -> void:
	_lets_go()
	if e.grinds and taken_ns < max_ns and r != Defs.Reaction.KNOCKDOWN:
		if not e.burns:
			_is_sawn(e)
		return
	var struck := _struck
	_gives_way(e, r)
	if _dizzy > 0.0 and not is_down():
		_gets_dizzy()
	if struck:
		struck.slows(e.bone)
		struck.slows(&"Head")


## He cannot strike while it is in him, and it shakes him from side to side.
func _is_sawn(e: HitEvent) -> void:
	interrupt()
	_cool = maxi(_cool, SAWN_TICKS)
	_sawn = -_sawn
	_sawn_until = _tick + STUCK_TICKS
	var way := (e.direction.cross(Vector3.UP) * _sawn + e.direction * 0.3).normalized()
	if ragdoll.is_puppet() and not is_down():
		ragdoll.puppet_hit(e.bone, way * SAWN_NS, 0.6, 0.3, 0.1, e.point)
		ragdoll.puppet_hit(&"Head", -way * SAWN_NS * 0.5, 0.6, 0.3, 0.1)


func _gives_way(e: HitEvent, r: Defs.Reaction) -> void:
	bait = null
	brain.let_be()
	if held and e.blow_ns() >= DROPS_NS:
		drop_item()
	# a light blow does not stop a blow he has already begun: bare fists trade, a thing in the hands decides
	if r != Defs.Reaction.FLINCH or taken_ns >= max_ns:
		interrupt()
	if e.kg > 0.0 and held == null and doing == Do.FIGHT:
		_shaken = lerpf(SHAKEN_S.x, SHAKEN_S.y, sqrt(clampf(maxf(e.blow_ns(), e.impulse_ns) / STRUCK_NS, 0.0, 1.0)))
		_cool = maxi(_cool, roundi(_shaken * 60.0))
		_sore = "clutching" if e.bone == &"Head" else "winded"
	var hit := (_struck.way() if _struck else e.direction) * e.impulse_ns * float(PUNCH[r])
	var at := e.point
	var out := taken_ns >= max_ns and not kind.dummy
	if taken_ns >= max_ns or limbs.done_for():
		r = Defs.Reaction.KNOCKDOWN
	if limbs.legs() < 2 and not limbs.whole(Limbs.part_of(e.bone)) and r == Defs.Reaction.FLINCH and e.bone in LOW:
		r = Defs.Reaction.STUMBLE         # it is the leg that has gone
	if limbs.legs() < 2 and r == Defs.Reaction.STUMBLE:
		r = Defs.Reaction.KNOCKDOWN       # and on the other one alone he does not catch himself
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
	if e.hurls > 0.0 and r == Defs.Reaction.KNOCKDOWN:
		_go_down()
		ragdoll.release("limp")
		if out:
			_knocked_out()
		flung(e.direction * e.hurls + Vector3.UP * e.hurls * HURLED_UP, Vector3.ZERO, e.attacker as Actor)
		return
	# something big in both arms takes the rest of him along
	var rammed := is_instance_valid(e.prop) and e.prop is Prop and (e.prop as Prop).def.grip in [Defs.Grip.WIDE, Defs.Grip.OVERHEAD]
	if out and limbs.gone.has(Limbs.HEAD) and not low and not rammed and limbs.legs() == 2 and ragdoll.is_puppet() and not dead:
		_goes_on_headless(e)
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
			if e.bone == &"Head" or "Arm" in e.bone:
				# it is torn along the way the thing went, before the rest of him
				var pb := ragdoll.bones[String(e.bone)] as PhysicalBone3D
				ActiveRagdoll.push(pb, hit.limit_length(pb.mass * BONE_MS), at)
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


## Struck hard in the head what he sees with goes out and comes again, no two pictures alike, until it holds.
func _flicker() -> void:
	if _flickers == 0:
		return
	_flickers -= 1
	var visor := Clothes.visor(self)
	if visor:
		visor.visible = _flickers == 0 or dead or hash(_tick / 3) % 3 == 0


func _gets_dizzy() -> void:
	stun_for(_dizzy)
	if not has_node("Dizzy"):
		Dizzy.on(self)
	_dizzy = 0.0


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
	_empty_arms()


func shove(impulse: Vector3) -> void:
	super(impulse)
	brain.let_be()
	_jet = 4
	_shaken = 0.0                    # he has enough to do with staying on his feet in it
	_reel = impulse.normalized()
	_cool = maxi(_cool, 50)


func comes_apart(p: Prop) -> void:
	if brain.thing == p:
		brain.let_be()
	else:
		super(p)


func stun_for(s: float) -> void:
	super(s)
	interrupt()
	_empty_arms()


## What takes both his arms he cannot hold on to and hold his head too.
func _empty_arms() -> void:
	if held and held.def.grip in [Defs.Grip.WIDE, Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]:
		drop_item()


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
					t.on_bumped(to, enemy, _flung != null)
				Events.prop_torn.emit(p, self)
				if _flung and p.def.mass_kg > STOPS_KG:
					_met[p] = true
					_costs(FLUNG_NS, StringName(b), to)
					for b2: PhysicalBone3D in ragdoll.bones.values():
						b2.linear_velocity = b2.linear_velocity * 0.2 - to * 0.7
				break


# --- in somebody's hands ---------------------------------------------------------------------------------------------

func caught(by: Player) -> void:
	seizer = by
	interrupt()


## Off his feet and limp: HeldBody has his trunk from here on.
func lifted(by: Player) -> void:
	carrier = by
	_lets_go()                       # he may have been struck this very tick
	interrupt()
	_go_down()
	ragdoll.release("limp")


func _hangs() -> void:
	_down_t = 0.0
	tick_freeze()
	# off the floor and on his way: he begins to kick in the hands that throw him
	if carrier.runner.swinging() and carrier.runner.def.impulse_ns <= 0.0 and not dead:
		if _air == null:
			_air = AirGuide.new(ragdoll, hips())
		_air.step(1.0 / 60.0)
	else:
		_stops_kicking()


## Let go of, with speed `v` and turning `w`. `by`: who threw him; null when he was only dropped.
func flung(v: Vector3, w: Vector3, by: Actor) -> void:
	carrier = null
	_flung = by
	_meets_men(by != null)
	_met.clear()
	_hurt_floor = false
	_down_t = -STAYS_S
	ragdoll.set_physics_process(true)
	var at := hips()
	if by and not dead:
		_air = _air if _air else AirGuide.new(ragdoll, at)
	else:
		_stops_kicking()
		ragdoll.fall(0.3, 1.0, true)
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.linear_velocity = v + w.cross(pb.global_position - at)
		pb.angular_velocity = w


## Two bodies that meet in the air do not go through each other.
func _meets_men(on: bool) -> void:
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.collision_layer = Layers.FLUNG if on else Layers.RAGDOLL
		pb.collision_mask = Layers.WORLD | Layers.PROPS | (pb.collision_mask & Layers.RACK) | (Layers.RAGDOLL if on else 0)


## Out of the air: from here on he falls like anybody else.
func _lands() -> void:
	if _air:
		_stops_kicking()
		ragdoll.fall(0.3, 1.0, true)


func _stops_kicking() -> void:
	if _air:
		_air.done()
		_air = null


## Whoever and whatever is in his way gets a share of what he comes with, and he goes on with less.
func _fly() -> void:
	var v := ragdoll.root_velocity()
	if v.length() < STRIKES_MS:
		_lands()
		_flung = null
		_meets_men(false)
		return
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == self or a == _flung or _met.has(a) or a.is_down() or not a.can_be_hit():
			continue
		for b: String in ["Hips", "UpperChest", "Head", "LeftLowerLeg", "RightLowerLeg"]:
			var at := (ragdoll.bones[b] as Node3D).global_position
			if (a.global_position - at).slide(Vector3.UP).length() < FLUNG_R and at.y < 1.9:
				_strikes(a, at, v)
				break
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if _met.has(p) or p.is_anchored() or not p.can_grab() or p.global_position.distance_squared_to(hips()) > 4.0:
			continue
		var box := p.bounds().grow(0.16)
		var inv := p.global_transform.affine_inverse()
		if ["Hips", "UpperChest", "Head"].any(func(b: String) -> bool: return box.has_point(inv * (ragdoll.bones[b] as Node3D).global_position)):
			_strikes(p, p.global_position, v)
			if p.wear():
				p.break_after(1)


func _strikes(what: Node3D, at: Vector3, v: Vector3) -> void:
	_lands()
	_met[what] = true
	var e := HitEvent.new()
	e.attacker = _flung
	e.victim = what
	e.point = at
	e.bone = (what as Actor).bone_at(at) if what is Actor else &""
	e.direction = v.slide(Vector3.UP).normalized()
	e.impulse_ns = HeldBody.KG * v.length() * GIVES
	e.kg = HeldBody.KG
	Events.hit_landed.emit(e)
	if what is Prop:
		(what as Prop).struck(e)
	_costs(FLUNG_NS, bone_at(at), v)
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.linear_velocity *= KEEPS if what is Actor else 1.0 - GIVES * 0.8
	if what is Actor:
		var mid := hips()
		var lies := ((ragdoll.bones["Head"] as Node3D).global_position - mid).cross(what.global_position - mid).y
		var spin := Vector3.UP * SLEWS * (-1.0 if lies > 0.0 else 1.0)
		for pb: PhysicalBone3D in ragdoll.bones.values():
			pb.linear_velocity += spin.cross(pb.global_position - mid)
			pb.angular_velocity = spin


## `bone`: what of him met it; `way`: where he was going.
func _costs(ns: float, bone: StringName, way: Vector3) -> void:
	taken_ns += ns
	var e := HitEvent.new()
	e.victim = self
	e.bone = bone
	e.point = (ragdoll.bones[bone] as Node3D).global_position
	e.direction = way.slide(Vector3.UP).normalized()
	e.swing = way
	e.impulse_ns = ns
	Events.crashed.emit(e)
	if taken_ns >= max_ns:
		_knocked_out()


# --- down and up again -----------------------------------------------------------------------------------------------

## Only a body that falls is stopped by the racks: on his feet they would push him over.
func _feel_racks(on: bool) -> void:
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.collision_mask = pb.collision_mask | Layers.RACK if on else pb.collision_mask & ~Layers.RACK


func _go_down() -> void:
	_feel_racks(true)
	if doing != Do.OUT:
		doing = Do.DOWN
	runner.stop()
	brain.let_be()
	_at_hood = 0.0
	bow = 0.0
	_sunk = 0.0
	body.stoop = 0.0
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
	_stops_kicking()
	_struck = null
	_shaken = 0.0
	_step_v = Vector3.ZERO
	_flat = Vector3.ZERO
	collision_layer = 0
	drop_item()
	bait = null
	_hop = 0
	Events.actor_down.emit(self)


func _knocked_out() -> void:
	if dead or kind.dummy:
		return
	dead = true
	doing = Do.OUT
	gone.emit()


## Knocked out behind a shelf or a counter only his head and shoulders were seen, as if he stood there waiting: he slides on
## away from the camera until all of him is.
func _comes_clear() -> void:
	if not _hurt_floor and _down_t < HANGS_S or _clear <= 0:
		return
	_clear -= int(_hurt_floor)
	if not SHOWS.any(func(n: String) -> bool: return _covered((ragdoll.bones[n] as Node3D).global_position)):
		return
	for pb: PhysicalBone3D in ragdoll.bones.values():
		pb.linear_velocity.z = minf(pb.linear_velocity.z, -CLEAR_MS)


func _on_the_floor(delta: float) -> void:
	if _headless > 0:
		_headless_on(delta)
		return
	velocity = Vector3.ZERO
	_down_t += delta
	if _guide and not _guide.step(delta):
		_guide = null
	_tear_things()
	if hips().y < GONE_Y:
		_knocked_out()                   # out of the world: nobody waits for him
	if _air:
		_air.step(delta)
		if hips().y - global_position.y < AIR_M:
			_lands()
	if _flung:
		_fly()
	# a head or an arm with the whole body coming after it is pressed into the floor: up with it
	for n: String in LOWEST:
		if limbs.lacks(n):
			continue
		var pb := ragdoll.bones[n] as PhysicalBone3D
		var deep: float = global_position.y + LOWEST[n] - pb.global_position.y
		if deep > 0.0:
			pb.linear_velocity.y = maxf(pb.linear_velocity.y, deep * LIFT)
	if not _hurt_floor and hips().y < 0.35:
		_hurt_floor = true
		taken_ns += FloorPatch.fall_ns_at(get_tree(), hips())
		Events.body_landed.emit(self, hips(), ragdoll.hips_speed())
		if _flung:
			_costs(FLUNG_NS * 0.6, &"Hips", ragdoll.root_velocity())
		if taken_ns >= max_ns and doing != Do.OUT:
			_knocked_out()
	match doing:
		Do.OUT:
			_comes_clear()
			# lies there; once still, the body costs nothing more
			_still_ticks = _still_ticks + 1 if ragdoll.is_running() and ragdoll.hips_speed() < 0.05 else 0
			if _still_ticks == 120:
				ragdoll.set_physics_process(false)
		Do.DOWN:
			_quiet = _quiet + delta if ragdoll.hips_speed() < ragdoll.settle_speed else 0.0
			if limbs.done_for() and _down_t > SHUTS_DOWN_S:
				if kind.dummy:
					mend()
				else:
					_knocked_out()
					return
			if limbs.done_for() or _down_t < DOWN_MIN_S or pin_s > 0.0 or stun_s > 0.0:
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
			limbs.bend(body.skeleton, smoothstep(0.5, 1.0, body.action_time / clip.length))
			if body.action_time >= clip.length + 0.1:
				doing = Do.FIGHT
				collision_layer = Layers.ACTOR
				body.planter.enabled = true
				body.stop_action(10)
				_cool = 40
				if kind.dummy:
					mend()
				if _dizzy > 0.0:
					_gets_dizzy()
					_cool = 0          # that is wait enough
				Events.actor_up.emit(self)


func _rise() -> void:
	doing = Do.RISING
	_rise_t = 0.0
	_rise_clip = "GetUpFront" if ragdoll.lying_face_down() else "GetUp"
	var clip := ClipLibrary.get_clip(_rise_clip)
	_feel_racks(false)
	global_transform = ragdoll.get_up_transform(self, ActiveRagdoll.clip_pose(body.skeleton, clip.anim, "Hips", 0.0))
	_stay_inside()
	reset_physics_interpolation()
	yaw = rotation.y
	body.planter.enabled = false
	body.lean = Vector2.ZERO
	body.play(_rise_clip, FRONT_FROM_S if _rise_clip == "GetUpFront" else 0.0, false, 0)
	body.snap()
	ragdoll.get_up(clip.length / RISE_SPEED + 0.6, 0.35)
	limbs.hang()


## The clip stands him up a little way from his hips: not on the far side of a wall he lies against.
func _stay_inside() -> void:
	var from := Vector3(hips().x, 0.6, hips().z)
	var to := Vector3(global_position.x, 0.6, global_position.z)
	var way := (to - from).normalized() * 0.3
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, to + way, Layers.WORLD))
	if not hit.is_empty():
		global_position += (hit["position"] as Vector3) - way - to


# --- help ------------------------------------------------------------------------------------------------------------

func room_can_send() -> bool:
	var room := get_parent() as TestRoom
	return room != null and room.can_send()


func send_for_help() -> void:
	(get_parent() as TestRoom).send()
