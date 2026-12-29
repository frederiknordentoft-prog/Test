class_name Player
extends Actor
## The one you play. Animation and code all the way: never a ragdoll, never pushed about by forces.

enum Do { FREE, ATTACK, DODGE, HURT, SPRAY, STRAIN, YANK, SHOVE, DEAD, SLIDE, SEIZE }

const WALK := 1.6
const RUN := 4.2
const ACCEL_TICKS := 7.0
const BRAKE_TICKS := 5.0
const PULL_UP_M := 0.6                 ## the braking step out of a run needs this much room ahead of him
const DODGE_TICKS := 26
const DODGE_M := 3.2
const DODGE_SAFE := Vector2i(3, 14)
const DODGE_CLIP := Vector2(0.17, 0.93)
const PUSH_OFF := 5                    ## ticks of it on the foot that sends him off, sinking over it and driving up again
const PUSH_OFF_M := 0.55
const DIVE_LOW := 0.22                 ## so much lower than he was filmed he goes through the air, m
const GRAB_TICKS := 12
const GRAB_RANGE := 1.35
const SOON_M := 0.6                    ## so far out of reach it is worth waiting for while the press is remembered
const PARRY_TICKS := 8
const CHARGE_FROM := 4                 ## a button held no longer than this into it was only pressed slowly
const CHARGE_TICKS := 36.0             ## from there until it is as hard as it gets
const CHARGE_MORE := 0.6               ## and this much harder it is then
const SWEET_TICKS := 8                 ## let go this soon after: harder still
const SWEET_MORE := 0.8
const FIST_MORE := 2.5                 ## with bare hands holding back is worth so many times that
const CHARGE_WALK := 2.4               ## as fast as he goes meanwhile, m/s
const CHARGE_LUNGE := 0.35             ## how far he gets with the swing itself, m
const CHARGE_DRAG := 2                 ## and so much longer the hardest drags through him, ticks
const RAISE_M := {1: 0.33, -1: -0.55}  ## a swing at his head goes so much higher than usual, one at his legs so much lower
const CLEAR_M := 0.05                  ## so much further out he has a thing he holds back walking, or a big one he lifts over his head, m
const LEGS_DOWN_M := 0.26              ## for his legs he goes this far down in the knees, m
const AT_M := {1: 1.6, 0: 1.1, -1: 0.4}   ## and this high a throw comes in
const HEAVY_AFTER := 9
const THROWN_M := 6.0                  ## and at one no further off than this, so far to the side, he throws
const THROWN_DEG := 14.0
const STEP_M := 0.35                   ## for a thing he takes a step this long, no more
const SWUNG_Y := 1.3                   ## so high a blow comes in by itself, m
const FLOOR_Y := 0.5                   ## and what is lower than this he bends down to, as to one who lies there
const FLAT_M := 0.14                   ## and to what lies flat on the floor so much further, m
const HOMES_M := 0.7                   ## and what he holds is led no further than this out of its swing
const FAST_GIVES := 0.25               ## a fist goes on by only so much into what does not move
const TO_LIMB_M := 0.5                 ## nor this for an arm or a leg
const OUT_TO_LIMB := 0.6               ## and he turns so much further than the limb is out from the middle of him
const THIGH_M := 0.22                  ## a fist gets him so much over the knee: further down it does not reach, m
const AT_HIM_M := 0.55                 ## what leaves his hands no further from him than this goes straight there
const THROWN_ASIDE := 0.5              ## a throw at one goes only so much of the way out to it: he is broader than his arm
const STOOP := Vector3(0.3, 48.0, 20.0)   ## with a fist or a foot: down in the knees, m, and over it with the one and the other, degrees
const AIM_CONE := 35.0
const POINTED_AT := 2.0                ## whom the cursor is on he strikes rather than one who stands so much nearer, m
const GLIDE_M := 0.5
const LOW_STEP_M := 0.3                ## and so much further for a leg: down there his arms get him less far
const BACK_M := 0.35                   ## how far he backs off to get something big or long between them, m
const GOES_ROUND := 1.4                 ## to be seen clear of the rest he goes so much further than to be near enough
const FOLLOW := 1.7                    ## as fast as he can walk, m/s
const LEAN_DEG := 220.0                ## how far he leans and turns into a punch for each metre he stands short of him
const LEAN_MAX := 35.0
const GLIDE_PER_TICK := 0.035          ## a slow blow has the time to carry him further, m
const SLOW_PER_KG := 0.015
const SLOW_MAX := 0.35
const OVERHEAD_PACE := 0.86            ## and what stands high over him has to be balanced too
const REACH_TICKS := 10                ## by then the hands have the thing, or it comes the last bit to them
const SQUARE_TICKS := 14               ## it takes longer to get square on to something that sticks out to both sides
const DOWN_TICKS := 9.0                ## to get down to something on the floor, braking into it
const LIFT_TICKS := 15.0               ## from the hands close on it until it is carried; he has it (HELD) long before
const ACROSS_HIM := 0.5                ## so far up it is before he turns away with something that sticks out to both sides
const REACH_TURN := 25.0               ## the shoulder of the reaching arm turns down to it, degrees
const SCOOP := 0.45                    ## how fast he still runs while his hand is on the floor, share of full speed
const SCOOP_BRAKE := 0.6               ## off his speed a tick on the way there, m/s
## How he bends for something on the floor: hips down (m), hips tipped and back bent (degrees). With one hand he folds
## over it; something heavy he takes from the knees, close in, with his back straight.
const BEND := Vector3(0.36, 38.0, 57.0)
const SQUAT := Vector3(0.57, 12.0, -8.0)
const HOISTS := Vector2(12.0, 18.0)    ## something for both arms is up so many ticks after he has hold of it: the lightest and the heaviest
const HEAVIEST_KG := 28.0
const GIVES_M := 0.16                  ## and under the heaviest his knees give so far when it is up
const OFF_IT := 0.35                   ## so far up it is before he turns or goes anywhere with it
const SQUAT_UP_M := 0.4                ## as STEP_UP_M, for something he fills both arms with
const STEP_UP_M := 0.45                ## how far ahead of him the grip is when he picks it up, m
const SIDESTEP := 2.5                  ## and gets over to that side no faster than this, m/s
const BESIDE_M := 0.2                  ## he runs past it on the side of his strong hand, not over it
const TOUCH_M := 0.04
const BRACE_TICKS := 8.0               ## to step in to something on the wall and sink with the foot; by then both hands are on it
const TAP_TICKS := 8                   ## let go of the button this soon: he pulls on by himself, as he picks things up
const YANK_TICKS := 14
const YANK_NS := 45.0
const PUSH_STAND_M := 0.62             ## from him to what he leans his weight against, m
const PUSH_CLIP_S := 0.8               ## this far into "push_over" it gives way; until then the clip follows the strain
const SHOVE_TICKS := 42
const SHOVE_FREE := 18                 ## he can dodge or strike from here on
const SHOVE_M := 0.1                   ## how far he goes after it of his own accord, m; the rest his arms pull him
const SHOVE_GO := 16                   ## and for how many ticks
const LET_GO_M := 0.1                 ## further than this beyond his arms: the hands leave it

const SPRAY_LEAST := 20                ## once he has begun he takes aim and gives him one burst, also when the button is let go
const SPRAY_AT := Vector2(3.2, 1.5)    ## straight ahead at face height, as far off as the other one or at most this, m
const SPRAY_CLIP := {Defs.Grip.ONE_HAND: &"spray_one", Defs.Grip.LONG: &"spray_long"}   ## for what has no hose; else "spray_wide"
const SAWS_FROM_Y := Vector2(1.1, 0.4)  ## what runs he points down to what is lower than this, and at the second he is all the way down, m
const POINTS := {Defs.Grip.ONE_HAND: "aim_one", Defs.Grip.LONG: "aim_long"}
const POINTS_S := 0.1                  ## so far into these it is up; what comes after is the jump of a shot,
const COMES_ROUND := 7                 ## ticks he has to get the barrel round, or out from before his face, before the shot is off anyway
const JUMPS_S := 0.3                   ## which is over after this
const SPRAY_READY_S := 0.133           ## this far into "spray" the horn is out and the powder comes
const LEADS := 0.25                    ## he brings it so much of the way there each tick,
const LED_M := 1.0                     ## and no further than this
const LEANS_M := Vector2(0.08, 0.18)   ## he leans out after it when it is further off than the second, and comes back when it is nearer than the first
const SPRAY_LOOP := Vector2(0.35, 0.51)   ## from here to here "spray" goes round for as long as it lasts, s
const BLOCK_STEPS := 8                 ## in how many steps a tick it is looked for where he stops it
const BLOCK_M := 0.05                  ## and how far from the bones of his trunk: there is a chest and an arm round them
const ROOM_M: Array[float] = [0.15, 0.3, 0.45, 0.6]   ## so far aside he looks for room for a swing
const ROOM_SLACK_M := 0.2              ## and gets no more than this nearer to him or further off
const ROOM_SPARE_M := 0.08             ## for he does not land quite where he meant to
const REBOUND_MS := 1.6                ## a rack throws what he swung at it back, and him after it so fast to begin with,
const REBOUND_TICKS := 10.0            ## until he has got his feet under him
const REBOUND_SLOW := 3.0              ## something that heavy takes so long to get going the other way, ticks
const RACK_STOP := 6                   ## he hangs there when it is a rack it met: what stands there falls from then on, and he hangs in the air no longer, ticks
const RACK_NS := 160.0                 ## the room hears and feels it as a heavy thing coming down
const LIES_M := 0.2                    ## so far off the floor is the top of one who lies there, m
const LYING_WINDUP := 21                ## he has the time to get it all the way up, ticks
const BROAD_M := 0.8                    ## a board broader than this comes down on its edge
const LYING_PER_TICK := 0.052          ## and to get round beside him with it, m
const LYING_UP := 0.5                  ## it lands so far up from his hips to his head: his legs lie where one stands
const KICK_TICKS := Vector2(3.0, 11.0)     ## until the jet has thrown his hands back, and until he has them out again

const DAZED_S := 0.6                   ## stunned, pinned or tied up he cannot strike, and no longer than this
const GROPES_S := 1.2                  ## with something in his eyes or over his head he can do all he wants, but not where he wants
const WEARS_S := 1.0
const ASTRAY_DEG := 38.0
const SEIZE_TICKS := 29                ## the button held down this long at a beaten man, and he has him
const CAUGHT_TICKS := 10               ## from here on that one gets no further
const SEIZE_M := 1.35
const SEIZE_STAND_M := 0.6
const SEIZE_CONE := 50.0
const HAUL := Vector2(0.28, 16.0)      ## how far down under him he gets first, m, and how far over him, degrees
const BURDEN := Vector2(0.08, -9.0)    ## and with him in his arms he stays down in his knees, m, and leans back, degrees
const HAULS_UP := 1.0 / 20.0           ## and it takes so long to get him up, share a tick
const GIVES_WAY_MS := 3.0              ## he backs off from a wall with him no faster than this
const REBOUNDS_MS := 0.8               ## when he met another, who has the rest of it
const FLINGS_MS := 3.4                 ## he goes on out of the hands that swung him this fast
const SLIDE_TICKS := 30                ## he slides on something wet for so long, and has hold of nothing
const SLIDE_FREE := 14                 ## from here on he can throw himself out of it
const TRIP_TICKS := 44
const TRIP_BRAKE := 0.055              ## and he goes on after his own head, off his speed a tick, m/s
const SHOCK_TICKS := 34
const BURST_MS := 3.0                  ## and the pieces go on the way it went, no faster than this
const RECOIL_NS := 50.0                ## a blow this hard knocks him about all the way, a light one half of it
const GUARDED := 0.4                   ## and only so much of it comes through his guard
const STOOPED := 0.5                   ## and bent over something big, with both hands on it, he gives way only so much
const BURDENED := 0.75                 ## what is meant for the man in his arms knocks him about only so much,
const DRIVEN_MS := 2.4                 ## drives him back so fast to begin with (no faster than FloorPatch.RUNS, or he trips in what was spilt),
const DRIVEN_TICKS := 14               ## and he has himself again after so long
const TURNS_HIM := 3.0                 ## all the way round for one that lands this near the end of him, 1/m
const TURNED_MOST := 0.45              ## radians
const COVER_IN_M := 0.1   ## a blow at him lands this far out from the middle of him anyway
const COVER_SIDE := 0.3                ## and he goes only this share of the way round, or he drags the other foot after him
const REELS := Vector2(0.14, 0.7)  ## dizzy he goes from side to side: how fast, radians a tick, and how far round
const DIZZY_TURN := 0.14
const KEEPS_OFF: Array[Do] = [Do.FREE, Do.ATTACK, Do.SPRAY]      ## meanwhile he does not walk into anybody
var _himself := 0                ## ticks he has had himself again
const HURT_TICKS: Array[int] = [13, 23, 35]   ## for each Defs.Reaction, from the tick after it landed
const GIVES_WAY_DEG := 28.0            ## what an arm turns in each of the two steps of that, or it is somewhere else at once
const CHEST_Y := 1.1                   ## from here up a blow tips him back, below it folds him, m
const SMUDGE := Color(0.93, 0.89, 0.8, 0.7)   ## what is beaten out of him: lighter than out of an opponent, or it is lost against yellow and a grey floor

const REST_S := 3.0                    ## so long after the last blow he begins to get over them
const HEALS_NS := 8.0                  ## so much a second
const GRIME := Color(0.34, 0.34, 0.37)  ## what he goes over to, blow by blow: dull and dark, not pale as an opponent, and not red
const GRIMY := 0.7                     ## so far
const SHADES := 11                     ## in so many steps
const BIG: Array[Defs.Grip] = [Defs.Grip.WIDE, Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]   ## what fills both his arms
const SHOVED_MS := 1.4                 ## a light blow only pushes him so far aside with it, m/s
const SPILL_S := 0.3                   ## and what a hard one knocks out of his hands is on the head of whoever struck him so soon after,
const PAST_TICKS := 30
const SPILL_MS := 4.5                  ## when that is no further than it gets at this speed

signal died

var intent := Intent.new()
var buffer := InputBuffer.new()
var source: RefCounted                 ## HumanInput, a bot, or nothing (a test fills in the intent)
var doing := Do.FREE
var target: Actor
var goal: Prop                         ## with nobody there: the thing this blow is for,
var goal_at := Vector3.INF             ## and where on it, or on what stands there for good
var goal_on: Node3D                    ## that, when it is what the cursor is on
var _homes := Vector3.ZERO             ## how far what he holds is led out of its swing to get there, m
var _homed_at := Vector3.INF
var combo := 0

var spare: Prop                        ## in the other hand, when a thing has come in two
var charge := 0                        ## ticks he has held the blow or the throw back
var zone := 0                          ## where on the other one this one goes, see Intent
var part := &""                        ## and which part of him that is, when he points at one: the same one until it lands, wherever it goes meanwhile
var whose: Opponent                    ## and whose it is, when that is known
var means_head := false                ## and he points at the head himself; some things go there whatever he does
var _raise_after := 0                 ## the tick he changed his mind about it on: up or down there from here (crouch, shift, m)
var _raise_from := Vector2.ZERO
var _dodge_tick := 0
var _dodge_dir := Vector3.ZERO
var _hurt_ticks := 0
var _hurt_push := Vector3.ZERO
var _grab: Prop
var _grab_tick := -1
var _yank_tick := 0
var _touch_tick := -1
var _gives := 0.0
var _strain_ticks := 0
var _pulls_on := false                 ## it was a tap: no need to hold the button
var _askew := 0.0                      ## how much the shoulders turn to have both hands as near, degrees
var _bow := 0.0                        ## how far down the thing in his hands was picked up from, 0 at the hip, 1 on the floor
var _stand := 0.47                     ## how far from an anchored thing he stands, m
var _sink := 0.0                       ## how far down in the knees to have both hands on it, m
var _bend := 0.0                       ## and how far over towards it, degrees
var _dead_ticks := 0
var _since_attack := 99
var _broke := false
var _burst_v := Vector3.ZERO
var _over := false                     ## this blow is for somebody on the floor
var _lies_too_high := 0.0              ## the clip has the thing so far above the one on the floor when it lands, m
var _struck_rack := -1           ## the tick of this blow it met a rack on, and how far the clip had got
var _struck_rack_s := 0.0
var _off_rack := Vector3.ZERO    ## and the way it throws him
var _in_the_way: Opponent              ## who the thing in his hands has just struck and cannot go through
var _sprayed := Vector3.ZERO
var _spray_tick := 0
var _led := Vector3.ZERO               ## what runs is brought so far out of the clip to what it is put to, m
var _bends := 0.0                      ## how far he is down over it, 0..1
var _leans := 0.0                      ## and how far out over what stands before him
var _runs_on := false                  ## he broke off to roll or kick, or was struck, with the button still down: it goes on afterwards
var _jet_tick := 0                     ## since the powder came
var _slide_tick := 0
var _slide_last := 0
var _slide_v := Vector3.ZERO
var _slid_by: HitEvent                  ## the blow that set him off, if it was one
var _man: HeldBody                      ## whom he is getting hold of
var _seize_tick := 0
var _daze := ""                         ## the clip for what is the matter with him
var parry_ticks := 0
var _had_ns := 0.0
var _rested_s := 0.0
var _shade := 0
var _colours: Array[Color] = [Color.WHITE, Color.WHITE]     ## of him and of his joints
var _tick := 0
var _spilt: Prop                        ## what was knocked out of his hands, while it goes past him
var _spilt_ticks := 0


func _ready() -> void:
	super()
	add_to_group("player")
	add_child(AimMark.new(self))
	add_child(Contour.new(self))
	wears_s = WEARS_S
	collision_mask = Layers.WORLD | Layers.ACTOR | Layers.PROPS
	body.walls = Layers.WORLD | Layers.CASE
	body.gives_way = func(off: Vector3) -> void:
		var met := move_and_collide(off)
		var n := met.get_normal().slide(Vector3.UP) if met else Vector3.ZERO
		if n.length() > 0.01:         # round what lies in his way: it must not hold him with his head in a wall
			move_and_collide(met.get_remainder().slide(n.normalized()))
	for i in 2:
		for n in body.find_children("*", "MeshInstance3D", true, false):
			for j in (n as MeshInstance3D).get_surface_override_material_count():
				var m := (n as MeshInstance3D).get_active_material(j) as BaseMaterial3D
				if m.resource_name.contains("Joint") == (i == 1):
					_colours[i] = m.albedo_color
	platform_floor_layers = Layers.WORLD      # what rolls under his feet does not send him off with its speed


func can_be_hit() -> bool:
	return not dead and not (doing == Do.DODGE and _dodge_tick >= DODGE_SAFE.x and _dodge_tick <= DODGE_SAFE.y)


## He has it on him, more with every blow, and hangs when there is not much more he can take. Left in peace he gets over it.
func _wear_off(delta: float) -> void:
	_rested_s = 0.0 if taken_ns > _had_ns else _rested_s + delta
	if _rested_s > REST_S:
		taken_ns = maxf(taken_ns - HEALS_NS * delta, 0.0)
	_had_ns = taken_ns
	var had := clampf(taken_ns / max_ns, 0.0, 1.0)
	body.spent = smoothstep(0.3, 0.9, had)
	var shade := ceili(had * SHADES)
	if shade == _shade:
		return
	_shade = shade
	var k := GRIMY * shade / SHADES
	body.tint(_colours[0].lerp(GRIME, k), _colours[1].lerp(GRIME, k))


func _physics_process(delta: float) -> void:
	_tick += 1
	if not dead:
		_wear_off(delta)
	if _spilt_ticks > 0:
		_spilt_ticks -= 1
		if _spilt_ticks == 0:
			_past(null)
	_himself = 0 if helpless() > 0 else _himself + 1
	if source and source.has_method("read"):
		source.call("read", intent, global_position)
	buffer.update(intent)
	_tick_status(delta)
	if doing == Do.DEAD:
		_dead_tick(delta)
		return
	if tick_freeze():                # something holds him by the thing in his hands (STICK)
		body.frozen = false
		body.evaluate(delta)
		_place_things()
		return
	body.frozen = false
	if body.recoil and not body.recoil.advance(delta, doing != Do.HURT and (doing != Do.FREE or intent.move.length() >= 0.2)):
		body.recoil = null
	if doing != Do.ATTACK:
		charge = 0
		body.fist = 0.0
	_since_attack += 1
	parry_ticks += 1
	_grab_step()
	match doing:
		Do.FREE: _free()
		Do.ATTACK: _attack()
		Do.DODGE: _dodge()
		Do.HURT: _hurt()
		Do.SPRAY: _spray(delta)
		Do.STRAIN: _strain()
		Do.YANK: _yank()
		Do.SHOVE: _shove_on()
		Do.SLIDE: _slide()
		Do.SEIZE: _seize()
	if held is HeldBody:
		_make_room((held as HeldBody).squeezed)
	elif held and held.def.held_as and not body.frozen:
		_make_room(_crowded())
	if doing in KEEPS_OFF:
		for n in get_tree().get_nodes_in_group("opponents"):
			if not _carries(n as Actor):
				velocity = keeps_off(velocity, n as Actor)
	velocity.y = 0.0 if is_on_floor() else velocity.y - FALL_G * delta
	move_and_slide()
	global_position.y = maxf(global_position.y, 0.0)      # squeezed between things he is not pressed down through the floor
	_nudge_things()
	var flat := Vector3(velocity.x, 0.0, velocity.z)
	_tell_body()
	body.max_turn = PI if runner.swinging() else deg_to_rad(46.0 if doing == Do.DODGE else 42.0)
	body.velocity = flat if doing in [Do.FREE, Do.SPRAY] or body.action_upper and charge > 0 else Vector3.ZERO
	body.runs = intent.move.length() >= 0.2
	if doing != Do.SPRAY and not _points():
		body.spraying = false
		body.kick = 0.0
		arms_m = ARMS_M
	body.footwork = doing == Do.SPRAY or charge > 0      # on both feet behind the jet, pushed back in short steps
	body.guard = 0.0 if _daze != "" else 1.0 if body.footwork or held == null and (nearest_foe(4.0) != null or _since_attack < 40 or doing == Do.ATTACK) else 0.0
	body.evaluate(delta)
	_place_things()
	if held == null and _grab and _touch_tick >= 0 and not _grab.is_anchored():
		_grab.hold_at(body.prop_world)
	if spare:
		spare.hold_at(body.in_other_hand(spare))
	if runner.active():
		strike()
	_after_strike()


func _place_things() -> void:
	if held:
		held.hold_at(body.prop_world)
	if spare:
		spare.hold_at(body.in_other_hand(spare))


# --- walking about ---------------------------------------------------------------------------------------------------

func speed_factor() -> float:
	return (1.0 - minf(held.def.mass_kg * SLOW_PER_KG, SLOW_MAX) if held else 1.0) * (OVERHEAD_PACE if held and held.def.grip == Defs.Grip.OVERHEAD else 1.0) * pace()


func _walk(max_speed := RUN, turn := 0.38) -> void:
	var want := intent.move * max_speed * speed_factor()
	if stun_s > 0.0:
		want = want.rotated(Vector3.UP, sin(_tick * REELS.x) * REELS.y)
	var heavy := _hoisting()
	var squares_up := _grab != null and _grab.def.held_as and _touch_tick < 0      # what sticks out to both sides he stops at, and faces
	var scooping := _bow > 0.0 and intent.move.length() >= 0.2 and not squares_up
	if scooping:
		want *= lerpf(SCOOP, 1.0, smoothstep(0.2, 1.0, body.pick))
		if _grab and _touch_tick < 0:
			want = _run_up(want)
	elif _grab and _grab_tick >= 0:
		# standing still: step up to the thing instead of stretching for it
		var to := (_grab.global_transform * _grab.hold_frame().origin - global_position).slide(Vector3.UP)
		var one := _grab.def.grip == Defs.Grip.ONE_HAND
		var way := facing() if one and to.dot(facing()) > to.length() * 0.5 else to.normalized()
		to += _beside(way) - way * (SQUAT_UP_M if _grab.def.grip == Defs.Grip.WIDE else STEP_UP_M)
		want = to.normalized() * minf(sqrt(to.length() * 50.0), RUN)
	var flat := Vector3(velocity.x, 0.0, velocity.z)
	var rate := RUN / ACCEL_TICKS if want.length() > flat.length() * 0.6 and want.dot(flat) >= 0.0 else RUN / BRAKE_TICKS
	if _grab:
		rate = SCOOP_BRAKE if scooping else RUN / BRAKE_TICKS
	if heavy:
		# he stops before it and stays there until it has left the floor
		if _touch_tick < 0:
			var way := (heavy.lifted_from(global_position) - global_position)
			want = way.normalized() * minf(sqrt(way.length() * 90.0), RUN)
		else:
			want *= smoothstep(OFF_IT, 1.0, body.pick)
		rate = RUN / BRAKE_TICKS
	if want == Vector3.ZERO and body.running > 0.4 and not _grab and _bow <= 0.0 and body.brake == 0.0 and flat.dot(facing()) > 0.0:
		var how_hard := minf(flat.length() / RUN, (foot_room(flat.normalized()) - 0.25) / PULL_UP_M)
		if how_hard > 0.25:
			body.pull_up(how_hard)
	flat = flat.move_toward(want, rate)
	velocity.x = flat.x
	velocity.z = flat.z
	if stun_s > 0.0 and flat.length() > 0.5:
		face(flat, DIZZY_TURN)            # he has enough to do with where he puts his feet
	elif heavy and body.pick < OFF_IT:
		face((heavy.global_transform * heavy.hold_frame().origin - global_position).slide(Vector3.UP), turn if _touch_tick < 0 else 0.0)
	elif heavy:
		face(aim_dir(), turn * smoothstep(OFF_IT - 0.1, 1.0, body.pick))
	elif squares_up:
		face((_grab.global_position - global_position).slide(Vector3.UP), turn)
	elif body.pick >= ACROSS_HIM or body.prop == null or not body.prop.def.held_as:
		face(aim_dir(), turn)


## Running at a thing on the floor: along the way he runs, past it on his strong side, there when the hand is down.
func _run_up(least: Vector3) -> Vector3:
	var way := intent.move.normalized()
	var to := (_grab.global_transform * _grab.hold_frame().origin - global_position).slide(Vector3.UP)
	if to.dot(way) < 0.0:
		return least
	var off := to + _beside(way)
	var left := maxf(REACH_TICKS - _grab_tick, 3.0) / 60.0
	var on := clampf((off.dot(way) - STEP_UP_M) / left, least.length(), RUN * speed_factor())
	return way * on + (off - way * off.dot(way)).limit_length(SIDESTEP * left) / left


## What one hand takes from the floor he has beside him, not under his chest.
func _beside(way: Vector3) -> Vector3:
	return Vector3.UP.cross(way) * BESIDE_M * (-1.0 if main_left else 1.0) if _grab.def.grip == Defs.Grip.ONE_HAND else Vector3.ZERO


## Round towards it, but the whole of him no faster than his feet can follow, and up to that speed over a few ticks.
func face(dir: Vector3, amount := 1.0) -> void:
	var was := yaw
	super(dir, amount)
	if amount >= 1.0 or dir.length_squared() <= 0.001:
		return
	var turned := wrapf(yaw - was, -PI, PI)
	var most := minf(maxf(_spin * signf(turned), 0.0) + SPIN.x, SPIN.y) if doing != Do.DODGE or _dodge_tick > PUSH_OFF else SPIN.x    # the foot he goes off from stands: he comes round in the air
	_spin = clampf(turned, -most, most)
	yaw = wrapf(was + _spin, -PI, PI)
	rotation.y = yaw

const SPIN := Vector2(0.16, 0.42)     ## so much faster each tick, and no faster than this, radians a tick
var _spin := 0.0


func aim_dir() -> Vector3:
	var dir := intent.aim.normalized() if intent.aim.length_squared() > 0.01 else intent.move.normalized() if intent.move.length_squared() > 0.01 else facing()
	return dir.rotated(Vector3.UP, deg_to_rad(ASTRAY_DEG) * sin(_tick * 0.11)) if gropes() else dir


func _free() -> void:
	if held == null:
		_other_hand()
	_show_daze()
	_walk()
	_runs_on = _runs_on and held != null and buffer.held("attack")
	if _led != Vector3.ZERO:
		_led = _led.move_toward(Vector3.ZERO, 0.05)
		body.shift = _led
	if _push != Vector3.ZERO:
		_push = Vector3.ZERO
	if buffer.take("dodge"):
		_start_dodge()
	elif dazed():
		pass
	elif buffer.has("grab") and _grab == null and (held or _beaten_man() or _best_prop()):
		buffer.take("grab")
		var man := _beaten_man() if held == null else null
		if held:
			_throw()
		elif man:
			_start_seize(man)
		else:
			_start_grab()
	elif buffer.take("kick"):
		_start_attack(AttackLib.get_attack(&"kick"))
	elif gun() and _grab == null and (buffer.has("attack") or gun().auto() and buffer.held("attack") and body.action != "Punch_Enter"):
		if body.action == "Punch_Enter":
			body.stop_action(3)             # down from before his face first
		elif (body.spraying and gun().is_round(self) or buffer.has("attack") and buffer.age("attack") >= COMES_ROUND) and gun().pull(self):
			buffer.take("attack")
	elif (buffer.has("attack") or _runs_on and buffer.held("attack") and held and not buffer.has("parry") and body.action != "Punch_Enter") and _grab == null:
		buffer.take("attack")
		_runs_on = false
		_start_attack(_light())
	elif buffer.take("parry"):
		parry_ticks = 0
		body.play("Punch_Enter", 0.5, true, 3)
	elif body.action == "Punch_Enter" and not buffer.held("parry") and parry_ticks > 14:
		body.stop_action(6)


func _nudge_things() -> void:
	for i in get_slide_collision_count():
		var c := get_slide_collision(i)
		var p := c.get_collider() as Prop
		if p and not p.freeze:
			var push := -c.get_normal().slide(Vector3.UP).normalized()
			var closing := maxf(push.dot(velocity) + 1.0 - push.dot(p.linear_velocity), 0.0)
			p.apply_impulse(push * minf(closing * minf(p.mass, 10.0) * 0.35, 9.0), Vector3.UP * 0.1)


func nearest_foe(within: float) -> Actor:
	var best: Actor = null
	var bd := within
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == self or a.is_down():
			continue
		var d := a.global_position.distance_to(global_position)
		if d < bd:
			bd = d
			best = a
	return best


func _tell_body() -> void:
	super()
	if charge > 0:
		body.until_contact = FootPlanter.HOLDS       # nothing lands while he waits
	if doing == Do.DODGE and _dodge_tick <= PUSH_OFF:
		# as in a kick the one foot stands until it has sent him off, while the other goes up
		body.until_contact = PUSH_OFF + 1 - _dodge_tick
		body.planter.kicker = 1 if body.push_left else 0


# --- dodge -----------------------------------------------------------------------------------------------------------

func _start_dodge() -> void:
	if root_s > 0.0:
		return
	_shake_off()
	runner.stop()
	body.lean = Vector2.ZERO
	body.chop = 0.0
	body.shift = Vector3.ZERO
	doing = Do.DODGE
	_dodge_tick = 0
	_dodge_dir = intent.move.normalized() if intent.move.length() > 0.2 else -facing()
	body.push_off(PUSH_OFF)


## Metres covered after `t` ticks: up to speed over the pushing foot, off quickly, easing out.
func _dodge_way(t: float) -> float:
	var on := minf(t / PUSH_OFF, 1.0)
	var x := clampf((t - PUSH_OFF) / (DODGE_TICKS - PUSH_OFF), 0.0, 1.0)
	return PUSH_OFF_M * on * (0.5 + 0.5 * on) + (DODGE_M - PUSH_OFF_M) * (1.7 * x - 0.7 * x * x * x)


func _dodge() -> void:
	_dodge_tick += 1
	face(_dodge_dir, 0.5)
	var step := _dodge_way(_dodge_tick) - _dodge_way(_dodge_tick - 1)
	velocity.x = _dodge_dir.x * step * 60.0
	velocity.z = _dodge_dir.z * step * 60.0
	if _dodge_tick <= PUSH_OFF:
		body.action_time = 0.1 * _dodge_tick / PUSH_OFF
	else:
		if body.planter.enabled:
			body.planter.enabled = false
			body.play("Roll", DODGE_CLIP.x, false, 6)
		var x := (_dodge_tick - PUSH_OFF) / float(DODGE_TICKS - PUSH_OFF)
		body.action_time = lerpf(DODGE_CLIP.x, DODGE_CLIP.y, x)
		body.crouch = DIVE_LOW * (1.0 - smoothstep(0.1, 0.4, x))
	if buffer.has("grab") and _grab == null and held == null:
		buffer.take("grab")
		_start_grab()
	if _dodge_tick >= DODGE_TICKS:
		body.planter.enabled = true
		doing = Do.FREE
		body.stop_action(8)


# --- attacks ---------------------------------------------------------------------------------------------------------

func _light() -> AttackDef:
	if held:
		return held.def.light
	return AttackLib.get_attack(&"cross" if combo % 2 == 1 else &"jab")


func _start_attack(base: AttackDef, heavy := false, from_tick := 0) -> void:
	if _grab:
		return
	if _since_attack > 30:
		combo = 0
	doing = Do.ATTACK
	charge = 0
	_struck_rack = -1
	var was := Vector2(body.crouch, body.shift.y)
	var pointed := zone
	zone = _goes_to(base, heavy)
	part = _to_the_part()
	whose = intent.who
	means_head = intent.zone > 0
	_raise_after = from_tick if from_tick > 0 and zone != pointed else 0
	_raise_from = was if _raise_after > 0 else Vector2.ZERO
	target = _pick_target(base)
	_pick_goal(base)
	begin_attack(base, heavy, from_tick)
	if spare and runner.def.clip == &"one_swing":
		runner.def = runner.def.duplicate() as AttackDef
		runner.def.clip = &"one_double"
		body.action = "one_double"
	if _lands_on_him():
		runner.def = runner.def.duplicate() as AttackDef
		runner.def.windup = maxi(runner.def.windup, LYING_WINDUP)
		if held.def.grip == Defs.Grip.SHIELD and held.bounds().size.x > BROAD_M:
			runner.def.clip_down = String(runner.def.clip_down).replace("_down", "_edge_down")
	runner.glide = _with_room_for_it(_way_to_him(_far(maxf(GLIDE_M, runner.def.contact_tick() * GLIDE_PER_TICK))))
	if target and base.id == &"kick":
		runner.sends = (target.body_at() - global_position).slide(Vector3.UP).normalized()      # he steps aside to be seen, and still sends him at the chair he aimed for


## Where on the other one this one goes: what only works in his face or round his legs goes there, all else where he points.
func _goes_to(d: AttackDef, heavy: bool) -> int:
	if held and d.id != &"kick":
		for t in held.traits:
			if t.zone != 0 and (heavy or t.on_light or d.impulse_ns <= 0.0):
				return t.zone
	return intent.zone


## Not when what he has goes somewhere by itself.
func _to_the_part() -> StringName:
	return intent.part if zone == intent.zone and zone <= 0 else &""


## Whether it is a part of him that this one is meant for.
func points_at(o: Opponent) -> bool:
	return part != &"" and (not is_instance_valid(whose) or whose == o)


## The arm or the leg this one is meant for, "" when it is not for one. A foot goes to the leg on that side.
func limb() -> StringName:
	var o := target as Opponent if is_instance_valid(target) else null      # he can be gone while the blow is under way
	if o == null or o.is_down() or not points_at(o) or part == Limbs.BODY:
		return &""
	return StringName(String(part).replace("Arm", "Leg")) if runner.active() and runner.def.id == &"kick" else part


## Pointed at his chest that is where the fist goes; else for his head, as always.
func _fist_goes_for(a: Actor) -> Vector3:
	return a.bone_now(&"UpperChest").origin if part == Limbs.BODY and points_at(a as Opponent) else super(a)


## And where that is.
func _limb_at() -> Vector3:
	var part := limb()
	return (target as Opponent).limbs.joint(part) if part else Vector3.INF


## He turns a little further out than that is: the whole swing comes round to that side of the other one.
func _to_limb() -> Vector3:
	var at := _limb_at()
	return (at - target.body_at()).slide(Vector3.UP) * OUT_TO_LIMB if at.is_finite() else Vector3.ZERO


## A blow that is mostly a run-up carries him further than `usual`.
func _far(usual: float) -> float:
	return runner.def.glide_m if runner.def.glide_m > 0.0 else usual + (LOW_STEP_M if runner.def.id != &"kick" and limb() in [Limbs.LEG_L, Limbs.LEG_R] else 0.0)


## From here to where this blow is struck from, at most `far`.
func _way_to_him(far: float) -> Vector3:
	var d := runner.def
	if goal_at.is_finite() and d.glide_m <= 0.0:
		var off := (goal_at - global_position).slide(Vector3.UP).length()
		if d.id == &"kick":
			return aim_dir() * clampf(off - LEG_M + 0.1, -0.05, STEP_M)
		if goal_at.y < FLOOR_Y and held and d.clip_down != &"" and held.def.grip in [Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]:
			_lies_too_high = held.room_in(ClipLibrary.get_clip(String(d.clip_down), main_left).prop(d.clip_contact_s), main_left).position.y - goal_at.y
		return aim_dir() * clampf(off - _stands() + 0.2, 0.0, STEP_M)
	if target == null:
		return aim_dir() * d.glide_m if d.glide_m > 0.0 else aim_dir() * (clampf(foot_room(aim_dir()) - LEG_M, -0.05, 0.12) if d.id == &"kick" else 0.12)
	var to := _goes_for(target)
	var ideal := _stands()
	if _lands_on_him():
		var there := held.room_in(ClipLibrary.get_clip(String(d.clip_down), main_left).prop(d.clip_contact_s), main_left)
		ideal = there.get_center().z
		far = maxf(far, d.contact_tick() * LYING_PER_TICK)
		_lies_too_high = there.position.y - LIES_M
		return to - _beside_him(to, ideal, far) * ideal
	var room := BACK_M
	var cover := target.cover_m(self)
	if cover > 0.0:
		ideal += maxf(cover - COVER_IN_M, 0.0)      # what he holds up is in the way: it is that he strikes
		room = BACK_M
	var on := clampf(to.length() - ideal, -room, far)
	var side := d.side_deg * (COVER_SIDE if cover > 0.0 else 1.0)
	var end := to.length() - on
	var dir := _beside_the_view(to, side, end, far, -1.0 if main_left else 1.0)
	var all := held != null and held.traits.any(func(t: PropTrait) -> bool: return t.hits_all(runner.heavy))      # then the rest are to be near
	return to - (dir if cover > 0.0 or all else _clear_of_the_rest(to, dir, end, far * GOES_ROUND, target)) * end


## Something heavy he takes no further aside than it needs for the swing to get to whom he is after before it meets a rack. After
## nobody but the rack, he wants the far end round against it, and not the near one just as it sets off.
func _with_room_for_it(way: Vector3) -> Vector3:
	if held == null or not runner.def.racks or _over or target and target.is_down():
		return way
	var enough := 1.0 if target else 1.0 - 1.0 / BLOCK_STEPS
	var best := way
	var most := _swings_free(way)
	for out: float in ROOM_M:
		if most >= enough:
			break
		for i in 8:
			var other := way + facing().rotated(Vector3.UP, i * PI * 0.25) * out
			if target and absf((_goes_for(target) - other).length() - (_goes_for(target) - way).length()) > ROOM_SLACK_M:
				continue
			var free := _swings_free(other)
			if free > most:
				most = free
				best = other
	return best


## How much of the swing, 0..1, is behind it when it meets a rack, for one who has gone `way` first.
func _swings_free(way: Vector3) -> float:
	var d := runner.def
	var clip := ClipLibrary.get_clip(String(d.clip), main_left)
	var dir := (_goes_for(target) - way).normalized() if target else aim_dir()
	var there := Transform3D(Basis(Vector3.UP, atan2(dir.x, dir.z)), global_position + way)
	for i in BLOCK_STEPS + 1:
		var time := lerpf(d.clip_swing_s, d.clip_contact_s, i / float(BLOCK_STEPS))
		if _in_rack(there * clip.prop(time) * held.grip_a(main_left).affine_inverse(), ROOM_SPARE_M).is_finite():
			return i / float(BLOCK_STEPS)
	return 1.0


## The spot on the floor under what he goes for, from here.
func _goes_for(a: Actor) -> Vector3:
	var at := a.body_at()
	return ((at.lerp(a.head().origin, LYING_UP) if _lands_on_him() else at) - global_position).slide(Vector3.UP)


## Down on somebody from beside him, square to the way he lies, and not from between his legs: which way that is, or as near to it
## as he gets with `far` metres to go. Lies he straight ahead, it is from the side of the weak hand.
func _beside_him(to: Vector3, end: float, far: float) -> Vector3:
	var across := (target.head().origin - target.body_at()).slide(Vector3.UP).normalized().cross(Vector3.UP)
	var off := across.dot(to.normalized())
	if off < -0.2 or absf(off) <= 0.2 and across.dot(global_basis.x) * (-1.0 if main_left else 1.0) > 0.0:
		across = -across
	var most := acos(clampf((to.length_squared() + end * end - far * far) / (2.0 * to.length() * end), -1.0, 1.0))
	var turn := to.signed_angle_to(across, Vector3.UP)
	return to.normalized().rotated(Vector3.UP, clampf(turn, -most, most))


## What fills both his hands goes all the way down on one who lies there, with the middle of it.
func _lands_on_him() -> bool:
	return held != null and target != null and target.is_down() and runner.def.clip_down != &"" and held.def.grip in [Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]


## Soft help: the opponent within the cone who is nearest and best lined up.
func _pick_target(d: AttackDef) -> Actor:
	var best: Actor = null
	var score := INF
	var dir := aim_dir()
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == self or a.dead or _carries(a):
			continue
		var to := (a.body_at() - global_position).slide(Vector3.UP)
		var ang := rad_to_deg(dir.angle_to(to))
		if ang > AIM_CONE and to.length() > 0.7 or to.length() > d.reach_m + maxf(GLIDE_M, d.glide_m) + 0.35:
			continue
		var s := to.length() + ang / 40.0 + (3.0 if a.is_down() else 0.0) - (POINTED_AT if a == intent.who else 0.0)
		if s < score:
			score = s
			best = a
	return best


## With nobody to strike he strikes at things: what the cursor is on, or the nearest one ahead, or a table or a wall. Not with what a
## rack throws back, when it stands before one: that is for the rack.
func _pick_goal(d: AttackDef) -> void:
	goal = null
	goal_on = null
	goal_at = Vector3.INF
	if d.impulse_ns <= 0.0 or not goes_for_things(d):
		return
	var far := d.reach_m + HitResolver.SPARE_M + STEP_M
	goal_on = intent.stands if is_instance_valid(intent.stands) and (intent.at - global_position).slide(Vector3.UP).length() < far and not (held and held.has_trait(&"STICK")) else null
	if goal_on:
		goal_at = intent.at
		return
	goal = HitResolver.thing_ahead(self, far, aim_dir(), intent.on as Prop if is_instance_valid(intent.on) else null)
	if goal:
		goal_at = goal.nearest(global_position + Vector3.UP * minf(goal.global_position.y, SWUNG_Y))
	elif not (held and held.has_trait(&"STICK")):      # that finds its own way into the wood
		var hit := HitResolver.fixed_ahead(self, far, aim_dir())
		goal_at = hit.get("position", Vector3.INF)


func goes_for_things(d: AttackDef) -> bool:
	return target == null and not held is HeldBody and not (held and d.racks and _faces_rack(d.reach_m))


## How far this blow has got with him: 1 when it lands.
func _into_it() -> float:
	var c := float(runner.def.contact_tick())
	return smoothstep(0.0, 1.0, runner.tick / c) if runner.tick <= c else 1.0 - smoothstep(0.0, 1.0, maxi(runner.recovery_tick(), 0) / float(runner.def.recovery))


## In the swing itself what he holds is led the rest of the way to the thing, or to the limb he aims at, by where it is on its way to; afterwards it is let go of.
func _home_in() -> void:
	var to := goal_at if goal_at.is_finite() else _limb_at()
	if not to.is_finite() or held == null or runner.def.id == &"kick" or runner.def.impulse_ns <= 0.0 or runner.tick <= runner.def.windup:
		_homes = Vector3.ZERO
		_homed_at = Vector3.INF
		return
	if runner.recovery_tick() > 0:
		_homes *= 0.8
	elif runner.swinging():
		var at := body.prop_world * (body.prop_world.affine_inverse() * to).clamp(held.bounds().position, held.bounds().end)
		var next := at + (at - _homed_at if _homed_at.is_finite() else Vector3.ZERO)
		_homed_at = at
		_homes = (_homes + (to - next) / (runner.def.contact_tick() - runner.tick + 1)).limit_length(HOMES_M if goal_at.is_finite() else TO_LIMB_M)
	body.shift += _homes


## His fist or his foot goes to the thing, or his fist to the limb, and he bends down to what is low.
func _aim_at_goal(to := goal_at) -> void:
	var low := clampf(inverse_lerp(1.0, FLOOR_Y * 0.5, to.y), 0.0, 1.0) * _into_it()
	var kicks := runner.def.id == &"kick"
	body.crouch = (STOOP.x + (FLAT_M if kicks else 0.0)) * low
	body.lean = Vector2((STOOP.z if kicks else STOOP.y) * low, 0.0)
	if kicks:
		return
	if runner.swinging():
		body.fist_left = _striking_bone() == &"LeftHand"
		body.fist_to = to
		body.fist = (runner.tick - runner.def.windup) / float(runner.def.swing)
		_fist_on = aim_dir() * runner.def.drives_m * FIST_ON * (1.0 if goal and not goal.is_anchored() else FAST_GIVES)


func _attack() -> void:
	var throwing := runner.def and runner.def.impulse_ns <= 0.0
	if not runner.heavy and not throwing and held and runner.def.id != &"kick" and buffer.held("attack") \
			and runner.tick >= maxi(mini(runner.def.windup, HEAVY_AFTER), 3) - 1 and runner.tick < runner.def.windup:
		for t in held.traits:
			if t.can_hold():
				runner.stop()
				doing = Do.SPRAY
				_spray_tick = 0
				_jet_tick = 0
				_led = Vector3.ZERO
				_bends = 0.0
				_leans = 0.0
				body.play("spray" if held.hose else String(SPRAY_CLIP.get(held.def.grip, &"spray_wide")), 0.0, true, 7)
				return
		_start_attack(held.def.heavy, true, runner.tick)
	if _holds_back():
		return
	if not runner.advance():
		_end_attack()
		return
	if runner.tick <= runner.def.windup:
		face(_goes_for(target) + _to_limb() - runner.glide_left() if target else (goal_at - global_position).slide(Vector3.UP) if goal else aim_dir(), 0.35 * (smoothstep(OFF_IT, 1.0, body.pick) if held and body.hoists else 1.0))
	var g := runner.glide_step() * 60.0
	if held and runner.def.impulse_ns > 0.0 and runner.tick <= runner.def.contact_tick() and target and not target.is_down():
		# a heavy thing is long under way: keep the distance the glide was aimed at, also when he moves meanwhile
		g += target.velocity.slide(Vector3.UP).limit_length(FOLLOW)
	if root_s > 0.0:
		g = Vector3.ZERO
	velocity.x = g.x
	velocity.z = g.z
	if runner.tick < 5:
		var keep := (5 - runner.tick) / 5.0 * 0.25
		velocity += intent.move * RUN * keep * speed_factor()
	_raise()
	_bow_down()
	_home_in()
	var from := body.action_time
	body.frozen = runner.stopped and runner.frozen()
	body.action_time = _as_far_as_he_lets_it(runner.clip_time()) if runner.follows and _in_the_way and held else runner.clip_time()
	if held and runner.def.racks and runner.tick > runner.def.windup and not body.frozen:
		body.action_time = _as_far_as_a_rack_lets_it(from, body.action_time)
	if held == null:
		body.lean = Vector2.ZERO
		if not runner.swinging():
			_fist_goes_on()
		if runner.def.id != &"kick" and target and not target.is_down():
			if runner.swinging():
				_aim_fist(target)
			# what his steps did not reach he leans out for
			var far := (target.global_position - global_position).slide(Vector3.UP).length() - runner.def.stand_m
			body.lean = Vector2(1.0, -1.0 if body.fist_left else 1.0) * clampf(far * LEAN_DEG, 0.0, LEAN_MAX) * body.fist
	if goal_at.is_finite() and (held == null or runner.def.id == &"kick"):
		_aim_at_goal()
	elif held == null and runner.def.id != &"kick" and limb():
		_aim_at_goal(_limb_at() + (Vector3.UP * THIGH_M if zone < 0 else Vector3.ZERO))
	if runner.can_cancel():
		if buffer.take("dodge"):
			_start_dodge()
			return
		if buffer.has("grab") and _grab == null:
			buffer.take("grab")
			_end_attack()
			if held:
				_throw()
			else:
				_start_grab()
			return
	if runner.can_chain():
		if buffer.has("attack"):
			buffer.take("attack")
			combo += 1
			_since_attack = 0
			_other_hand()
			_start_attack(_light())
		elif buffer.take("kick"):
			_start_attack(AttackLib.get_attack(&"kick"))


const ZONE_SPEED := Vector2(0.03, 0.06)   ## how fast he gets down in the knees and the thing up or down, m a tick

## Wound up with the button still down he waits, and it gets harder; he can walk and turn meanwhile. True while he does.
func _holds_back() -> bool:
	var d := runner.def
	if d == null:
		charge = 0       # the thing went to pieces in his hands
		return false
	var throwing := d.impulse_ns <= 0.0
	if runner.tick != d.windup or d.id == &"kick" or held and not throwing and not runner.heavy:
		return false
	if not buffer.held("grab" if throwing else "attack"):
		if charge > 0:
			_let_fly()
		return false
	if buffer.take("dodge"):
		body.action_upper = false
		_start_dodge()
		return true
	charge += 1
	if held == null and not runner.heavy and charge > CHARGE_FROM:
		var been := charge
		_start_attack(AttackLib.get_attack(&"cross"), true, runner.tick)      # the hardest a fist can do
		charge = been
		return false
	if charge == CHARGE_FROM + int(CHARGE_TICKS):
		Events.cocked.emit(self)
	var walks := intent.move.length() >= 0.2
	if walks != body.action_upper:
		body.action_upper = walks
		body.transition(7)
	var v := Vector3(velocity.x, 0.0, velocity.z).move_toward(intent.move * CHARGE_WALK * speed_factor(), RUN / BRAKE_TICKS)
	velocity.x = v.x
	velocity.z = v.z
	target = _pick_throw_target() if throwing else _pick_target(d)
	_pick_goal(d)
	zone = _goes_to(d, true)
	part = _to_the_part()
	whose = intent.who
	var to := (target.body_at() - global_position).slide(Vector3.UP) if target else aim_dir()
	if limb() and not throwing:         # as far round as he is to be when it is let go and he has gone the last bit: then he turns no more
		to += _to_limb() - _way_to_him(_far(CHARGE_LUNGE))
	face(to, 0.3)
	if held and not throwing:
		var was := Vector2(body.crouch, body.shift.y)
		body.lean = Vector2.ZERO
		body.crouch = 0.0
		body.chop = 0.0
		_raise()
		_bow_down()
		# aimed higher or lower meanwhile he goes there, he is not there at once
		body.crouch = move_toward(was.x, body.crouch, ZONE_SPEED.x)
		body.shift.y = move_toward(was.y, body.shift.y, ZONE_SPEED.y)
	if walks:
		body.shift += facing() * CLEAR_M       # his chest turns over his legs
	# he strains to hold it, more and more
	body.action_time = runner.clip_time() + sin(_tick * 1.9) * 0.006 * charged()
	return true


## How far he has got with holding it back, 0..1.
func charged() -> float:
	return clampf((charge - CHARGE_FROM) / CHARGE_TICKS, 0.0, 1.0)


## Just as it is as hard as it gets.
func sweet() -> bool:
	return charged() >= 1.0 and charge <= CHARGE_FROM + CHARGE_TICKS + SWEET_TICKS


func _let_fly() -> void:
	var more := SWEET_MORE if sweet() else CHARGE_MORE * charged()
	target = _pick_throw_target() if runner.def.impulse_ns <= 0.0 else _pick_target(runner.def)
	_pick_goal(runner.def)
	var way := aim_dir() * 0.2 if runner.def.impulse_ns <= 0.0 else _with_room_for_it(_way_to_him(_far(CHARGE_LUNGE)))
	runner.let_fly(1.0 + more * (1.0 if held else FIST_MORE), roundi(CHARGE_DRAG * charged()), way)
	charge = 0
	if body.action_upper:
		body.action_upper = false
		body.transition(3)


## The whole swing goes higher for his head and lower for his legs, and for a thing to where that is.
func _raise() -> void:
	body.shift = Vector3.ZERO
	if goal_at.is_finite() and held and not _over and runner.def.id != &"kick":
		var off := clampf(goal_at.y - SWUNG_Y, RAISE_M[-1], RAISE_M[1])
		body.crouch = LEGS_DOWN_M * maxf(off / RAISE_M[-1], 0.0) * _into_it()
		body.shift = Vector3.UP * off * _into_it()
		return
	if zone == 0 or zone > 0 and runner.def.at_head or _over or held == null or runner.def.id == &"kick" or runner.def.impulse_ns <= 0.0 or runner.tick <= runner.def.contact_tick() and target and target.is_down():
		return
	var from := _raise_from if runner.recovery_tick() <= 0 else Vector2.ZERO
	var up := smoothstep(_raise_after, runner.def.windup, runner.tick) if runner.recovery_tick() <= 0 else 1.0 - smoothstep(0.25, 0.85, runner.recovery_tick() / float(runner.def.recovery))
	body.crouch = lerpf(from.x, LEGS_DOWN_M if zone < 0 else 0.0, up)
	body.shift = Vector3.UP * lerpf(from.y, RAISE_M[zone], up)
	if zone > 0 and held.is_heavy() or held.def.held_as:
		body.shift += facing() * CLEAR_M * up       # clear of his own head, or his knees


## How far on in the clip he gets towards `time` before the thing in his hands is stopped by the one it struck. Held up, he
## goes on from there, little by little.
func _as_far_as_he_lets_it(time: float) -> float:
	var from := body.action_time
	var step := (time - from) / BLOCK_STEPS
	var goes := _goes_on(from)
	# he is that much further off when it gets there
	var off := Transform3D(Basis.IDENTITY, -(_in_the_way.ragdoll.bones["UpperChest"] as PhysicalBone3D).linear_velocity / 60.0)
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.RAGDOLL
	q.margin = BLOCK_M
	for i in BLOCK_STEPS:
		var at: Transform3D = off * (goes.call(from + step * (i + 1)) as Transform3D)
		for c in held.shapes:
			q.shape = c.shape
			q.transform = at * c.transform
			for hit in get_world_3d().direct_space_state.intersect_shape(q, 16):
				var pb := hit["collider"] as PhysicalBone3D
				if pb.get_meta(&"actor") == _in_the_way and not "Arm" in pb.bone_name:
					if _in_the_way.is_down() or _in_the_way.is_struck():
						runner.follows.presses(i / float(BLOCK_STEPS))
					else:
						runner.follows.springs_off()
						if body.action == String(runner.def.clip_on):
							body.play(String(runner.def.clip), runner.follows.at)
						_in_the_way = null
					return runner.follows.at
	return time


## Where the thing will be when the clip has got to a given time, as a function of that: the clip says where it goes from here;
## where it is and which side up, the hands say.
func _goes_on(from: float) -> Callable:
	var clip := ClipLibrary.get_clip(body.action, main_left)
	var grip := held.grip_a(main_left)
	var now := body.prop_world * grip
	var was := global_transform * clip.prop(from)
	var turn := Basis(Quaternion(was.basis.y.normalized(), now.basis.y.normalized()))
	var roll := (turn * was.basis).inverse() * now.basis
	return func(time: float) -> Transform3D:
		var next := global_transform * clip.prop(time)
		return Transform3D(turn * next.basis * roll, next.origin + now.origin - was.origin) * grip.affine_inverse()


## A rack is a wall to something heavy: there the blow lands, whoever stands behind it, and it is thrown back. The rack
## gives, and what stands on it feels it. What was wound up inside one already comes out of it first.
func _as_far_as_a_rack_lets_it(from: float, time: float) -> float:
	if _struck_rack >= 0:
		var since := runner.recovery_tick() if _struck_rack == runner.def.contact_tick() else runner.tick - _struck_rack
		if since < 1:
			return _struck_rack_s
		if body.action != String(runner.def.clip_back):
			body.play(String(runner.def.clip_back), _struck_rack_s, false, 4)
		velocity += _off_rack * maxf(1.0 - since / REBOUND_TICKS, 0.0)
		var on := since * since / (since + REBOUND_SLOW)
		return maxf(_struck_rack_s - on * runner.def.clip_contact_s / runner.def.recovery, 0.0)
	if time <= from or _in_rack(body.prop_world).is_finite():
		return time
	var goes := _goes_on(from)
	for i in BLOCK_STEPS:
		var there := lerpf(from, time, (i + 1.0) / BLOCK_STEPS)
		var at := _in_rack(goes.call(there))
		if not at.is_finite():
			continue
		var free := lerpf(from, time, float(i) / BLOCK_STEPS)
		for n in 3:
			var half := (free + there) * 0.5
			var met := _in_rack(goes.call(half))
			if met.is_finite():
				there = half
				at = met
			else:
				free = half
		_struck_rack = runner.tick
		_struck_rack_s = there
		_off_rack = (global_position - at).slide(Vector3.UP).normalized() * REBOUND_MS
		if runner.tick <= runner.def.contact_tick():
			runner.stop_here(there, RACK_STOP)
		var came := (at - (goes.call(from) as Transform3D) * ((goes.call(there) as Transform3D).affine_inverse() * at)).slide(Vector3.UP)
		Events.rack_struck.emit(held, at, (came.normalized() if came.length() > 0.001 else facing()) * clampf(runner.def.impulse_ns / 30.0, 2.0, 6.0))
		Events.prop_bumped.emit(held, at, RACK_NS)
		return there
	return time


## Where the thing would be in a rack, or within `spare_m` of one, if it were at `at`. INF: nowhere.
func _in_rack(at: Transform3D, spare_m := 0.0) -> Vector3:
	var q := PhysicsShapeQueryParameters3D.new()
	q.margin = spare_m
	q.collision_mask = Layers.CASE
	for c in held.shapes:
		q.shape = c.shape
		q.transform = at * c.transform
		var touch := get_world_3d().direct_space_state.collide_shape(q, 4)
		if not touch.is_empty():
			return touch[0]
	return Vector3.INF


## How far he has to go for what he carries to be out of what stands there for good, on the side of it he is on.
func _crowded() -> Vector3:
	var out := Vector3.ZERO
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.WORLD | Layers.CASE
	for c in held.shapes:
		q.shape = c.shape
		q.transform = body.prop_world * c.transform
		for hit in get_world_3d().direct_space_state.intersect_shape(q, 8):
			var box := (hit["collider"] as Node).get_child(0) as CollisionShape3D
			if box == null or not box.shape is BoxShape3D:
				continue
			var to_box := box.global_transform.affine_inverse()
			var half := (box.shape as BoxShape3D).size * 0.5
			var his := to_box * global_position
			var its := to_box * q.transform * c.shape.get_debug_mesh().get_aabb()
			var best := Vector3.INF
			for axis: int in [0, 2]:
				var side := signf(his[axis])
				if absf(his[axis]) > half[axis]:
					var way := Vector3.ZERO
					way[axis] = side * (half[axis] - (its.position[axis] if side > 0.0 else -its.end[axis]))
					best = way if way.length() < best.length() else best
			if best.is_finite() and best.length() > 0.0:
				best = box.global_basis * best
				out += best.normalized() * maxf(best.length() - out.dot(best.normalized()), 0.0)
	return out


## A blow at somebody on the floor: down in the knees and over him.
func _bow_down() -> void:
	if runner.tick <= runner.def.contact_tick():
		_over = target.is_down() if target else goal_at.y < FLOOR_Y if goal_at.is_finite() else runner.heavy and held != null and held.has_trait(&"SLAM") and not (runner.def.racks and _faces_rack())      # one who goes down from this very blow is not bent over
	if not _over or held == null or runner.def.id == &"kick" or runner.def.impulse_ns <= 0.0:
		return
	if runner.def.clip_down != &"":
		if runner.tick <= runner.def.windup and body.action != String(runner.def.clip_down):
			body.play(String(runner.def.clip_down), runner.clip_time(), false, 4)
		if held.def.grip in [Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]:
			var on := clampf((runner.tick - runner.def.windup) / float(runner.def.swing), 0.0, 1.0) if runner.recovery_tick() <= 0 else 1.0 - smoothstep(0.1, 0.6, runner.recovery_tick() / float(runner.def.recovery))
			body.shift = Vector3.DOWN * _lies_too_high * on
		return
	var c := float(runner.def.contact_tick())
	var k := smoothstep(0.0, 1.0, runner.tick / c) if runner.tick <= c else 1.0 - smoothstep(0.0, 1.0, maxi(runner.recovery_tick(), 0) / float(runner.def.recovery))
	var squat := held.is_heavy()      # what fills his arms goes down with him; over it he would bow into it
	body.lean = Vector2((10.0 if squat else 48.0) * k, 0.0)
	body.crouch = ((0.34 if squat else 0.3) + (FLAT_M * clampf(1.0 - goal_at.y / FLOOR_Y, 0.0, 1.0) if goal_at.is_finite() else 0.0)) * k
	# up over the shoulder until the swing begins, then all the way down in the swing
	var up := smoothstep(0.0, 1.0, runner.tick / float(runner.def.windup))
	var down := clampf((runner.tick - runner.def.windup) / float(runner.def.swing), 0.0, 1.0)
	body.chop = lerpf(-0.45 * up, 1.0, down) if runner.tick <= c else k


func _faces_rack(far := runner.reach) -> bool:
	var from := global_position + Vector3.UP
	return not get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, from + facing() * far, Layers.CASE)).is_empty()


func _end_attack() -> void:
	runner.stop()
	body.lean = Vector2.ZERO
	body.crouch = 0.0
	body.chop = 0.0
	body.shift = Vector3.ZERO
	doing = Do.FREE
	combo += 1
	_since_attack = 0
	body.frozen = false
	body.stop_action(8)
	_other_hand()


func on_contact(hits: int) -> void:
	_in_the_way = null
	for who: Variant in sweep.found if runner.def.blocked and not _over else {}:
		if who is Opponent:
			_in_the_way = who
	if hits > 0 and runner.def.clip_on != &"" and body.action == String(runner.def.clip):
		body.action = String(runner.def.clip_on)
	if held and runner.def.id != &"kick" and (hits > 0 and held.wear() or sweep.back > 0.0 and _knocks_back()):
		_broke = true
		_burst_v = facing() * BURST_MS
		for who: Variant in sweep.found:
			if who is Actor and (sweep.found[who] as Dictionary).has("swing"):
				_burst_v = (sweep.found[who]["swing"] as Vector3).limit_length(BURST_MS)


## What he strikes with has its share of a blow at a thing or a wall. True when that was the last it could take.
func _knocks_back() -> bool:
	return held.suffer(Harm.done(runner.def.impulse_ns * sweep.back * Harm.BACK, held.def.material, Harm.takes(held.def)))


## The worn-out thing goes to pieces when it has dragged through him, and the best part stays in the hand. What shatters does it
## against him, while they are both held.
func _after_strike() -> void:
	if runner.active() and runner.at_contact() and runner.def.impulse_ns <= 0.0:
		_release()
	if held is HeldBody and runner.active() and runner.def.impulse_ns > 0.0 and runner.def.id != &"kick" and runner.tick > runner.def.contact_tick() and not runner.frozen():
		var man := held
		lose_item()                      # one swing is all he can hold on to him for
		man.let_go(facing() * (REBOUNDS_MS if runner.connected else FLINGS_MS) + Vector3.UP * 1.2, Vector3.UP * 3.0, true)
	var bursts := runner.frozen() and held and held.has_trait(&"SHATTER") and runner.tick > runner.def.contact_tick()
	if _broke and (bursts or not runner.frozen()) and (not runner.active() or runner.tick > runner.def.contact_tick()):
		_broke = false
		var old := held
		held = null
		body.prop = null
		var two := old.traits.any(func(t: PropTrait) -> bool: return t.splits())
		var parts := PropBreaker.shatter_all(old, _burst_v, self)
		var part: Prop = parts[0] if not parts.is_empty() else null
		if two and parts.size() > 1:
			spare = parts[1]
			spare.take(self)
			body.spare = spare
			spare.hold_at(body.in_other_hand(spare))
			spare.reset_physics_interpolation()
		if part:
			_hold(part)
			if part.def.grip in [Defs.Grip.WIDE, Defs.Grip.OVERHEAD, Defs.Grip.SHIELD]:
				body.pick_from = part.global_transform
				body.pick = 0.4
			else:
				# the hand never opened: it has the part from the first tick
				body.prop_world = (LimbIK.grip_from_wrist(body.hand_world(main_left), main_left) * part.grip_a(main_left).affine_inverse()).orthonormalized()
				part.hold_at(body.prop_world)
				part.reset_physics_interpolation()
				if old.def.grip == Defs.Grip.OVERHEAD:
					body.stop_action(12)        # what is left is for one hand: it does not follow the way of both up over his head
		elif not runner.active():
			_other_hand()                   # worn out by what he stopped with it; after a blow of his own he changes hands anyway
		body.transition(8)


# --- throwing --------------------------------------------------------------------------------------------------------

func _throw() -> void:
	_start_attack(AttackLib.get_attack(held.how_thrown()))
	target = _pick_throw_target()
	runner.glide = aim_dir() * 0.2


func _pick_throw_target() -> Actor:
	var best: Actor = null
	var score := INF
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == self or a.dead or _carries(a):
			continue
		var to := (a.global_position - global_position).slide(Vector3.UP)
		var ang := rad_to_deg(aim_dir().angle_to(to))
		var s := to.length() + ang * 0.2 - (POINTED_AT if a == intent.who else 0.0)
		if ang < 22.0 and to.length() < 12.0 and s < score:
			score = s
			best = a
	return best


func _release() -> void:
	var p := held
	if p == null:
		return
	var dir := aim_dir()
	var dist := THROWN_M
	var aim_y := 0.3
	var right_at := Vector3.ZERO
	if target and not target.dead:
		var from := p.global_position
		if zone != 0 or limb():
			from = p.global_transform * p.center_of_mass      # to get just that: this is what flies straight, the rest turns round it
		var at := target.body_at() + target.velocity * 0.12
		aim_y = 0.35 if target.is_down() else float(AT_M[zone])
		if zone > 0 and not target.is_down():      # one who can hardly stand hangs with it, lower and further out
			at = target.head() * TEMPLE + target.velocity * 0.12
			aim_y = at.y
		var to := (at - from).slide(Vector3.UP)
		dir = to.normalized()
		dist = maxf(to.length() - 0.2, 0.4)
		at = _limb_at()
		if at.is_finite():
			dir = to.lerp((at - from).slide(Vector3.UP), THROWN_ASIDE).normalized()
			aim_y = at.y
			to = (at - from).slide(Vector3.UP)
		if to.length() < AT_HIM_M:                 # held out to throw it is right over that already
			right_at = (to + Vector3.UP * (aim_y - from.y)).normalized()
		aim_y += p.global_position.y - from.y
	elif is_instance_valid(intent.stands) and (intent.at - global_position).slide(Vector3.UP).length() < THROWN_M:
		var to := intent.at - p.global_position
		dir = to.slide(Vector3.UP).normalized() if to.slide(Vector3.UP).length() > 0.1 else dir
		dist = to.slide(Vector3.UP).length()
		aim_y = intent.at.y
		right_at = to.normalized() if dist < NEAR_BY_M * 0.5 else Vector3.ZERO
	elif not p is HeldBody:
		var thing := HitResolver.thing_ahead(self, THROWN_M, dir, intent.on as Prop if is_instance_valid(intent.on) else null, THROWN_DEG)
		if thing:
			var at := thing.nearest(p.global_position)
			at = at.lerp(thing.global_position, 0.5)
			var to := (at - p.global_position).slide(Vector3.UP)
			dir = to.normalized() if to.length() > 0.1 else dir
			dist = to.length()
			aim_y = at.y
			right_at = (at - p.global_position).normalized() if dist < NEAR_BY_M * 0.5 else Vector3.ZERO      # it can lie right before his feet
	if dist == THROWN_M:
		var row := HitResolver.goods_ahead(self, THROWN_M, dir)
		if not row.is_empty():              # not over the top of what the shop has standing there
			dist = ((row["position"] as Vector3) - p.global_position).slide(Vector3.UP).length()
			aim_y = (row["collider"] as Node3D).global_position.y
	if throw_held(dir, dist, aim_y, right_at):
		p.aimed_high = zone > 0
		p.aimed_at = limb()


## What he has in the other hand comes round to be the one he strikes with.
func _other_hand() -> void:
	if spare == null:
		return
	if not is_instance_valid(spare) or spare.state == Defs.PropState.BROKEN:
		spare = null
		body.spare = null
		return
	var was := held
	held = spare
	spare = was
	main_left = not main_left
	body.change_hands(held, spare)


func lose_item() -> void:
	super()
	_other_hand()


func comes_apart(p: Prop) -> void:
	if spare == p:
		spare = null
		body.spare = null
		return
	if _grab == p and doing == Do.STRAIN:
		_stop_strain()
		return
	if _grab == p:
		_grab = null
		_grab_tick = -1
	super(p)


func drop_item() -> void:
	super()
	_broke = false
	if spare:
		var p := spare
		spare = null
		body.spare = null
		p.let_go(facing() * 0.6 + Vector3.UP * 0.8, Vector3(1, -2, 0))


const CAUGHT_OUT_M := 0.32

## Something comes flying back to him: it is in his hand again, if that is free.
func catches(p: Prop) -> bool:
	if held or _grab or dead or not doing in [Do.FREE, Do.ATTACK]:
		return false
	# stopped in his hand well out from him and then brought in: turned at his chest it would go round through him
	body.pick_from = p.global_transform.translated(facing() * CAUGHT_OUT_M)
	_hold(p)
	body.pick = 0.2
	body.grasp = 0.9                       # the arm gives with it until he has it in
	p.hold_at(body.in_hand(p, body.main_left))
	body.transition(5)
	return true


# --- picking up and tearing loose ------------------------------------------------------------------------------------

## What the button takes: what the cursor is on, or else what he looks most straight at.
func _best_prop() -> Prop:
	var on := intent.on as Prop if is_instance_valid(intent.on) else null
	if on and on.can_grab():
		var far := _far_to(on)
		if far < GRAB_RANGE + SOON_M:
			return on if far <= GRAB_RANGE else null
	var best: Prop = null
	var score := INF
	var dir := aim_dir()
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if not p.can_grab():
			continue
		var d := _far_to(p)
		if d > GRAB_RANGE:
			continue
		var to := (p.global_transform * p.hold_frame().origin - global_position).slide(Vector3.UP)
		var off := to.slide(dir).length() if to.dot(dir) > 0.0 else to.length() + 0.5
		var s := off + d * 0.25 + (0.5 if p.linear_velocity.length() > 3.0 else 0.0)
		if s < score:
			score = s
			best = p
	return best


## How far he has to reach for it, level, m.
func _far_to(p: Prop) -> float:
	var g := p.global_transform * p.hold_frame().origin
	if g.y > 2.6:
		return INF
	if p.is_anchored() or p.def.grip == Defs.Grip.PUSH:
		var b := (p.global_transform.affine_inverse() * (global_position + Vector3.UP * 0.9)).clamp(p.bounds().position, p.bounds().end)
		return (p.global_transform * b - global_position).slide(Vector3.UP).length() + 0.15
	return (g - global_position).slide(Vector3.UP).length()


## What the button would take right now, for the mark on it.
func would_take() -> Prop:
	return _best_prop() if held == null and _grab == null and doing in [Do.FREE, Do.ATTACK] and not dazed() else null


func _start_grab() -> void:
	var p := _best_prop()
	if p == null:
		return
	if p.is_anchored():
		if doing == Do.DODGE:
			return
		_grab = p
		doing = Do.STRAIN
		_strain_ticks = 0
		_pulls_on = false
		p.strain_start()
		body.prop = p
		body.pick_from = p.global_transform
		body.pick = 0.0
		body.reach = 0.0
		body.grasp = 0.0
		_sink = clampf(1.05 - (p.global_transform * p.grip_b(main_left).origin).y, 0.0, 0.32)
		# down to a low grip he comes in closer and further over it
		_stand = remap(_sink, 0.0, 0.32, 0.44, 0.34)
		_bend = remap(_sink, 0.0, 0.32, 10.0, 20.0)
		if p.def.grip == Defs.Grip.PUSH:
			p.grip_from(p.pull_dir(global_position))
			body.play("push_over", 0.0, false, 8)
		else:
			p.grip_from(-facing())
			body.planter.step_out(true, int(BRACE_TICKS))
		body.transition(5)
		return
	if p.def.grip == Defs.Grip.PUSH:
		_shove_over(p)
		return
	_grab = p
	_grab_tick = 0
	_touch_tick = -1
	var side := (global_position - p.global_position).slide(Vector3.UP)
	body.begin_lift(doing != Do.DODGE and p.in_both_arms() and p.can_be_lifted(side))
	p.grip_from(side if body.hoists else -facing(), body.hoists)
	body.grasp = 0.0
	p.holder = self
	p.freeze = true
	p._solid(false)
	body.prop = p
	body.pick_from = p.global_transform
	body.pick = 0.0
	body.reach = 0.0
	body.transition(9)
	var to := (p.global_position - global_position).slide(Vector3.UP)
	if doing == Do.FREE and velocity.length() < 1.0 and to.length() > 0.3:
		face(to, 0.6)


## From the press to the thing sitting in the hands: GRAB_TICKS, whatever the legs are doing. The body comes up later.
func _grab_step() -> void:
	if _grab == null and _bow > 0.0 and held and body.pick < 1.0 and doing == Do.FREE:
		_lift()
		return
	if doing == Do.SEIZE:
		return
	if _grab == null or doing == Do.STRAIN or _grab_tick < 0:
		_straighten()
		if held and body.pick < 1.0 and doing != Do.YANK:
			body.pick = minf(body.pick + (HAULS_UP if held is HeldBody else 0.1), 1.0)
			body.grasp = 1.0 if body.pick >= 1.0 else body.grasp
			if held is HeldBody:
				# up from the knees, and the back last
				body.crouch = HAUL.x * (1.0 - smoothstep(0.2, 1.0, body.pick))
				body.lean = Vector2(HAUL.y * (1.0 - smoothstep(0.4, 1.0, body.pick)), 0.0)
		return
	_grab_tick += 1
	body.reach = smoothstep(0.0, 7.0, _grab_tick)
	# nothing moves before a hand is on it
	var there := body.hand_gap() < TOUCH_M and (not body.hoists or body.hand_gap(false) < TOUCH_M)
	if _touch_tick < 0 and body.reach >= 1.0 and (there or _grab_tick >= (REACH_TICKS if _grab.def.held_as == &"" and not body.hoists else SQUARE_TICKS)):
		_touch_tick = _grab_tick - 1
		if _grab.def.held_as:
			_grab.grip_from(-facing())      # he has turned since he reached for it
		body.grasp = 1.0 if there and not body.hoists else 0.0
	if doing == Do.DODGE or doing == Do.SLIDE:
		_straighten()
		if _touch_tick >= 0:
			body.grasp = minf(body.grasp + 0.34, 1.0)
			body.pick = clampf(inverse_lerp(_touch_tick, GRAB_TICKS, _grab_tick), 0.0, 1.0)
	else:
		if _touch_tick < 0:
			_askew = _square_up(_askew) if _grab.is_heavy() else 0.0
		_bow = clampf(1.25 - (body.pick_from * _grab.hold_frame().origin).y, 0.01, 1.0)
		_lift()
	if _grab_tick >= GRAB_TICKS and (_touch_tick >= 0 or _grab.def.held_as == &"" and not body.hoists):
		var p := _grab
		var pick := body.pick
		var grasp := body.grasp
		_grab = null
		_grab_tick = -1
		_hold(p)
		if gun():
			buffer.take("grab")         # pressed twice to have it he does not throw it away, loaded, on the tick he gets it
		body.pick = pick
		if body.hoists:
			body.grasp = grasp


func _straighten() -> void:
	_bow = 0.0
	body.aside = move_toward(body.aside, 0.0, 0.18)
	body.stoop = move_toward(body.stoop, 0.0, 4.0)
	var burden := BURDEN if held is HeldBody and not runner.active() else Vector2.ZERO
	body.crouch = move_toward(body.crouch, burden.x, 0.03 if _gives == 0.0 else 0.012)
	if body.crouch <= burden.x:
		_gives = 0.0
	body.lean = body.lean.move_toward(Vector2(burden.y, 0.0), 5.0)


## Turns the shoulders until they stand along the line between the two grips, so neither arm comes up short.
func _square_up(now: float) -> float:
	var line := body.bone_world(&"LeftUpperArm").origin - body.bone_world(&"RightUpperArm").origin
	var grips := _grab.global_basis * (_grab.grip_b(main_left).origin - _grab.grip_a(main_left).origin) * (-1.0 if main_left else 1.0)
	var off := rad_to_deg(line.slide(Vector3.UP).signed_angle_to(grips.slide(Vector3.UP), Vector3.UP))
	return clampf(now + off * 0.4, -45.0, 45.0) if absf(off) < 90.0 else now


## What he is lifting with both arms, until he has it up.
func _hoisting() -> Prop:
	var p := _grab if _grab else held
	return p if body.hoists and p and _bow > 0.0 and body.pick < 1.0 else null


## Something heavy: he bends down to it until both hands are on it, sits deep and pulls it in to him, and then his legs do the work.
func _hoist(p: Prop) -> void:
	var heft := minf(p.def.mass_kg / HEAVIEST_KG, 1.0)
	if body.pick <= 0.0:
		# not as far over as he would have to from here, for he is still on his way to it
		var on := clampf((p.lifted_from(global_position) - global_position).dot(facing()), 0.0, maxf(DOWN_TICKS - _grab_tick, 0.0) * RUN / 70.0)
		body.bend_to_it(-on, _touch_tick >= 0 or _grab_tick > 7)
	if _touch_tick >= 0:
		body.grasp = minf(body.grasp + 0.34, 1.0)
		body.pick = minf(body.pick + 1.0 / lerpf(HOISTS.x, HOISTS.y, heft), 1.0)
	var bent := body.bent_to_it()
	body.aside = move_toward(body.aside, 0.0, 0.18)
	# with it up there his knees give under the weight, and he straightens them on his way
	_gives = move_toward(_gives, GIVES_M * heft if p.def.grip == Defs.Grip.OVERHEAD and body.pick > 0.75 else 0.0, 0.03)
	body.crouch = bent.x + _gives
	body.stoop = bent.y
	body.lean = Vector2(bent.z, _askew * (1.0 - smoothstep(0.0, 0.35, body.pick)))


## Down to it with knees and back, there when the hands are; up again legs first, the thing hanging from the arms.
func _lift() -> void:
	var p := _grab if _grab else held
	if body.hoists:
		_hoist(p)
		return
	if _touch_tick >= 0:
		body.grasp = minf(body.grasp + 0.34, 1.0)
		body.pick = minf(body.pick + 1.0 / LIFT_TICKS, 1.0)
		# it comes along with him as the arms take the weight
		body.pick_from.origin += velocity.slide(Vector3.UP) / 60.0 * minf(body.pick * 4.0, 1.0)
	var down := _bow * (smoothstep(0.0, DOWN_TICKS, _grab_tick) if _grab else 1.0)
	var legs := down * (1.0 - smoothstep(0.1, 0.8, body.pick))
	var back := down * (1.0 - smoothstep(0.25, 1.0, body.pick))
	var squat := p.is_heavy()
	body.aside = move_toward(body.aside, 0.0 if squat or _touch_tick < 0 or body.pick > 0.6 else 1.0, 0.18)
	body.crouch = legs * (SQUAT.x if squat else BEND.x)
	body.stoop = back * (SQUAT.y if squat else BEND.y)
	body.lean = Vector2(back * (SQUAT.z if squat else BEND.z), _askew * (1.0 - smoothstep(0.25, 1.0, body.pick)) if squat else back * (-REACH_TURN if main_left else REACH_TURN))


func _hold(p: Prop) -> void:
	held = p
	body.prop = p
	body.pick = 1.0
	body.reach = 1.0
	body.grasp = 1.0
	p.take(self)


## A tap is enough; one who held the button and lets go has thought better of it. So has one who
## walks away or dodges.
func _keeps_pulling(to: Vector3) -> bool:
	_strain_ticks += 1
	if buffer.held("grab"):
		return true
	_pulls_on = _pulls_on or _strain_ticks <= TAP_TICKS
	return _pulls_on and intent.move.dot(to.normalized()) > -0.5 and buffer.age("dodge") > _strain_ticks


func _strain() -> void:
	var p := _grab
	var out := p.pull_dir(global_position)
	var push := p.def.grip == Defs.Grip.PUSH
	if push:
		_stand = PUSH_STAND_M
	# as close and as low as the arms need, however he leans; and no closer, so he pulls on straight arms
	elif _strain_ticks > BRACE_TICKS and body.short.length() < 0.005:
		_stand += 0.012
		_bend -= 1.0
	if not push and _strain_ticks > BRACE_TICKS - 2:
		_stand = clampf(_stand + body.short.dot(out) * 0.6, 0.3, 0.55)
		_bend = clampf(_bend - body.short.dot(out) * 60.0, 0.0, 40.0)
		_sink = clampf(_sink - body.short.y * 0.6, 0.0, 0.32)
	var spot := p.global_transform * p.hold_frame().origin + out * _stand
	var down := smoothstep(0.0, BRACE_TICKS, _strain_ticks + 1.0)
	var way := (spot - global_position).slide(Vector3.UP)
	var step := (way * (20.0 if push else 11.0)).limit_length(3.4)
	if _strain_ticks < BRACE_TICKS:
		var was := smoothstep(0.0, BRACE_TICKS, _strain_ticks)
		step = (way * (down - was) / (1.0 - was) * 60.0).limit_length(RUN)      # there when the foot is down
	velocity.x = step.x
	velocity.z = step.z
	var to := (p.global_position - global_position).slide(Vector3.UP)
	face(to, 0.3)
	body.reach = down
	var on := _keeps_pulling(to)
	if push:
		# his whole weight against it, lower and longer the harder it holds
		if not on:
			_stop_strain()
		elif p.anchor.pull(to.normalized()):
			_stop_strain()
			p.come_loose()
			_shove_over(p)
		else:
			body.action_time = PUSH_CLIP_S * p.anchor.progress()
			body.pick_from = p.global_transform
		return
	if not on or not p.is_anchored():
		_stop_strain()
		return
	var done := p.anchor.pull(out)
	var k := p.anchor.progress()
	body.lean = Vector2(_bend - 15.0 * k, 0.0) * down
	body.crouch = maxf(0.12 * k, _sink) * down
	body.pick_from = p.global_transform
	if done:
		_grab = null
		doing = Do.YANK
		_yank_tick = 0
		p.take(self)
		held = p
		body.pick = 0.0
		body.grasp = 1.0
		Events.prop_torn.emit(p, self)
		_elbow_behind(p)


func _stop_strain() -> void:
	if _grab:
		_grab.strain_stop()
	_grab = null
	_grab_tick = -1
	doing = Do.FREE
	body.prop = null
	body.lean = Vector2.ZERO
	if body.action == "push_over":
		body.stop_action(7)
	body.transition(7)


## It lets go all at once: half a step back, and the arm flies out behind.
func _yank() -> void:
	_yank_tick += 1
	var x := _yank_tick / float(YANK_TICKS)
	var back := -facing() * (1.0 - x) * (1.0 - x) * 0.38 * 3.0 / YANK_TICKS * 60.0
	velocity.x = back.x
	velocity.z = back.z
	# the body goes first and drags it along on straight arms; then the arms bend
	body.pick = clampf((_yank_tick - 2) / 7.0, 0.0, 1.0)
	body.lean = Vector2(_bend * maxf(1.0 - _yank_tick / 5.0, 0.0) - 26.0 * (1.0 - x), -30.0 * sin(x * PI))
	body.crouch = maxf(0.12, _sink) * (1.0 - x)
	if _yank_tick >= YANK_TICKS or (_yank_tick > 9 and (buffer.has("attack") or buffer.has("dodge"))):
		body.lean = Vector2.ZERO
		body.pick = 1.0
		doing = Do.FREE
		body.transition(5)


func _elbow_behind(p: Prop) -> void:
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a == self or not a.can_be_hit() or a.is_down():
			continue
		var to := (a.global_position - global_position).slide(Vector3.UP)
		if to.length() < 1.3 and (-facing()).dot(to.normalized()) > 0.5:
			var e := HitEvent.new()
			e.attacker = self
			e.victim = a
			e.prop = p
			e.bone = &"UpperChest"
			e.point = a.global_position + Vector3.UP * 1.25
			e.direction = to.normalized()
			e.impulse_ns = YANK_NS
			Events.hit_landed.emit(e)


func _shove_over(p: Prop) -> void:
	var t := p.get_trait(&"TOPPLE")
	var dir := (p.global_position - global_position).slide(Vector3.UP)
	# flat against its broad side, not off at a slant or into the wall it stands against
	var n := p.global_basis.z.slide(Vector3.UP).normalized()
	dir = n * (1.0 if n.dot(dir) >= 0.0 else -1.0)
	face(dir, 1.0)
	doing = Do.SHOVE
	_yank_tick = 0
	p.grip_from(-dir)
	body.prop = p
	body.pick_from = p.global_transform
	body.pick = 0.0
	body.grasp = 0.0
	body.play("push_over", PUSH_CLIP_S, false, 4)
	if t:
		t.call("push_over", dir, self)
	else:
		p.launch(dir.normalized() * clampf(100.0 / p.mass, 1.5, 6.0), self)


## It goes, and he goes after it: the back foot drives, the hips come in under him, and the arms stay straight on it
## for as long as they reach.
func _shove_on() -> void:
	_yank_tick += 1
	if not is_instance_valid(body.prop):
		body.prop = null
	var on := facing() * (SHOVE_M / SHOVE_GO * 60.0 if _yank_tick <= SHOVE_GO else 0.0)
	if body.prop and _yank_tick > 1:
		on += body.short.slide(Vector3.UP) * 0.5 * 60.0
	velocity.x = on.x
	velocity.z = on.z
	body.action_time = PUSH_CLIP_S + _yank_tick / 60.0
	if body.prop:
		if body.prop.state == Defs.PropState.BROKEN or _yank_tick > SHOVE_GO or _yank_tick > 1 and body.short.length() > LET_GO_M:
			body.prop = null
			body.transition(6)
		else:
			body.pick_from = body.prop.global_transform
			body.reach = minf(body.reach + 0.25, 1.0)
	if _yank_tick >= SHOVE_TICKS or _yank_tick >= SHOVE_FREE and (buffer.has("attack") or buffer.has("dodge") or buffer.has("kick")):
		body.prop = null
		_since_attack = 0
		doing = Do.FREE
		body.stop_action(8)


# --- a man as a thing ------------------------------------------------------------------------------------------------

## Somebody who can hardly stand, straight ahead and within reach.
func _beaten_man() -> Opponent:
	var best: Opponent = null
	var near := SEIZE_M
	for n in get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var to := (o.global_position - global_position).slide(Vector3.UP)
		if o.can_be_seized() and to.length() < near and rad_to_deg(aim_dir().angle_to(to)) < SEIZE_CONE:
			near = to.length()
			best = o
	return best


## With a wall behind the man in his hands he gets no closer to it, and gives way by what is missing.
func _make_room(off: Vector3) -> void:
	if off == Vector3.ZERO:
		return
	var n := off.normalized()
	velocity += n * (minf(off.length() * 20.0, GIVES_WAY_MS) - minf(velocity.dot(n), 0.0))


func _carries(a: Actor) -> bool:
	return held is HeldBody and (held as HeldBody).man == a


## By the collar and the belt. For as long as the button is down; a tap takes the thing at his feet as always.
func _start_seize(o: Opponent) -> void:
	doing = Do.SEIZE
	_seize_tick = 0
	_man = HeldBody.on(o, self)
	body.prop = _man
	body.pick_from = _man.global_transform
	body.pick = 0.0
	body.reach = 0.0
	body.grasp = 0.0
	body.transition(7)


func _seize() -> void:
	_seize_tick += 1
	var man := _man.man if is_instance_valid(_man) else null
	var to := (man.global_position - global_position).slide(Vector3.UP) if man else Vector3.INF
	if man == null or man.is_down() or to.length() > SEIZE_M + 0.3 or not buffer.held("grab") or buffer.has("dodge"):
		_stop_seizing()
		if _seize_tick <= TAP_TICKS and not buffer.has("dodge"):
			_start_grab()
		return
	face(to, 0.3)
	var step := (to - to.normalized() * SEIZE_STAND_M) * 10.0
	velocity.x = step.limit_length(2.6).x
	velocity.z = step.limit_length(2.6).z
	_man.follow()
	body.pick_from = _man.global_transform
	body.reach = smoothstep(0.0, CAUGHT_TICKS, _seize_tick)
	# down under him at the end, to get him up from the knees
	var under := smoothstep(CAUGHT_TICKS, SEIZE_TICKS, _seize_tick)
	body.crouch = HAUL.x * under
	body.lean = Vector2(HAUL.y * body.reach, 0.0)
	if _seize_tick == CAUGHT_TICKS:
		man.caught(self)
	if _seize_tick >= SEIZE_TICKS:
		var h := _man
		_man = null
		doing = Do.FREE
		man.lifted(self)
		_hold(h)
		body.pick = 0.0
		_grab_tick = -1


func _stop_seizing() -> void:
	if is_instance_valid(_man):
		_man.leave()
	_man = null
	doing = Do.FREE
	body.prop = null
	body.transition(7)


# --- spraying --------------------------------------------------------------------------------------------------------

func _spray(delta: float) -> void:
	velocity -= _sprayed
	var aside: float = held.traits.reduce(func(a: float, t: PropTrait) -> float: return a + t.turned(), 0.0) if held else 0.0
	_walk(WALK, 0.2 if aside == 0.0 else 0.0)
	if aside != 0.0:                 # he swings it from the hips
		_spin = 0.0
		yaw = lerp_angle(yaw, atan2(aim_dir().x, aim_dir().z) + aside, 0.4)
		rotation.y = yaw
	_spray_tick += 1
	var on := false
	var does_else := ["dodge", "grab", "kick", "parry"].any(buffer.has) and not dazed()
	if held and not does_else and (buffer.held("attack") or _spray_tick < SPRAY_LEAST):
		for t in held.traits:
			on = t.hold(self, delta) or on
	if _push != Vector3.ZERO:
		_jet_tick += 1
	var near := nearest_foe(SPRAY_AT.x)
	body.spraying = true
	var at := Vector3.INF
	var off := Vector3.ZERO
	for t in held.traits if held else []:
		at = t.aims_at() if t.aims_at().is_finite() else at
		off += t.brought()
	_led = (_led - body.short + off * LEADS).limit_length(LED_M) if off != Vector3.ZERO else _led * 0.8      # not where his arms do not get
	body.shift = _led
	body.jet_at = at if at.is_finite() else global_position + facing() * (maxf(near.global_position.distance_to(global_position), 1.0) if near else SPRAY_AT.x) + Vector3.UP * SPRAY_AT.y
	var low := clampf(inverse_lerp(SAWS_FROM_Y.x, SAWS_FROM_Y.y, at.y - global_position.y), 0.0, 1.0) if at.is_finite() and held.traits.all(func(t: PropTrait) -> bool: return t.stoops()) else 0.0
	_bends = move_toward(_bends, low, 0.06)
	body.crouch = (STOOP.x + (0.0 if off == Vector3.ZERO else FLAT_M)) * _bends
	var out := off.slide(Vector3.UP).length()
	_leans = move_toward(_leans, 1.0 if out > LEANS_M.y else 0.0, 0.04 if not (out <= LEANS_M.y and out > LEANS_M.x) else 0.0)
	body.lean = Vector2(maxf((STOOP.z if off == Vector3.ZERO else STOOP.y) * _bends, STOOP.y * _leans), 0.0)
	body.kick = smoothstep(0.0, KICK_TICKS.x, _jet_tick) * (1.0 - smoothstep(KICK_TICKS.x, KICK_TICKS.y, _jet_tick))
	_sprayed = _push * (1.0 + body.kick)
	velocity += _sprayed
	_push = Vector3.ZERO
	# ready, the clip waits for the powder; then it kicks him back, and he leans into it and shakes with it
	var t := minf(_spray_tick / 60.0, SPRAY_READY_S) + _jet_tick / 60.0
	body.action_time = t if t < SPRAY_LOOP.y else SPRAY_LOOP.x + fmod(t - SPRAY_LOOP.x, SPRAY_LOOP.y - SPRAY_LOOP.x)
	if not on:
		_sprayed = Vector3.ZERO
		_runs_on = does_else and not buffer.has("grab")
		doing = Do.FREE
		body.stop_action(9)


# --- a gun -----------------------------------------------------------------------------------------------------------

## What he has in his hands and shoots with. Empty it is a thing like any other.
func gun() -> PropTrait:
	for t: PropTrait in held.traits if held and not held is HeldBody else []:
		if t.points():
			return t
	return null


## It is up and follows what he points at for as long as he has it: then the shot is off on the very tick he presses.
func _points() -> bool:
	var g := gun() if doing == Do.FREE and _grab == null and body.pick >= 1.0 else null
	var clip: String = POINTS.get(held.def.grip, "aim_long") if g else ""
	if g == null or body.action != "" and body.action != clip:
		if body.action.begins_with("aim_"):
			body.stop_action(6)
		return false
	if body.action == "":
		body.play(clip, 0.0, true, 6)
	g.sight(self)
	var jumps: float = g.jump_s()
	body.action_time = POINTS_S + jumps if jumps < JUMPS_S else minf(body.action_time + 1.0 / 60.0, POINTS_S)
	body.spraying = true
	body.jet_at = g.aims_at()
	return true


# --- what things do to him -------------------------------------------------------------------------------------------

func stun_for(s: float) -> void:
	super(minf(s, DAZED_S))


func pin_for(s: float) -> void:
	super(minf(s, DAZED_S))


func blind_for(s: float) -> void:
	super(minf(s, GROPES_S))


## He cannot strike or take hold of anything.
func dazed() -> bool:
	return stun_s > 0.0 or pin_s > 0.0


## He cannot see what he does.
func gropes() -> bool:
	return blind_s > 0.0 or is_instance_valid(hood)


func pace() -> float:
	return super() * (0.0 if pin_s > 0.0 else 0.5 if stun_s > 0.0 else 0.75 if gropes() else 1.0)


## A dive gets him out from under it, and what sits on his head flies off.
func _shake_off() -> void:
	pin_s = 0.0
	stun_s = 0.0
	if is_instance_valid(hood):
		(hood.get_node("Attached") as Attached).let_go()
		blind_s = 0.0


## The upper half of him shows it while his legs are his own.
func _show_daze() -> void:
	var clip := "hooded" if is_instance_valid(hood) else "dizzy" if stun_s > 0.0 else "blinded" if blind_s > 0.0 else "tangled" if root_s > 0.0 or pin_s > 0.0 else ""
	body.hood = hood if clip == "hooded" else null
	if clip == "" or body.action != "" and body.action != _daze:
		if body.action != "" and body.action == _daze:
			body.stop_action(8)
		_daze = ""
		return
	if body.action != clip:
		body.play(clip, 0.0, clip != "tangled", 6)
	_daze = clip
	body.action_time = fposmod(body.action_time + 1.0 / 60.0, ClipLibrary.get_clip(clip).length)


# --- losing his footing ----------------------------------------------------------------------------------------------

## Never a ragdoll: he slides on along `v` with his weight behind him, and gets his feet under him again.
func slip(v: Vector3) -> void:
	_slide_on(v, SLIDE_TICKS, "slipping")


func trip(v: Vector3) -> void:
	_slide_on(v * 0.7, TRIP_TICKS, "tripping")


func shock_for(s: float) -> void:
	super(minf(s, SHOCK_TICKS / 60.0))
	_slide_on(Vector3.ZERO, SHOCK_TICKS, "shocked")


func hop_from(at: Vector3) -> void:
	super(at)
	_slide_on((global_position - at).slide(Vector3.UP).normalized() * 3.0, 12)


## Somebody comes in through the door he stands in.
func shoved_out(v: Vector3, ticks: int) -> void:
	_slide_on(v, ticks)


func _slide_on(v: Vector3, ticks: int, clip := "") -> void:
	if dead or doing == Do.DODGE or doing == Do.SLIDE and shock_s <= 0.0:
		return
	_runs_on = _runs_on or _holds_down()
	if doing == Do.STRAIN:
		_stop_strain()
	elif doing == Do.SHOVE:
		body.prop = null
	elif doing == Do.SEIZE:
		_stop_seizing()
	if clip != "":
		body.play(clip, 0.0, false, 4)
	elif _grab == null:
		body.stop_action(4)
	runner.stop()
	body.lean = Vector2.ZERO
	body.chop = 0.0
	body.shift = Vector3.ZERO
	body.crouch = 0.0
	body.planter.enabled = not clip in ["slipping", "tripping"]      # the feet go where they are thrown
	doing = Do.SLIDE
	_slid_by = _pending
	_slide_tick = 0
	_slide_last = ticks
	_slide_v = v.slide(Vector3.UP)


func _slide() -> void:
	_slide_tick += 1
	var x := _slide_tick / float(_slide_last)
	_slide_v = _slide_v.move_toward(intent.move * 0.6, {"slipping": 0.06, "tripping": TRIP_BRAKE}.get(body.action, 0.12) as float)
	velocity.x = _slide_v.x
	velocity.z = _slide_v.z
	if body.action == "shocked":
		body.action_time = fmod(_slide_tick / 60.0, ClipLibrary.get_clip("shocked").length)
	elif body.action != "":
		body.action_time = ClipLibrary.get_clip(body.action).length * x
	else:
		body.lean = Vector2(10.0 * sin(x * PI), 0.0)
	if _slide_tick >= _slide_last or _slide_tick >= SLIDE_FREE and shock_s <= 0.0 and buffer.has("dodge"):
		body.lean = Vector2.ZERO
		body.planter.enabled = true
		body.stop_action(8)
		doing = Do.FREE


# --- being hit -------------------------------------------------------------------------------------------------------

func on_struck(e: HitEvent) -> void:
	if parry_ticks <= PARRY_TICKS and e.attacker is Actor and facing().dot(-e.direction) > 0.2:
		e.stopped = true
		taken_ns -= e.harm_ns()
		_pending = null
		if e.prop == null or (e.prop as Prop).holder == e.attacker:
			(e.attacker as Actor).parried(self)
		return
	if held is HeldBody and facing().dot(-e.direction) > 0.2:
		e.stopped = true
		taken_ns -= e.harm_ns()
		_pending = null
		(held as HeldBody).takes(e)
		return
	if held and held.traits.any(func(t: PropTrait) -> bool: return t.blocks(e, self)):
		e.stopped = true
		taken_ns -= e.harm_ns()
		_pending = null
		_broke = held.wear() or _broke
		_hurt_push = e.direction * 1.6
		_hurt_ticks = 8
		doing = Do.HURT
		return
	var fist := fist_of(e)
	var way := fist.drives(e.direction) if fist else e.direction
	var amount := clampf(remap(e.impulse_ns, 0.0, RECOIL_NS, 0.5, 1.0), 0.5, 1.0)
	if body.action == "Punch_Enter" and buffer.held("parry"):
		taken_ns -= e.harm_ns() * 0.7
		_reaction = Defs.Reaction.FLINCH
		amount *= GUARDED
	elif fist and doing != Do.DODGE:
		# back out from between fist and face, where his own head is not in front of it
		var by := e.attacker as Actor
		var knuckles := by.body.bone_world(by._striking_bone()) * ActorBody.KNUCKLES
		ImpactFx.slap(get_parent() as Node3D, knuckles + (Vector3.UP + Vector3.BACK) * 0.04, way - e.direction, 0.36 * fist.bends, SMUDGE)
	if not e.jet and doing != Do.DODGE:
		ImpactFx.sweat(get_parent() as Node3D, e.seen_at(), way, amount * 0.7)
	if _grab and _has_big():
		amount *= STOOPED
	body.recoil = Recoil.new(way, amount, e.point.y > global_position.y + CHEST_Y, _has_big())
	if doing != Do.DODGE:
		body.frozen = false
		if body.max_turn < PI:
			body.max_turn = deg_to_rad(GIVES_WAY_DEG)
		body.evaluate(0.0)      # he gives way on the very tick it lands, not the one after
		_place_things()


## It is the man in his arms who is struck, but he is behind him: arms, back and hips give, and he is driven back a step.
func bears(e: HitEvent) -> void:
	var it := held as HeldBody
	if it == null:
		return
	var off := (e.point - it.global_position).cross(e.direction).y
	if it.man.taken_ns >= it.man.max_ns:
		drop_item()                     # dead weight nobody holds up before him
	elif not e.jet:
		it.jolted(e)
	if e.jet or not doing in [Do.FREE, Do.HURT]:
		return
	var amount := clampf(remap(e.impulse_ns, 0.0, RECOIL_NS, 0.5, 1.0), 0.5, 1.0)
	body.recoil = Recoil.new(e.direction, amount * BURDENED, true, held != null)
	if held:
		body.recoil.turns = clampf(off * TURNS_HIM, -1.0, 1.0) * TURNED_MOST
		body.bears_the_worse()
	body.recoil.let_go()
	_hurt_push = e.direction.slide(Vector3.UP).normalized() * DRIVEN_MS * amount
	_hurt_ticks = DRIVEN_TICKS
	doing = Do.HURT
	body.frozen = false
	body.evaluate(0.0)
	_place_things()


func react(e: HitEvent, r: Defs.Reaction) -> void:
	if taken_ns >= max_ns:
		_die(e)
		return
	if _carries_on(r):
		body.recoil.let_go()
		velocity += e.direction * (0.0 if _grab else SHOVED_MS)
		return
	if held and _has_big() and doing == Do.ATTACK and runner.active() and runner.def.id != &"kick" and runner.tick < runner.def.contact_tick():
		_spill(e)
	_breaks_off()
	if held is HeldBody and r != Defs.Reaction.FLINCH:
		drop_item()
	if doing == Do.SLIDE and _slid_by == e:
		return                          # current or heat: he goes on with that
	runner.stop()
	body.chop = 0.0
	body.shift = Vector3.ZERO
	_broke = false
	doing = Do.HURT
	_hurt_ticks = HURT_TICKS[r]
	_hurt_push = e.direction * [1.0, 3.4, 4.2][r]
	body.lean = Vector2.ZERO
	body.planter.enabled = true
	body.stop_action(4)
	body.recoil.let_go()


## Whatever he is getting hold of, he gets no further with it. What he holds down goes on when he is himself again, if he still does.
func _breaks_off() -> void:
	_runs_on = _runs_on or _holds_down()
	if doing == Do.STRAIN:
		_stop_strain()
	elif doing == Do.SHOVE:
		body.prop = null
	elif doing == Do.SEIZE:
		_stop_seizing()
	elif doing == Do.SPRAY:
		body.crouch = 0.0
		body.lean = Vector2.ZERO
	if _grab:
		var g := _grab
		_grab = null
		_grab_tick = -1
		body.prop = null
		g.let_go(Vector3.ZERO)


## It runs, or is about to.
func _holds_down() -> bool:
	return doing in [Do.SPRAY, Do.ATTACK] and held != null and held.traits.any(func(t: PropTrait) -> bool: return t.can_hold())


## What fills both his arms, also when he is only getting hold of it.
func _has_big() -> bool:
	var p := held if held else _grab
	return p != null and not p is HeldBody and p.def.grip in BIG and not p.is_anchored()


## That is too heavy for a light blow to stop: he reels under it, and goes on with what he was doing.
func _carries_on(r: Defs.Reaction) -> bool:
	return r == Defs.Reaction.FLINCH and _has_big() and body.action != "Punch_Enter" and doing in [Do.FREE, Do.ATTACK, Do.SPRAY]


## A hard blow while he has it back to strike or throw: it goes out of his hands, and down on the one who struck him.
func _spill(e: HitEvent) -> void:
	var p := held
	drop_item()
	var to := (e.attacker as Actor).head().origin - p.global_position if e.attacker is Actor else -e.direction
	p.let_go((to.slide(Vector3.UP) / SPILL_S).limit_length(SPILL_MS) + Vector3.UP * minf(to.y / SPILL_S + 0.5 * FALL_G * SPILL_S, 0.0), Vector3.UP.cross(to.slide(Vector3.UP)).normalized() * 3.0, true)
	p.instigator = self
	_past(p)
	Events.prop_thrown.emit(p, self)


## What has just gone out of his hands comes down past him, not on his shoulders. Null: he is in the way of it again.
func _past(p: Prop) -> void:
	if is_instance_valid(_spilt):
		remove_collision_exception_with(_spilt)
	if p:
		add_collision_exception_with(p)
	_spilt = p
	_spilt_ticks = PAST_TICKS if p else 0


## Ticks until he can dodge or parry again; below 0: so long since he could.
func helpless() -> int:
	var on := HURT_TICKS[_reaction] if _pending else _hurt_ticks if doing == Do.HURT else maxi(SLIDE_FREE - _slide_tick, ceili(shock_s * 60.0)) if doing == Do.SLIDE else 0
	on += maxi(_due - Engine.get_physics_frames(), 0) if _pending else freeze_ticks
	return on if on > 0 else -_himself


func _hurt() -> void:
	_hurt_ticks -= 1
	_hurt_push = _hurt_push.move_toward(Vector3.ZERO, 0.22)
	velocity.x = _hurt_push.x
	velocity.z = _hurt_push.z
	if _hurt_ticks <= 0 or (_hurt_ticks < 6 and buffer.has("dodge")):
		doing = Do.FREE


func _die(e: HitEvent) -> void:
	_breaks_off()
	dead = true
	doing = Do.DEAD
	_dead_ticks = 0
	runner.stop()
	drop_item()
	body.prop = null
	face(-e.direction, 1.0)
	body.lean = Vector2.ZERO
	body.recoil = null
	body.stoop = 0.0
	body.play("Death01", 0.0, false, 4)
	Events.actor_down.emit(self)


func _dead_tick(delta: float) -> void:
	_dead_ticks += 1
	body.frozen = false
	body.velocity = Vector3.ZERO
	body.action_time += delta * 1.9
	body.evaluate(delta)
	if _dead_ticks == 56:
		died.emit()
