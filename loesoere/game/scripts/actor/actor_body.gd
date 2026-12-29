class_name ActorBody
extends Node3D
## The visible body of a player or an opponent. Every physics tick it works out one pose, in this order:
## locomotion or an action clip → carry pose → blend out of the previous pose → feet on the floor → hands on the thing.
## Nothing here decides anything; the actor tells it what is going on.

const MODEL := preload("res://assets/mannequin/mannequin.glb")
const UPPER: Array[String] = ["Spine", "Chest", "UpperChest", "Neck", "Head", "LeftShoulder", "LeftUpperArm", "LeftLowerArm",
	"LeftHand", "RightShoulder", "RightUpperArm", "RightLowerArm", "RightHand"]
const CARRY := {
	Defs.Grip.ONE_HAND: "carry_one", Defs.Grip.LONG: "carry_long", Defs.Grip.WIDE: "carry_wide",
	Defs.Grip.OVERHEAD: "carry_overhead", Defs.Grip.SHIELD: "carry_shield", Defs.Grip.PUSH: "carry_wide",
}
## Stance-foot travel per cycle of the two gaits, m (measured on the clips), used to match cadence to speed.
const WALK_STRIDE := 1.47
const RUN_STRIDE := 2.84
## In footwork he walks only when faster than this, m/s; and a foot is put down as far ahead as he gets in LEAD_S.
const SHUFFLE := 1.3
const LEAD_S := 0.2
const BRAKE_TICKS := 7           ## until the braking foot is down
const BRAKE_OUT := Vector2(0.28, 0.48)   ## from here to here in "brake" he is let go into the pose he stands in, s

var skeleton: Skeleton3D
var planter: FootPlanter
var main_left := false
## True when a ragdoll shows the final pose: then no render interpolation here.
var physical := false

# what the actor sets every tick
var velocity := Vector3.ZERO
var action := ""
var action_time := 0.0
var action_upper := false        ## the action only takes the upper body; the legs keep walking
var guard := 0.0                 ## 0 relaxed, 1 fists up
var footwork := false            ## slow moves are made in the stance with short steps, not with a slow walk
var runs := true                 ## false: however fast, it is only a step or two up to something
var crouch := 0.0                ## extra drop of the hips, m
var spent := 0.0                 ## how hard he hangs, 0..1
var stoop := 0.0                 ## the hips tipped forward over the legs, degrees
var chop := 0.0                  ## the held thing tipped down about the shoulders, radians
var shift := Vector3.ZERO        ## the held thing this far from where the clip has it (world), m
var lean := Vector2.ZERO         ## pitch and yaw of the chest on top of everything, degrees
var recoil: Recoil               ## what the last blow does to him, until it has died out
var brake := 0.0                 ## how hard he has just pulled up from a run, 0..1; see pull_up
var push_left := true            ## which foot sends him off; see push_off
var frozen := false
var until_contact := 0            ## ticks left before the blow lands; a step taken now is over by then
var ahead := Vector3.ZERO         ## how far the blow will still carry him, m (world)
const MAX_LEG_TURN := 0.65         ## a leg in the air, radians a tick
const KICKING_LEG_TURN := 0.9       ## and one that kicks
const SLAM_M := 0.32               ## how much lower a heavy thing comes down on somebody on the floor, m
const ASIDE := Vector4(0.5, 0.3, 0.06, 0.06)   ## top outwards and forwards (radians), hand outwards and forwards (m)
const KNUCKLES := Vector3(0.0, 0.1, 0.0)   ## from the wrist
const OFF_WALL_M := 0.12         ## so far off a wall he keeps the end of a long thing he carries
const HAND_OFF_WALL_M := 0.08    ## the hand itself no closer than this when he is right up against it
const GRAZING := 0.25            ## flatter than this along the wall the end may come closer
const WALL_BEHIND_M := 0.4       ## and he looks for the wall from this far behind his hand, m
const ARM_M := 0.505             ## shoulder to wrist, all but straight
## No joint turns further than this from one tick to the next; what is left comes later. A swing is free.
var max_turn := deg_to_rad(42.0)
const ARM_BLEND := 9             ## the arms have further to go than the legs, and take at least this long, ticks
const TURN_UP := 0.25            ## outside a swing a joint gets up speed no faster than this, radians a tick each tick
const TURN_DOWN := Vector2(0.65, 0.09)   ## and slows down on the way there: this share of what is left and this much more

# the thing in the hands
var prop: Prop
var spare: Prop                  ## and in the other hand, when it has one of its own
var pick_from := Transform3D.IDENTITY   ## where the thing was when it was grabbed (world)
var pick := 1.0                  ## 0 where it lay, 1 in the hands
var reach := 1.0                 ## how far the hands have got to the grips
var strain := Vector3.ZERO       ## how far the hands pull an anchored thing out (world)
var grasp := 1.0                 ## 1: the thing goes where the hands go. 0: the hands go where the thing is
var hoists := false              ## what he has is lifted with both arms, see _hoisted
var aside := 0.0                 ## 1: something one hand is lifting swings out past the chest, its top away from him
var fist_to := Vector3.ZERO       ## where the knuckles land (world)
var fist := 0.0                  ## how far they have got there from where the clip has them, 0..1
var fist_left := false           ## which hand
var spraying := false            ## or getting ready to
var jet_at := Vector3.ZERO        ## what he sprays at (world)
var kick := 0.0                  ## how hard the jet has just kicked back in his hands, 0..1
var hood: Prop                   ## what is down over his head
var carry_as := ""               ## carried so and not the way its grip says
var gaze := Vector3.INF          ## his head turns after this (world)
var walls := 0                   ## the layers his head and chest are kept out of; 0: something else sees to that
var gives_way: Callable          ## told how far the whole of him has to go for that, m (world)
var short := Vector3.ZERO        ## how much too far away an anchored thing is for the arms (world)

var prop_world := Transform3D.IDENTITY  ## where the held thing is this tick
var phase := 0.0

var _count := 0
var _body_bones := PackedInt32Array()
var _upper_bones := PackedInt32Array()
var _finger_bones := PackedInt32Array()
var _hips := 0
var _spine: Array[int] = []
var _chest := 0
var _rot: Array[Quaternion] = []
var _tmp: Array[Quaternion] = []
var _hips_pos := Vector3.ZERO
var _prop_char := Transform3D.IDENTITY
var _prop_valid := false
var _prop_from_hand := false
var _leg_yaw := 0.0
var _out_rot: Array[Quaternion] = []
var _out_hips := Vector3.ZERO
var _out_prop := Transform3D.IDENTITY
var _off_rot: Array[Quaternion] = []
var _off_hips := Vector3.ZERO
var _off_prop := Transform3D.IDENTITY
var _off_left := 0
var _off_total := 1
var _arm_left := 0
var _arm_total := 1
var _want_transition := 0
var _off_prop_on := false
var _prev: Array[Transform3D] = []
var _cur: Array[Transform3D] = []
var _grip_w := [0.0, 0.0]
var _guard_now := 0.0
var _speed_now := 0.0
var _strides := 1.0              ## 0: footwork, 1: the walk


func _ready() -> void:
	var model := MODEL.instantiate()
	add_child(model)
	skeleton = model.find_child("GeneralSkeleton", true, false) as Skeleton3D
	var player := model.find_child("AnimationPlayer", true, false) as AnimationPlayer
	player.active = false
	ClipLibrary.ready(skeleton, player)
	planter = FootPlanter.new(skeleton)
	_count = skeleton.get_bone_count()
	_hips = skeleton.find_bone("Hips")
	_chest = skeleton.find_bone("UpperChest")
	for n: String in ["Spine", "Chest", "UpperChest"]:
		_spine.append(skeleton.find_bone(n))
	for i in _count:
		var n := skeleton.get_bone_name(i)
		if n.contains("Thumb") or n.contains("Index") or n.contains("Middle") or n.contains("Ring") or n.contains("Little"):
			_finger_bones.append(i)
		elif n != "Root":
			_body_bones.append(i)
		if n in UPPER:
			_upper_bones.append(i)
		var q := skeleton.get_bone_rest(i).basis.get_rotation_quaternion()
		_rot.append(q)
		_tmp.append(q)
		_out_rot.append(q)
		_off_rot.append(Quaternion.IDENTITY)
		_arm_free.append(false)
		_turned.append(0.0)
		_prev.append(skeleton.get_bone_pose(i))
		_cur.append(skeleton.get_bone_pose(i))
	evaluate(1.0 / 60.0)
	snap()


## Same mannequin, other colours. What he wears keeps its own but for `clothes` of the way to `to`, and what glows is let alone.
func tint(main: Color, joints: Color, to := Color.BLACK, clothes := 0.0) -> void:
	for n in find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		if mi.has_meta(&"torn"):
			continue                    # the wires out of him are bright when he is out too
		var worn := not mi.owner
		for i in mi.get_surface_override_material_count():
			var plain := (mi.mesh.surface_get_material(i) if worn else mi.get_active_material(i)) as BaseMaterial3D
			if plain.shading_mode == BaseMaterial3D.SHADING_MODE_UNSHADED:
				continue
			var c := plain.albedo_color.lerp(to, clothes) if worn else joints if plain.resource_name.contains("Joint") else main
			if not _dyed.has(c):
				_dyed[c] = plain.duplicate()
				(_dyed[c] as BaseMaterial3D).albedo_color = c
			mi.set_surface_override_material(i, _dyed[c])

static var _dyed := {}

static func clear() -> void:
	_dyed.clear()


## The next evaluated pose is a different motion: blend into it over `ticks`.
func transition(ticks := 6) -> void:
	_want_transition = maxi(_want_transition, ticks)


## Forget the previous pose (teleport, new round).
func snap() -> void:
	planter.reset()
	_off_left = 0
	_arm_left = 0
	_turned.fill(0.0)
	_want_transition = 0
	var was := max_turn
	max_turn = TAU
	evaluate(1.0 / 60.0)
	max_turn = was
	for i in _count:
		_prev[i] = _cur[i]


func play(clip: String, time := 0.0, upper := false, blend := 4) -> void:
	action = clip
	action_time = time
	action_upper = upper
	transition(blend)


func stop_action(blend := 7) -> void:
	if action != "":
		action = ""
		transition(blend)


## Out of a run and to a halt: a foot goes out ahead, the hips sink behind it and the body follows it to rest. The foot
## that was on its way forward takes it.
func pull_up(how_hard: float) -> void:
	brake = how_hard
	_brake_time = 0.0
	_brake_left = fposmod(phase - 0.06, 1.0) >= 0.5
	transition(BRAKE_TICKS)
	planter.step_out(_brake_left, BRAKE_TICKS)


## Off into a dive: the foot that was on its way forward goes down under him, the hips sink over it and it drives them on.
func push_off(ticks: int) -> void:
	push_left = running < 0.01 or fposmod(phase - 0.06, 1.0) >= 0.5
	play("dive_off", 0.0, false, ticks)


func evaluate(delta: float) -> void:
	if frozen:
		for i in _count:
			_prev[i] = _cur[i]
		show_tick()
		_on_before = _on
		return
	if _feet_were_on and not planter.enabled:
		# the legs leave from where the floor had put them
		for i in _body_bones:
			if not _upper_bones.has(i):
				_out_rot[i] = _cur[i].basis.get_rotation_quaternion()
		_out_hips = _cur[_hips].origin
		transition(5)
	_feet_were_on = planter.enabled
	if hoists and (prop == null or pick >= 1.0):
		hoists = false
		if prop:
			prop.carry_on(0.0)
	_locomotion(delta)
	_prop_valid = false
	_prop_from_hand = false
	_flails = false
	if prop != null:
		_carry(delta)
	if action != "":
		_apply_action()
	_torso_extras()
	if recoil:
		_knock_about()
	_blend_out()
	for i in _count:
		skeleton.set_bone_pose_rotation(i, _rot[i])
	skeleton.set_bone_pose_position(_hips, _hips_pos)
	if walls != 0:
		_keep_out()
	var steps := _strides < 0.5
	planter.apply(skeleton, global_transform, velocity.length() > 0.3 and not steps, action != "" and not action_upper, until_contact,
		velocity * LEAD_S if steps and (action == "" or action_upper) else ahead)
	_hands(delta)
	_hold_hood()
	_punch()
	for i in (5 if action.begins_with("spray") or action.begins_with("aim_") or grasp > 0.0 and pick < 1.0 else 2):           # a hand moved over to its grip may turn too far again
		_limit_turning()
		_follow_hands(maxf(grasp, minf(i, 1.0)) if pick > 0.0 else grasp)    # what is still out of their reach comes the last bit to them
	for i in _count:
		_prev[i] = _cur[i]
		_cur[i] = skeleton.get_bone_pose(i)
		_turned[i] = _prev[i].basis.get_rotation_quaternion().angle_to(_cur[i].basis.get_rotation_quaternion())
	_note_hands()
	_fingers = _fingers_now
	_fingers_now = {}


const TRUNK := {"Head": Vector4(0.0, 0.14, 0.02, 0.15), "UpperChest": Vector4(0.0, 0.0, 0.0, 0.16)}   ## the middle of it from its joint, and how big round it is, m

## His legs stop at a wall, but the rest of him leans, falls and is knocked on over them. By so much as that is in the wall the
## whole of him gives way, before the feet are put down: they stay where they stand.
func _keep_out() -> void:
	for again in 2:                # a corner has two walls
		for n: String in TRUNK:
			var t: Vector4 = TRUNK[n]
			var at := global_transform * skeleton.get_bone_global_pose(skeleton.find_bone(n)) * Vector3(t.x, t.y, t.z)
			var from := Vector3(global_position.x, at.y, global_position.z)
			var on := at - from
			if on.length() < 0.01:
				continue
			var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(from, at + on.normalized() * t.w, walls))
			var out := (hit["normal"] as Vector3).slide(Vector3.UP).normalized() if not hit.is_empty() else Vector3.ZERO
			if out != Vector3.ZERO:
				gives_way.call(out * maxf(t.w - out.dot(at - hit["position"]), 0.0))


func _limit_turning() -> void:
	# on the way to a thing the arms are eased already, and winding up with one they must not trail: it would go through him
	var on_time := prop != null and (grasp < 1.0 or until_contact > 0 or spraying)
	# legs that stand on the floor are left alone, or the feet would slide
	for i in (_upper_bones if planter.enabled else _body_bones):
		var was := _cur[i].basis.get_rotation_quaternion()
		var now := skeleton.get_bone_pose_rotation(i)
		var a := was.angle_to(now)
		var most := max_turn
		if most < PI and not on_time:
			most = minf(minf(most, _turned[i] + TURN_UP), a * TURN_DOWN.x + TURN_DOWN.y)
		if a > most:
			skeleton.set_bone_pose_rotation(i, was.slerp(now, most / a))
	if planter.enabled:
		for n in planter.feet.size():
			var f := planter.feet[n]
			var most := KICKING_LEG_TURN if n == planter.kicker else MAX_LEG_TURN * (1.1 if f.planted else 1.0)
			for i: int in [f.upper, f.lower, f.ankle]:
				var was := _cur[i].basis.get_rotation_quaternion()
				var now := skeleton.get_bone_pose_rotation(i)
				var a := was.angle_to(now)
				if a > most:
					skeleton.set_bone_pose_rotation(i, was.slerp(now, most / a))


func _process(_delta: float) -> void:
	if physical or not is_inside_tree():
		return
	draw_pose(Engine.get_physics_interpolation_fraction())


## The pose of this tick, not one on the way to it.
func show_tick() -> void:
	for i in _count:
		skeleton.set_bone_pose_rotation(i, _cur[i].basis.get_rotation_quaternion())
	skeleton.set_bone_pose_position(_hips, _cur[_hips].origin)


## The pose as it is drawn, `f` of the way from the previous tick to this one.
func draw_pose(f: float) -> void:
	for i in _body_bones:
		skeleton.set_bone_pose_rotation(i, _prev[i].basis.get_rotation_quaternion().slerp(_cur[i].basis.get_rotation_quaternion(), f))
	skeleton.set_bone_pose_position(_hips, _prev[_hips].origin.lerp(_cur[_hips].origin, f))
	if prop == null or prop != _on_prop or _on.is_empty() or _on.size() != _on_before.size():
		return
	# between ticks an arm turns in an arc and the thing is drawn along the chord: the hands stay on the thing
	var to_body := get_global_transform_interpolated().affine_inverse() * prop.get_global_transform_interpolated()
	for left: bool in _on:
		if not _on_before.has(left):
			continue
		var side := "Left" if left else "Right"
		var upper := skeleton.find_bone(side + "UpperArm")
		var lower := skeleton.find_bone(side + "LowerArm")
		var wrist := to_body * (_on_before[left] as Transform3D).interpolate_with(_on[left], f)
		LimbIK.solve(skeleton, upper, lower, _hand(left), wrist.origin, _elbow_way(upper, lower, _hand(left), wrist.origin), wrist.basis.orthonormalized())


var _on := {}            ## left? -> where that hand sits on the thing (thing space), while it does
var _on_before := {}
var _on_prop: Prop

func _note_hands() -> void:
	_on_before = _on
	_on = {}
	if prop != _on_prop:
		_on_before = {}
	_on_prop = prop
	if prop == null or grasp < 1.0:
		return
	var from := prop_world.affine_inverse()
	_on[main_left] = from * hand_world(main_left)
	if prop.def.grip != Defs.Grip.ONE_HAND and not _prop_from_hand and _apart <= 0.0:
		_on[not main_left] = from * hand_world(not main_left)


## World transform of a bone in the pose of this tick.
func bone_world(bone: StringName) -> Transform3D:
	return global_transform * skeleton.get_bone_global_pose(skeleton.find_bone(bone))


func hand_world(left: bool) -> Transform3D:
	return bone_world(&"LeftHand" if left else &"RightHand")


# --- sources ---------------------------------------------------------------------------------------------------------

func _locomotion(delta: float) -> void:
	var local := global_basis.inverse() * velocity
	local.y = 0.0
	var speed := local.length()
	_speed_now = lerpf(_speed_now, speed, 0.45)
	_guard_now = move_toward(_guard_now, guard, 0.12)
	var idle := ClipLibrary.get_clip("Idle")
	phase = fposmod(phase, 1.0)
	_idle_t += delta
	for b in _spine:                 # the clip does not have all of them, and what is put on top must not pile up
		_rot[b] = Quaternion.IDENTITY
	_hips_pos = idle.sample(_idle_t, _rot, _body_bones)
	if _guard_now > 0.01:
		var gp := ClipLibrary.get_clip("Punch_Enter").sample(0.85, _tmp, _body_bones)
		gp.y += sin(_idle_t * 5.0) * 0.008
		_mix(_body_bones, _guard_now)
		_hips_pos = _hips_pos.lerp(gp, _guard_now)
	_strides = move_toward(_strides, 0.0 if footwork and speed < SHUFFLE else 1.0, 0.12)
	var want_yaw := 0.0
	var back := false
	if speed > 0.25:
		want_yaw = atan2(local.x, local.z)
		back = absf(want_yaw) > (BACKWARDS.x if _backs else BACKWARDS.y)
		if back:
			want_yaw = wrapf(want_yaw + PI, -PI, PI)
	if brake > 0.0:
		_brake_time += delta
		if _brake_time >= BRAKE_OUT.y or speed > _speed_was + 0.1 or action != "" and not action_upper:
			brake = 0.0
			transition(5)
	else:
		# always round by the front: straight across, his hips would turn through his own back
		_leg_yaw += clampf((want_yaw - _leg_yaw) * 0.3, -HIPS_ROUND, HIPS_ROUND)
	_backs = back
	var walks := action == "" or action_upper
	if speed > 0.25 and _speed_was <= 0.25 and brake <= 0.0 and walks and crouch <= 0.0:
		_set_off(want_yaw)
	elif speed <= 0.25 and _speed_was > 0.25 and brake <= 0.0 and not footwork and walks:
		# the stride he was in ends here, and he comes to stand out of it
		_speed_now = 0.0
		_leg_yaw = 0.0
		transition(8)
	_speed_was = speed
	if brake > 0.0:
		var bp := ClipLibrary.get_clip("brake", not _brake_left).sample(_brake_time, _tmp, _body_bones)
		_stride_pose(bp, brake * (1.0 - smoothstep(BRAKE_OUT.x, BRAKE_OUT.y, _brake_time)))
		phase = 0.0
	elif _speed_now > 0.08 and _strides > 0.0:
		var run := clampf((speed - 1.6) / 2.6, 0.0, 1.0)
		var cadence := lerpf(0.95, 1.48, run) * (SHORT_STEPS if _loaded() else 1.0)
		var stride := maxf(speed / cadence, WALK_STRIDE)
		running = move_toward(running, clampf((stride - WALK_STRIDE) / (RUN_STRIDE - WALK_STRIDE), 0.0, 1.0) * (1.0 if runs else 0.33) * (UNDER_LOAD if _loaded() else 1.0), 0.15)
		phase = fposmod(phase + speed / stride * delta * (-1.0 if back else 1.0), 1.0)
		var walk := ClipLibrary.get_clip("Walk")
		var w := clampf(_speed_now / 0.9, 0.0, 1.0) * _strides
		var wp := walk.sample(phase * walk.length, _tmp, _body_bones)
		var arms := _tmp.duplicate()
		if running > 0.01:
			var jc := ClipLibrary.get_clip("Run")
			var jp := jc.sample(phase * jc.length, _tmp2(), _body_bones)
			for i in _body_bones:
				_tmp[i] = (arms[i] as Quaternion).slerp(_second[i], running)
			wp = wp.lerp(jp, running)
		_stride_pose(wp, w)
	else:
		phase = 0.0
		running = 0.0
	var fingers := ClipLibrary.fist if (prop != null and prop.def.grip != Defs.Grip.PUSH or prop == null and _guard_now > 0.5) else ClipLibrary.open_hand
	for i in _finger_bones:
		_rot[i] = _rot[i].slerp(fingers[i], 0.3)


const BACKWARDS := Vector2(1.4, 1.83)    ## he goes backwards until it is less than this from ahead of him, and from when it is more, radians
const HIPS_ROUND := 0.21                 ## his hips turn after the way he goes no faster than this, radians a tick
var _backs := false

## Off from where he stands: the foot that is behind leaves the floor, whichever it is, and the other one has him.
func _set_off(way: float) -> void:
	var on := global_basis * Vector3(sin(way), 0.0, cos(way))
	_speed_now = 1.0            # in the stride at once, and the blend takes him there: with both on their way it would go too fast in between
	_leg_yaw = way
	phase = 0.0 if (planter.feet[0].ball_world - planter.feet[1].ball_world).dot(on) >= 0.0 else 0.5
	transition(6)


## The pose in _tmp over the one he stands in, the legs turned the way he goes and the chest the way he looks.
func _stride_pose(hips_at: Vector3, w: float) -> void:
	var keep := _guard_now * 0.75
	for i in _body_bones:
		_rot[i] = _rot[i].slerp(_tmp[i], w * (1.0 - keep) if _upper_bones.has(i) else w)
	_hips_pos = _hips_pos.lerp(hips_at, w)
	var turn := Quaternion(Vector3.UP, _leg_yaw * w)
	_rot[_hips] = turn * _rot[_hips]
	_hips_pos = turn * Vector3(_hips_pos.x, 0.0, _hips_pos.z) + Vector3.UP * _hips_pos.y
	var undo := Quaternion(Vector3.UP, -_leg_yaw * w / 3.0)
	for b in _spine:
		_rot[b] = undo * _rot[b]

var _idle_t := 0.0
var running := 0.0              ## 0: the walk, 1: the run
var _brake_time := 0.0
var _brake_left := false
var _speed_was := 0.0
var _second: Array[Quaternion] = []

func _tmp2() -> Array[Quaternion]:
	if _second.is_empty():
		_second = _tmp.duplicate()
	return _second


func _mix(bones: PackedInt32Array, w: float) -> void:
	for i in bones:
		_rot[i] = _rot[i].slerp(_tmp[i], w)


const TIRES_S := 1.65            ## "carry_body" goes over on the other foot after so long, s
const TIRED_S := 0.6             ## and so far into that a blow has him, s
const MAN_LOW := 0.1            ## a man hangs so much lower on his arms than the clip has him, m
var _bears := 0.0                ## how far into "carry_body" he is, s

func _carry(delta: float) -> void:
	var clip := ClipLibrary.get_clip(_carried_as(), main_left)
	var man := prop is HeldBody
	_bears = fmod(_bears + delta, clip.length) if man and pick >= 1.0 and action == "" else 0.0
	var hp := clip.sample(_bears, _tmp, _body_bones)
	var trunk := lerpf(0.35, 0.8, running)       # running he leans less, or he would put his head in what he carries
	if prop.is_heavy():
		# the whole trunk holds against it: hips under the load, back away from it
		trunk = lerpf(trunk, 1.0, pick)
		_hips_pos += (hp - (PoseLib.REST["hips"] as Vector3)) * pick
	if man:
		# with a man he also stands as the clip has him, unless he goes somewhere
		var stands := pick * (1.0 - clampf(_speed_now / 0.9, 0.0, 1.0))
		_hips_pos = _hips_pos.lerp(hp, stands)
		for i in _body_bones:
			if not _upper_bones.has(i):
				_rot[i] = _rot[i].slerp(_tmp[i], stands)
	for i in _upper_bones:
		_rot[i] = _rot[i].slerp(_tmp[i], trunk if i in _spine else 0.92)
	_prop_char = clip.prop(_bears)
	_prop_char.origin.y += _hips_pos.y - (hp.y + MAN_LOW if man else 0.8)
	if _overhead():
		_sway_with_it()
	if prop.def.held_as:
		_tip_it_clear()
	elif prop.def.grip == Defs.Grip.LONG:
		_clear_the_wall()
	_prop_valid = true
	_prop_chest_bound = 0.0

var _prop_chest_bound := 0.0

const SHORT_STEPS := 1.4         ## with something over his head or a man in his hands he takes so many more of them to get as far
const UNDER_LOAD := 0.6          ## and is never quite off the floor
const SWAY := Vector3(0.028, 0.035, 0.17)   ## how far it is thrown by each m/s he gains, and how it swings back and dies out, a tick
const SWAY_MAX := 0.42           ## radians
const STEP_ROLL := 0.11          ## and from side to side with each step at a run
const UNDER_IT := 0.45           ## so much of that the trunk gives after with
var _sway := Vector2.ZERO        ## how far it leans and which way (world, x and z), radians
var _sway_v := Vector2.ZERO
var _velocity_was := Vector3.ZERO

func _loaded() -> bool:
	return prop is HeldBody or _overhead()


func _overhead() -> bool:
	return prop != null and _carried_as() == "carry_overhead"


func _carried_as() -> String:
	return "carry_body" if prop is HeldBody else carry_as if carry_as != "" else "carry_" + prop.def.held_as if prop.def.held_as else CARRY[prop.def.grip] as String


## High up on two arms it stays behind when he sets off or turns, and swings on when he stops.
func _sway_with_it() -> void:
	var gained := velocity - _velocity_was
	_velocity_was = velocity
	_sway_v = _sway_v * (1.0 - SWAY.z) - Vector2(gained.x, gained.z) * SWAY.x - _sway * SWAY.y
	_sway = (_sway + _sway_v).limit_length(SWAY_MAX)
	var way := global_basis.inverse() * Vector3(_sway.x, 0.0, _sway.y)
	way.x += sin(phase * TAU) * STEP_ROLL * running
	var tilt := Vector3.UP.cross(way)
	if tilt.length_squared() < 1e-6:
		return
	var q := Quaternion(tilt.normalized(), tilt.length())
	_prop_char = Transform3D(Basis(q) * _prop_char.basis, _prop_char.origin + way * 0.35)
	for b in _spine:
		_rot[b] = Quaternion(tilt.normalized(), tilt.length() * UNDER_IT / 3.0) * _rot[b]

## With a wall ahead he carries a long thing steeper, as steep as it takes to keep the far end off it.
func _clear_the_wall() -> void:
	var turn := global_basis.orthonormalized()
	var tip := turn * _prop_char.basis.y
	var flat := tip.slide(Vector3.UP)
	if flat.length() < 0.01:
		return
	var way := flat.normalized()
	var far := prop.beyond_grip(main_left)
	var at := global_transform * _prop_char.origin
	var space := get_world_3d().direct_space_state
	# turning in a corner the hand itself would be in the wall
	var met := space.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(global_position.x, at.y, global_position.z), at, Layers.WORLD))
	if met:
		var off: Vector3 = met["normal"] * (HAND_OFF_WALL_M - (at - (met["position"] as Vector3)).dot(met["normal"]))
		at += off
		_prop_char.origin += turn.inverse() * off
	var from := at - way * WALL_BEHIND_M       # from inside a wall nothing is hit
	var q := PhysicsRayQueryParameters3D.create(from, at + way * (far + OFF_WALL_M / GRAZING), Layers.WORLD)
	var hit := space.intersect_ray(q)
	if hit.is_empty():
		return
	var gap := from.distance_to(hit["position"]) - WALL_BEHIND_M
	var across := maxf(-way.dot(hit["normal"]), GRAZING)       # 1 straight at the wall, 0 along it
	_prop_char.origin += turn.inverse() * hit["normal"] * maxf(HAND_OFF_WALL_M - gap * across, 0.0)
	var out := maxf(gap - OFF_WALL_M / across, 0.0) / far
	if out < flat.length():
		var steep := way * out + Vector3.UP * sqrt(1.0 - out * out)
		_prop_char.basis = turn.inverse() * Basis(Quaternion(tip, steep)) * turn * _prop_char.basis

const TIPS: Array[float] = [0.0, 0.3, -0.3, 0.6, -0.6, 0.85, -0.85]   ## radians
const TIP_SPEED := 0.09          ## radians a tick
const TIP_ROOM := Vector2(0.03, 0.09)   ## so much room it needs as he has it, and to go over to another, m
const TIPPED_OUT := Vector3(0.0, 0.14, 0.06)   ## and all the way up he has it so much further from his legs, m
var _tipped := 0.0               ## which end of a bar he carries across him is up, and how far, radians
var _tips_to := 0.0

## What sticks out to both sides of him he tips up on the side where there is something in the way, no more than it takes. When
## that does not help he holds it level, and stays away from there (see Player._crowded).
func _tip_it_clear() -> void:
	var want := 0.0
	for a in TIPS:
		if _is_clear(_tipped_by(a), TIP_ROOM.x if a == _tips_to else TIP_ROOM.y):
			want = a
			break
	_tips_to = want
	_tipped = move_toward(_tipped, want, TIP_SPEED)
	_prop_char = _tipped_by(_tipped)


func _tipped_by(a: float) -> Transform3D:
	var mid := _prop_char * prop.grip_a(main_left).affine_inverse() * ((prop.grip_a(main_left).origin + prop.grip_b(main_left).origin) * 0.5)
	var turn := Basis(_prop_char.basis.y.cross(Vector3.UP).normalized(), a)
	return Transform3D(turn * _prop_char.basis, mid + turn * (_prop_char.origin - mid) + TIPPED_OUT * absf(a / TIPS[-1]))


func _is_clear(at: Transform3D, room: float) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	q.collision_mask = Layers.WORLD | Layers.CASE
	q.margin = room
	for c in prop.shapes:
		q.shape = c.shape
		q.transform = global_transform * at * prop.grip_a(main_left).affine_inverse() * c.transform
		if not get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty():
			return false
	return true

const ROLL_TIP := Vector3(0.7, 0.6, 0.4)    ## the far end of what one hand has while he rolls: out from him, clear of his knees
const FLAILS: Array[String] = ["slipping", "tripping"]
const FLUNG := 0.5               ## what he has in both hands goes so far ahead of his knees when he stumbles bent double, m
const EMPTY := Vector2(3.0, 15.0)   ## from here to here after the thing is gone the arms come out of the clip that had it, ticks
const EMPTY_AFTER_HIM := Vector2(9.0, 24.0)   ## after a man they go on longer
var _flails := false             ## he has let go with the other hand, and what is in the first one goes where that arm is flung
var _apart := 0.0                ## 1: the other hand is off the thing, 0: it is back on it
var _empty := 0                  ## ticks the clip has gone on without the thing it was made with

func _apply_action() -> void:
	var clip := ClipLibrary.get_clip(action, not push_left if action == "dive_off" else main_left)
	var hp := clip.sample(action_time, _tmp, _body_bones)
	_empty = _empty + 1 if prop == null and clip.has_prop() else 0
	if _empty > 0:
		var after := EMPTY_AFTER_HIM if action == "throw_body" else EMPTY
		var w := smoothstep(after.x, after.y, _empty)
		for i in _upper_bones:
			if not i in _spine and not skeleton.get_bone_name(i) in ["Neck", "Head"]:
				_tmp[i] = _tmp[i].slerp(_rot[i], w)
	if action_upper:
		for i in _upper_bones:
			_rot[i] = _tmp[i]
		if clip.has_prop():
			# what he does with the thing goes by how his trunk is held, however the legs under it have the hips
			var hips := Quaternion.IDENTITY.slerp(_rot[_hips].inverse() * _tmp[_hips], 1.0 / 3.0)
			for b in _spine:
				_rot[b] = hips * _rot[b]
	else:
		for i in _body_bones:
			_rot[i] = _tmp[i]
		_hips_pos = hp
	if prop != null:
		if clip.has_prop():
			_prop_char = clip.prop(action_time)
			_prop_valid = true
		elif action in FLAILS and prop.def.grip in [Defs.Grip.ONE_HAND, Defs.Grip.LONG]:
			_prop_from_hand = true
			_flails = true
			_apart = 1.0
		elif action in ["dive_off", "Roll", "Death01", "slipping", "tripping", "shocked"]:
			# the thing follows the chest
			var carry := ClipLibrary.get_clip(_carried_as(), main_left).prop(0.0)
			for i in _body_bones:
				skeleton.set_bone_pose_rotation(i, _rot[i])
			skeleton.set_bone_pose_position(_hips, _hips_pos)
			var chest := skeleton.get_bone_global_pose(_chest)
			_prop_char = chest * Transform3D(Basis.IDENTITY, Vector3(0.0, -1.3, 0.0)) * carry
			_prop_char.origin.y = maxf(_prop_char.origin.y, 0.35)
			if action in FLAILS:
				_prop_char.origin.z += FLUNG * maxf(-chest.basis.orthonormalized().z.y, 0.0)
			if prop.def.grip == Defs.Grip.ONE_HAND and action in ["dive_off", "Roll"]:
				_prop_char.basis = chest.basis.orthonormalized() * Basis(Quaternion(Vector3.UP, (ROLL_TIP * Vector3(1.0 if main_left else -1.0, 1.0, 1.0)).normalized()))
		elif prop.def.grip != Defs.Grip.PUSH and not hoists:       # what is pushed stands where it stands, and what he bends down to has not come up to him
			_prop_from_hand = true


func _torso_extras() -> void:
	if crouch > 0.001:
		_hips_pos.y = maxf(_hips_pos.y - crouch, 0.42)
		# back over the heels, but in under something heavy that is to be lifted
		if hoists and pick < 1.0:
			_hips_pos.z -= crouch * HIPS_BACK
		elif prop == null or pick >= 1.0 or not prop.is_heavy():
			_hips_pos.z -= crouch * 0.25
	if stoop > 0.0:
		var tip := Quaternion(Vector3.RIGHT, deg_to_rad(stoop))
		var stay := (tip * _rot[_hips]).inverse() * _rot[_hips]
		_rot[_hips] = tip * _rot[_hips]
		for f in planter.feet:
			_rot[f.upper] = stay * _rot[f.upper]
	var bent := lean + Vector2(_hangs(), 0.0)
	if bent != Vector2.ZERO:
		var q := Quaternion(Vector3.UP, deg_to_rad(bent.y) / 3.0) * Quaternion(Vector3.RIGHT, deg_to_rad(bent.x) / 3.0)
		for b in _spine:
			_rot[b] = q * _rot[b]
	if hoists and pick < 1.0:
		var chin := Quaternion(Vector3.RIGHT, deg_to_rad(stoop + lean.x) * -CHIN_UP * 0.5)
		for n: String in ["Neck", "Head"]:
			_rot[skeleton.find_bone(n)] = chin * _rot[skeleton.find_bone(n)]
	_look_after()


const HANGS_DEG := 20.0          ## and he stands bent over so much when he is all but done for
const PANTS := Vector2(5.0, 0.075)     ## his chest goes up and down by so many degrees, and so fast, radians a tick
var _hung := 0.0

## Worn out he stands bent and gasps for air; as soon as he does something he pulls himself together.
func _hangs() -> float:
	_hung = move_toward(_hung, spent if (action == "" or action_upper) and prop == null else 0.0, 0.08)
	return _hung * (HANGS_DEG + PANTS.x * sin(Engine.get_physics_frames() * PANTS.y))


const LOOK_MAX := Vector2(75.0, 55.0)   ## round and down, degrees
var _looks := 0.0
var _look := Quaternion.IDENTITY

## However his back is bent, his face is turned to it.
func _look_after() -> void:
	_looks = move_toward(_looks, 1.0 if gaze.is_finite() else 0.0, 0.1)
	if _looks == 0.0:
		return
	if gaze.is_finite():
		var to := global_basis.inverse() * (gaze - global_position - Vector3.UP * 1.6)
		var round := clampf(rad_to_deg(atan2(to.x, to.z)), -LOOK_MAX.x, LOOK_MAX.x)
		var down := clampf(rad_to_deg(atan2(-to.y, Vector2(to.x, to.z).length())), -LOOK_MAX.y * 0.5, LOOK_MAX.y)
		_look = Quaternion(Vector3.UP, deg_to_rad(round)) * Quaternion(Vector3.RIGHT, deg_to_rad(down))
	var chest := _rot[_hips]
	for b in _spine:
		chest *= _rot[b]
	var neck := skeleton.find_bone("Neck")
	var head := skeleton.find_bone("Head")
	var way := (_rot[neck] * _rot[head]).slerp(chest.inverse() * _look, smoothstep(0.0, 1.0, _looks))
	_rot[neck] = Quaternion.IDENTITY.slerp(way, 0.5)
	_rot[head] = _rot[neck].inverse() * way


## Over the whole pose, before it is blended: what he does next leaves from where the blow has him.
func _knock_about() -> void:
	for i in _body_bones:
		skeleton.set_bone_pose_rotation(i, _rot[i])
	skeleton.set_bone_pose_position(_hips, _hips_pos)
	var was := skeleton.get_bone_global_pose(_chest)
	recoil.bend(skeleton, global_basis, planter)
	for i in _body_bones:
		_rot[i] = skeleton.get_bone_pose_rotation(i)
	_hips_pos = skeleton.get_bone_pose_position(_hips)
	# what he holds goes with the chest
	_prop_char = recoil.tips(skeleton.get_bone_global_pose(_chest) * was.affine_inverse() * _prop_char, global_basis)


## The man on his arms was struck: his strength is all but gone from them, and soon he has to heave him up again.
func bears_the_worse() -> void:
	_bears = TIRED_S + TIRES_S * (roundi(_bears / TIRES_S) % 2)
	transition(8)


const HIPS_BLEND := 0.3          ## radians a tick, where the blend goes fastest
const MOST_BLEND := 12
const WOUND := 4                 ## so long before it lands, ticks

## Inertial blending: remember how far the last pose was from the new motion, and let that difference fade.
func _blend_out() -> void:
	if _want_transition > 0:
		# an arm that is free leaves from where its hand was, on a thing or on him, not from the pose under that
		for i in _count:
			var n := skeleton.get_bone_name(i)
			var on_thing := prop != null and (prop.def.grip != Defs.Grip.ONE_HAND or n.begins_with("Left") == main_left)
			_arm_free[i] = (n.contains("Arm") or n.contains("Hand")) and (not on_thing or _prop_from_hand)
			if _arm_free[i]:
				_out_rot[i] = _cur[i].basis.get_rotation_quaternion()
		for i in _count:
			_off_rot[i] = (_out_rot[i] * _rot[i].inverse()).normalized()
		_off_hips = _out_hips - _hips_pos
		_off_prop_on = _prop_valid and _had_prop
		if _off_prop_on:
			_off_prop.origin = _out_prop.origin - _prop_char.origin
			_off_prop.basis = Basis((_out_prop.basis.get_rotation_quaternion() * _prop_char.basis.get_rotation_quaternion().inverse()).normalized())
		# the further round his hips have to go the longer he is about it, but he is there before the blow comes round
		var round := Quaternion.IDENTITY.angle_to(_off_rot[_hips])
		var ticks := maxi(_want_transition, mini(ceili(round * 1.5 / HIPS_BLEND), until_contact - WOUND if until_contact > 0 else MOST_BLEND))
		_off_left = ticks
		_off_total = ticks
		_arm_left = maxi(_want_transition, ARM_BLEND)
		_arm_total = _arm_left
		_want_transition = 0
	if _off_left > 0:
		var x := _off_left / float(_off_total + 1)
		var w := x * x * (3.0 - 2.0 * x)
		for i in _count:
			if not _arm_free[i]:
				_rot[i] = (Quaternion.IDENTITY.slerp(_off_rot[i], w) * _rot[i]).normalized()
		_hips_pos += _off_hips * w
		if _off_prop_on and _prop_valid:
			_prop_char.origin += _off_prop.origin * w
			_prop_char.basis = Basis(Quaternion.IDENTITY.slerp(_off_prop.basis.get_rotation_quaternion(), w)) * _prop_char.basis
		_off_left -= 1
	if _arm_left > 0:
		var x := _arm_left / float(_arm_total + 1)
		var w := x * x * (3.0 - 2.0 * x)
		for i in _count:
			if _arm_free[i]:
				_rot[i] = (Quaternion.IDENTITY.slerp(_off_rot[i], w) * _rot[i]).normalized()
		_arm_left -= 1
	for i in _count:
		_out_rot[i] = _rot[i]
	_out_hips = _hips_pos
	_had_prop = prop != null and _prop_valid

var _had_prop := false
var _arm_free: Array[bool] = []
var _turned := PackedFloat32Array()   ## how far each joint turned this tick, radians
var _feet_were_on := true


# --- hands -----------------------------------------------------------------------------------------------------------

func _hands(_delta: float) -> void:
	_nozzle_on = move_toward(_nozzle_on, 1.0 if spraying else 0.0, 1.0 / NOZZLE_TICKS)
	if spare:
		_free_hand(not main_left)
	if prop == null:
		return
	var grip := prop.def.grip
	var left := main_left
	if prop.hose:
		prop.hose.step(spraying)
	_apart = move_toward(_apart, 0.0, 1.0 / ARM_BLEND) if not _flails else 1.0
	var two := grip != Defs.Grip.ONE_HAND
	if _prop_from_hand:
		if _flails:
			_free_hand(left)
		var h := LimbIK.grip_from_wrist(global_transform * skeleton.get_bone_global_pose(_hand(left)), left)
		prop_world = h * prop.grip_a(left).affine_inverse()
		_out_prop = Transform3D((global_transform.affine_inverse() * h).basis.orthonormalized(), (global_transform.affine_inverse() * h).origin)
		_had_prop = true
		_tips[left] = _out_prop.basis.y
		_place_horn()
		return
	var target := _prop_char
	target.origin += planter.over         # it goes with him
	_out_prop = _prop_char
	_tips[left] = _out_prop.basis.y
	if grip == Defs.Grip.ONE_HAND or grip == Defs.Grip.LONG:
		# the pose gives the hand's place and where the far end points; the wrist finds its own roll
		var main := _free_grip(target.origin, target.basis.y, left)
		if prop.hose:
			# from its lever it hangs straight down, whichever way the arm goes to it
			var palm := (Vector3.DOWN if left else Vector3.UP).cross(main.basis.y).normalized()
			if palm != Vector3.ZERO:      # zero: it hangs straight down already
				main.basis = main.basis.slerp(Basis(main.basis.y.cross(palm), main.basis.y, palm).orthonormalized(), smoothstep(0.0, 2.0, prop.hose.out))
		prop_world = global_transform * main * prop.grip_a(left).affine_inverse()
	else:
		prop_world = global_transform * target * prop.hold_frame().affine_inverse()
	prop_world.basis = prop_world.basis.orthonormalized()
	if hoists and pick < 1.0:
		prop_world = _hoisted(target)
	elif pick < 1.0:
		var s := pick * pick * (3.0 - 2.0 * pick)
		prop_world = _swing_between(pick_from, prop_world, s) if not prop.def.held_as else _up_before_him(prop_world, s)
	if aside > 0.0:
		var out := -1.0 if left else 1.0
		var hold := prop_world * prop.grip_a(left).origin
		var top := global_basis.orthonormalized() * (Basis(Vector3.BACK, ASIDE.x * out * aside) * Basis(Vector3.RIGHT, ASIDE.y * aside)) * global_basis.orthonormalized().inverse()
		prop_world = Transform3D(top * prop_world.basis, hold + top * (prop_world.origin - hold))
		prop_world.origin += global_basis * Vector3(-out * ASIDE.z, 0.0, ASIDE.w) * aside
	prop_world.origin += strain + shift
	if chop != 0.0 and prop.is_heavy():
		# tipped over it would go through his legs: it is lifted and brought straight down in front of him
		prop_world.origin += Vector3.DOWN * chop * SLAM_M + global_basis.z * maxf(chop, 0.0) * 0.1
	elif chop != 0.0:
		# the whole swing tipped about the shoulders: up in the windup, down at the one on the floor
		var at := global_transform * ((skeleton.get_bone_global_pose(skeleton.find_bone("LeftUpperArm")).origin
			+ skeleton.get_bone_global_pose(skeleton.find_bone("RightUpperArm")).origin) * 0.5)
		var q := Basis(global_basis.x.normalized(), chop)
		prop_world = Transform3D(q * prop_world.basis, at + q * (prop_world.origin - at))
	if prop.nozzle and _nozzle_on > 0.0:
		_point_nozzle(prop_world * prop.grip_a(left).origin)
	if reach <= 0.001:
		return
	# while the other hand is out in front with the horn, the thing only hangs from the first one
	short = _pull_in(left, two and _apart <= 0.0 and not (spraying and prop.hose and prop.hose.out > 1.0), grasp * (smoothstep(0.0, 0.2, pick) if hoists else 1.0))
	if grip == Defs.Grip.SHIELD:
		_swing_off_his_legs()
	_place_horn()
	var handle := grip == Defs.Grip.LONG
	_hand_to(left, prop_world * _grip(left, true), handle)
	if two:
		_hand_to(not left, prop_world * _grip(left, false), handle, 1.0 - smoothstep(0.0, 1.0, _apart))


const LEGS: Array[Vector2] = [Vector2(0.15, 0.11), Vector2(0.28, 0.1), Vector2(0.4, 0.1)]   ## so far down the thigh, as big as that, m
const SHINS: Array[Vector2] = [Vector2(0.1, 0.09), Vector2(0.25, 0.08), Vector2(0.4, 0.08)]
const HANGS_BY := 0.8             ## what he has by its edge: his hands are so far up it
const SWINGS := Vector3(0.8, 0.16, 0.05)   ## as far as it goes, and how fast his knees send it out and it falls back, radians a tick
var _swung := 0.0

## What hangs before him from his hands is knocked out at the bottom by his knees, and never has them inside it.
func _swing_off_his_legs() -> void:
	var box := prop.bounds()
	if (prop.grip_a(main_left).origin.y - box.position.y) / box.size.y < HANGS_BY:
		return
	var hands := prop_world * ((prop.grip_a(main_left).origin + prop.grip_b(main_left).origin) * 0.5)
	var at: Array[Vector4] = []
	for f in planter.feet:
		for part: Array in [[f.upper, LEGS], [f.lower, SHINS]]:
			for p: Vector2 in part[1]:
				var on := global_transform * (skeleton.get_bone_global_pose(part[0]) * Vector3(0.0, p.x, 0.0))
				at.append(Vector4(on.x, on.y, on.z, p.y))
	var need := 0.0
	while need < SWINGS.x and at.any(func(p: Vector4) -> bool: return _in_it(box, _swung_out(hands, need), p)):
		need += 0.04
	_swung = move_toward(_swung, need, SWINGS.y if need > _swung else SWINGS.z)
	prop_world = _swung_out(hands, _swung)


func _swung_out(hands: Vector3, a: float) -> Transform3D:
	var q := Basis(global_basis.x.normalized(), -a)
	return Transform3D(q * prop_world.basis, hands + q * (prop_world.origin - hands))


## A ball (its middle and how big) in the thing, or on the far side of it.
func _in_it(box: AABB, where: Transform3D, ball: Vector4) -> bool:
	var p := where.affine_inverse() * Vector3(ball.x, ball.y, ball.z)
	var out := signf((where.basis.inverse() * global_basis.z).z)
	return p.y > box.position.y - ball.w and absf(p.x) < box.size.x * 0.5 + ball.w and p.z * out > -box.size.z * 0.5 - ball.w


const NOZZLE_TICKS := 8.0
var _nozzle_on := 0.0

## What sprays out of itself is turned about the hand that has it until it points at what he sprays.
func _point_nozzle(about: Vector3) -> void:
	var mouth := prop_world * prop.nozzle.transform
	var q := Quaternion.IDENTITY
	for i in 3:      # it moves when he turns it
		var at := about + q * (mouth.origin - about)
		q = Quaternion((q * mouth.basis.y).normalized(), (jet_at - at).normalized()) * q
	var turn := Basis(Quaternion.IDENTITY.slerp(q.normalized(), smoothstep(0.0, 1.0, _nozzle_on)))
	prop_world = Transform3D(turn * prop_world.basis, about + turn * (prop_world.origin - about))


const FREE_TIP := Vector3(0.6, 0.7, 0.4)    ## the far end of what one hand has alone: outwards, up and ahead of his chest
const FREE_TURN := 0.22                     ## and gets round to there no faster than this, radians a tick
var _tips := {}                             ## left? -> where the far end of what that hand has points (character space)

const DRAWN_AT := Vector3(0.46, 1.12, 0.06)   ## while the other hand strikes it is kept out of the way on its own side
const DRAWN_TIP := Vector3(0.75, 0.45, -0.5)  ## with what it has pointing back
var _drawn := 0.0                             ## how far it has got there, 0..1

## The arm goes where the clip has it; what is in the hand is held up and out, clear of him and of the one he strikes with.
func _free_hand(left: bool) -> void:
	var chest := skeleton.get_bone_global_pose(_chest).basis.orthonormalized()
	var side := Vector3(1.0 if left else -1.0, 1.0, 1.0)
	_drawn = move_toward(_drawn, 1.0 if spare and action in ["one_quick", "one_swing"] else 0.0, 1.0 / 7.0)
	var to := (chest * (FREE_TIP * side)).normalized().slerp((DRAWN_TIP * side).normalized(), _drawn)
	if action == "one_double":
		to = _prop_char.basis.y * Vector3(-1.0, 1.0, 1.0)
	var tip: Vector3 = _tips.get(left, Vector3.UP)
	var most := FREE_TURN if action != "one_double" or action_time < 0.2 else PI      # it comes down with the other one
	tip = tip.slerp(to, minf(most / maxf(tip.angle_to(to), 0.001), 1.0)).normalized()
	_tips[left] = tip
	var at := LimbIK.grip_from_wrist(skeleton.get_bone_global_pose(_hand(left)), left).origin.lerp(DRAWN_AT * side, smoothstep(0.0, 1.0, _drawn))
	_hand_to(left, global_transform * Transform3D(Basis(Quaternion(Vector3.UP, tip)), at), true)


## What was in the other hand is the one he strikes with now: it goes on from where it is, and so does the first.
func change_hands(now: Prop, other: Prop) -> void:
	var to_me := global_transform.affine_inverse()
	_tips[main_left] = (to_me * LimbIK.grip_from_wrist(hand_world(main_left), main_left)).basis.y.normalized()
	main_left = not main_left
	var main := (to_me * LimbIK.grip_from_wrist(hand_world(main_left), main_left)).orthonormalized()
	_out_prop = Transform3D(Basis(Quaternion(Vector3.UP, main.basis.y)), main.origin)
	_had_prop = true
	prop = now
	spare = other
	transition(8)


const TUG := Vector3(0.045, 24.0, 1.2)   ## how far up he gets it (m), how far round (degrees), and how long it takes him, s

## What his hands do to the thing over his head, in the space of the head: round and back again, up while he hauls at it.
func tug() -> Transform3D:
	if action != "hooded":
		return Transform3D.IDENTITY
	var x := action_time / TUG.z * TAU
	var q := Basis(Vector3.UP, deg_to_rad(TUG.y) * sin(x))
	return Transform3D(q, Attached.SKULL - q * Attached.SKULL + Vector3.UP * TUG.x * (0.5 - 0.5 * cos(x)))


## A flat hand on either side of it, fingers up and elbows out.
func _hold_hood() -> void:
	if hood == null or action != "hooded":
		return
	var head := skeleton.get_bone_global_pose(skeleton.find_bone("Head")).orthonormalized() * tug()
	var r := hood.bounds().size.x * 0.5
	for left: bool in [true, false]:
		var side := "Left" if left else "Right"
		var out := 1.0 if left else -1.0
		var palm := Vector3(-out, 0.0, 0.0)
		var grip := head * Transform3D(Basis(Vector3.FORWARD.cross(palm), Vector3.FORWARD, palm), Attached.SKULL + Vector3(out * r, 0.03, 0.05))
		var wrist := LimbIK.wrist_from_grip(grip, left)
		LimbIK.solve(skeleton, skeleton.find_bone(side + "UpperArm"), skeleton.find_bone(side + "LowerArm"), _hand(left), wrist.origin, Vector3(out, -0.25, 0.15), wrist.basis)


## The horn in front of the shoulder of the hand that has it, on an all but straight arm, pointed at what he sprays.
func _place_horn() -> void:
	if prop.hose == null:
		return
	var out := -1.0 if main_left else 1.0
	var at := bone_world(&"RightUpperArm" if main_left else &"LeftUpperArm").origin
	if spraying:
		_jet_dir = (jet_at - at).normalized()
	var y := (_jet_dir + Vector3.UP * kick * HORN_JERK.x).normalized()
	var x := y.cross(Vector3.UP).normalized()
	at += y * (HORN.z - kick * HORN_JERK.y) + Vector3.UP * HORN.y + global_basis.x * HORN.x * out
	prop.hose.place(prop_world, Transform3D(Basis(x, y, x.cross(y)), at))

const HORN := Vector3(-0.08, -0.1, 0.42)   ## from the shoulder: outwards, up and ahead, m
const HORN_JERK := Vector2(0.05, 0.14)     ## the kick throws it up (slope) and back (m)
var _jet_dir := Vector3.FORWARD


## A fist lands on him, not on the spot in the air where the clip was filmed.
func _punch() -> void:
	if fist <= 0.0:
		return
	var side := "Left" if fist_left else "Right"
	var upper := skeleton.find_bone(side + "UpperArm")
	var lower := skeleton.find_bone(side + "LowerArm")
	var hand := _hand(fist_left)
	var to := (skeleton.get_bone_global_pose(hand) * KNUCKLES).lerp(global_transform.affine_inverse() * fist_to, fist)
	for i in 3:          # the wrist turns with the forearm, so where the knuckles are is only known afterwards
		var wrist := skeleton.get_bone_global_pose(hand)
		var elbow := skeleton.get_bone_global_pose(lower).origin - skeleton.get_bone_global_pose(upper).origin
		LimbIK.solve(skeleton, upper, lower, hand, wrist.origin + to - wrist * KNUCKLES, elbow + Vector3(0.2 if fist_left else -0.2, 0.3, 0.0))


## Hands on a thing further away than the arms are long: the thing comes closer, the hands do not let go.
## Gives how far it was out of reach.
func _pull_in(left: bool, two: bool, amount: float) -> Vector3:
	var was := prop_world.origin
	for i in 3:
		for main: bool in ([true, false] if two else [true]):
			var hand_left := left if main else not left
			var side := "Left" if hand_left else "Right"
			var grip := global_transform.affine_inverse() * prop_world * _grip(left, main)
			if prop.def.grip == Defs.Grip.LONG:
				grip = _free_grip(grip.origin, grip.basis.y, hand_left)
			var from := skeleton.get_bone_global_pose(skeleton.find_bone(side + "UpperArm")).origin
			var to := LimbIK.wrist_from_grip(grip.orthonormalized(), hand_left).origin - from
			var over := to.length() - ARM_M
			if over > 0.0:
				prop_world.origin -= global_basis * (to.normalized() * minf(over, 0.12))
	var over_all := was - prop_world.origin
	prop_world.origin = was - over_all * amount
	return over_all


## The arms are where they got to this tick; the thing is where the hands are, not where it would like to be.
func _follow_hands(by: float) -> void:
	if prop == null or grasp <= 0.0 or reach < 1.0:
		return
	var left := main_left
	var two := prop.def.grip != Defs.Grip.ONE_HAND and _apart <= 0.0
	var hand := LimbIK.grip_from_wrist(hand_world(left), left)
	if _prop_from_hand:
		prop_world = (hand * prop.grip_a(left).affine_inverse()).orthonormalized()
		return
	var grip := prop_world * _grip(left, true)
	var from := grip.basis.y
	var to := hand.basis.y
	var at := grip.origin
	var goal := hand.origin
	if two and prop.def.grip != Defs.Grip.LONG:
		# held from both sides: level with the line between the hands
		var hand_b := LimbIK.grip_from_wrist(hand_world(not left), not left)
		var grip_b := prop_world * prop.grip_b(left)
		from = grip_b.origin - at
		to = hand_b.origin - goal
		at = (at + grip_b.origin) * 0.5
		goal = (goal + hand_b.origin) * 0.5
	elif two and prop.hose == null and grip.origin.distance_to((prop_world * prop.grip_b(left)).origin) > 0.2:
		# hands far apart on a pole aim it between them
		from = grip.origin - (prop_world * prop.grip_b(left)).origin
		to = hand.origin - LimbIK.grip_from_wrist(hand_world(not left), not left).origin
	var turn := Quaternion.IDENTITY.slerp(Quaternion(from.normalized(), to.normalized()), by)
	prop_world = Transform3D((Basis(turn) * prop_world.basis).orthonormalized(), at.lerp(goal, by) + turn * (prop_world.origin - at))
	_place_horn()
	if two:
		_settle_hand(left, prop_world * prop.grip_a(left).origin)
		_settle_hand(not left, prop_world * prop.grip_b(left).origin)


## The palm the last bit over to its grip, turned as it is.
func _settle_hand(left: bool, at: Vector3) -> void:
	var side := "Left" if left else "Right"
	var upper := skeleton.find_bone(side + "UpperArm")
	var lower := skeleton.find_bone(side + "LowerArm")
	var wrist := hand_world(left)
	var goal := global_transform.affine_inverse() * (wrist.origin + at - LimbIK.grip_from_wrist(wrist, left).origin)
	LimbIK.solve(skeleton, upper, lower, _hand(left), goal, _elbow_way(upper, lower, _hand(left), goal), skeleton.get_bone_global_pose(_hand(left)).basis.orthonormalized())


## Where a thing is that he only has in his other hand.
func in_other_hand(p: Prop) -> Transform3D:
	return in_hand(p, not main_left)


## And where it is with that hand round it.
func in_hand(p: Prop, left: bool) -> Transform3D:
	return (LimbIK.grip_from_wrist(hand_world(left), left) * p.grip_a(left).affine_inverse()).orthonormalized()


## Which way the elbow is bent when the wrist goes over to `goal`: the way it is, carried round with the arm. Taken from
## where the elbow is, an all but straight arm would turn inside out for a wrist that moves a hair.
func _elbow_way(upper: int, lower: int, hand: int, goal: Vector3) -> Vector3:
	var from := skeleton.get_bone_global_pose(upper).origin
	var was := (skeleton.get_bone_global_pose(hand).origin - from).normalized()
	return Quaternion(was, (goal - from).normalized()) * (skeleton.get_bone_global_pose(lower).origin - from).slide(was)


## How far a palm is from its grip, m. The other hand counts as there when it has no grip to hold.
func hand_gap(main := true) -> float:
	if prop == null:
		return INF
	if not main and (prop.def.grip == Defs.Grip.ONE_HAND or _prop_from_hand or _apart > 0.0):
		return 0.0
	var left := main_left if main else not main_left
	var grip := prop.grip_a(main_left) if main else prop.grip_b(main_left)
	return LimbIK.grip_from_wrist(hand_world(left), left).origin.distance_to((prop.global_transform * grip).origin)


func _swing_between(a: Transform3D, b: Transform3D, s: float) -> Transform3D:
	var q := a.basis.get_rotation_quaternion().slerp(b.basis.get_rotation_quaternion(), s)
	return Transform3D(Basis(q), a.origin.lerp(b.origin, s))


## What sticks out to both sides he has across him before it comes up past his knees, and far enough out for them.
func _up_before_him(to: Transform3D, s: float) -> Transform3D:
	var soon := smoothstep(0.0, ACROSS_BY, pick)
	var middle := (prop.grip_a(main_left).origin + prop.grip_b(main_left).origin) * 0.5
	var q := pick_from.basis.get_rotation_quaternion().slerp(to.basis.get_rotation_quaternion(), soon)
	var at := global_transform.affine_inverse() * ((pick_from * middle).lerp(to * middle, s))
	at.z = maxf(at.z, lerpf(at.z, KNEES_M, minf(soon, 1.0 - smoothstep(0.7, 1.0, pick))))
	return Transform3D(Basis(q), global_transform * at - q * middle)

const ACROSS_BY := 0.4           ## of the way up
const KNEES_M := 0.52


# --- something big, lifted with both arms ------------------------------------------------------------------------------

const HIPS_BACK := 0.45          ## bending down to it his hips go so far back for each metre they go down
const CHIN_UP := 0.5             ## and he holds his head up against so much of the way he is bent over
const TORSO_M := 0.52            ## from his hips to his shoulders
const REACHES_M := 0.56          ## and on from there to what he has hold of, on all but straight arms
const STANDS_M := 0.84           ## his hips when he stands
const SITS_M := Vector2(0.52, 0.45)   ## and down at it: when it lies 0.7 m up, and on the floor
const LOW_ENOUGH_M := 0.25       ## what is no taller than this he can lean out over
const LAP := Vector2(0.24, 0.34) ## there he pulls it in to him first, so far up from his hips and out from them, m
const LAP_BY := Vector2(0.3, 0.45)    ## so much of the way up he has it there: what lay as high, and what lay on the floor
const LAP_TO_CHEST := 0.16       ## and so much further up while his legs take it, m
const TALL_OUT_M := 0.2         ## something tall and broad has no room in his lap: it is so much further out,
const TALL_BACK := 2.4           ## and he stays bent over it for so many times as long as he pulls it in
const LEGS_BY := 0.68            ## so far up they are straight,
const PRESSES := 0.5             ## and from here his arms push what goes over his head
const OUT_M := 0.42              ## and so far out before him it goes past his face
const TIPS_UP := 0.85            ## with the near edge up, clear of his chin, radians
const HIM: Array[Array] = [["Hips", 0.05, 0.16], ["Spine", 0.06, 0.15], ["Chest", 0.08, 0.15], ["UpperChest", 0.03, 0.16], ["UpperChest", 0.13, 0.13], ["Neck", 0.04, 0.09], ["Head", 0.13, 0.15],
	["LeftUpperLeg", 0.12, 0.11], ["LeftUpperLeg", 0.28, 0.14], ["LeftUpperLeg", 0.4, 0.14], ["LeftLowerLeg", 0.13, 0.11], ["RightUpperLeg", 0.12, 0.11], ["RightUpperLeg", 0.28, 0.14], ["RightUpperLeg", 0.4, 0.14], ["RightLowerLeg", 0.13, 0.11]]      ## bone, so far along it, as big as that (m)
const BENDS := Vector2(0.07, 10.0)      ## how fast he goes down (m) and over (degrees) to it, a tick
const NEARER_M := 0.12
var _knees := 0.0                  ## how far down in them he is to it, m
var _over := 0.0                   ## and how far over, degrees
var _nearer := 0.0                 ## how much nearer to it he has to get than he thought, m
var _lay := Transform3D.IDENTITY   ## where it was when it left the floor, by the line between his hands (character space)
var _lap_by := 0.3
var _box := AABB()
var _box_of: Prop
var _out := 0.0                    ## further out than its way goes, to be clear of him, m

## In to his lap while he sits deepest, up with his legs, and what goes over his head out before his face with the near edge up:
## along him and never through him.
func _hoisted(carried: Transform3D) -> Transform3D:
	var me := global_transform.orthonormalized()
	if prop != _box_of:
		_box_of = prop
		_box = prop.bounds()
	var high := carried.origin.y > 1.4
	if prop.near > 0.0:
		prop.carry_on(1.0 - smoothstep(0.35, 0.8, pick))
	var hands := prop.hold_frame()
	if pick <= 0.0:
		_out = 0.0
		_lay = me.affine_inverse() * pick_from * hands
		_lap_by = lerpf(LAP_BY.y, LAP_BY.x, clampf(_lay.origin.y / 0.7, 0.0, 1.0))
		return pick_from
	var hips := skeleton.get_bone_global_pose(_hips).origin
	var legs := smoothstep(_lap_by * 0.8, LEGS_BY, pick)
	var lap := Vector3(carried.origin.x, minf(hips.y + LAP.x + LAP_TO_CHEST * legs, carried.origin.y), hips.z + LAP.y + TALL_OUT_M * _too_tall())
	var with_him := smoothstep(0.0, _lap_by, pick)
	var up := smoothstep(PRESSES, 1.0, pick) if high else smoothstep(_lap_by * 0.7, 1.0, pick)
	var over := up if high else 0.0
	var at := _lay.origin.lerp(lap, with_him).lerp(carried.origin, up)
	if high:
		at.z = lerpf(lerpf(lerpf(_lay.origin.z, lap.z, with_him), OUT_M, smoothstep(0.1, 0.5, up)), carried.origin.z, smoothstep(0.72, 1.0, up))
	var turn := _lay.basis.get_rotation_quaternion().slerp(carried.basis.get_rotation_quaternion(), with_him)
	turn = Quaternion(Vector3.RIGHT, TIPS_UP * (with_him if high else 0.0) * (1.0 - smoothstep(0.72, 1.0, over))) * turn
	var h := Transform3D(Basis(turn), at)
	_out = move_toward(_out, _in_him(h * hands.affine_inverse()) * (1.0 - smoothstep(0.9, 1.0, pick)), 0.16)
	h.origin.z += _out
	return me * h * hands.affine_inverse()


## How much further out it has to be for him to have room behind it, m. `at` in the space of the character.
func _in_him(at: Transform3D) -> float:
	var out := 0.0
	var back := at.affine_inverse()
	var top := (at * _box).end.y
	for t: Array in HIM:
		var mid := skeleton.get_bone_global_pose(skeleton.find_bone(String(t[0]))) * Vector3(0.0, float(t[1]), 0.0)
		if mid.y > top:
			continue                       # he is bent over it
		while out < 0.5:
			var p := back * (mid - Vector3(0.0, 0.0, out))
			if p.distance_to(p.clamp(_box.position, _box.end)) >= float(t[2]):
				break
			out += 0.02
	return out


## The way down to it begins. `heavy`: it takes both arms, and his legs.
func begin_lift(heavy: bool) -> void:
	hoists = heavy
	_knees = 0.0
	_over = 0.0
	_nearer = 0.0


## A tick further down to it, `off` from where he will stand (m). `there`: his hands have had time to get to it, and by what
## they come short he bends some more.
func bend_to_it(off: float, there: bool) -> void:
	if there:
		_nearer = minf(_nearer + short.length() * 0.5, NEARER_M)
	var to := _bends_to(off, _nearer)
	_knees = move_toward(_knees, to.x, BENDS.x)
	_over = move_toward(_over, to.y, BENDS.y)


## Tall and broad, 0..1: he does not sit down any further to it, and does not take it in to his lap.
func _too_tall() -> float:
	return smoothstep(0.65, 0.78, prop.bounds().size.y) * smoothstep(0.24, 0.34, minf(prop.bounds().size.x, prop.bounds().size.z)) if prop else 0.0


## Down in the knees (m), over from the hips and bent in the back (degrees). While he pulls it in to him his back comes up and he
## sits as deep as he gets; then his legs do the work, all the way out.
func bent_to_it() -> Vector3:
	var sat := smoothstep(0.0, _lap_by, pick) * (1.0 - _too_tall())
	var back := 1.0 - smoothstep(0.0, _lap_by * lerpf(1.6, TALL_BACK, _too_tall()), pick)
	var knees := lerpf(_knees, STANDS_M - SITS_M.y, sat) * (1.0 - smoothstep(_lap_by * 0.8, LEGS_BY, pick))
	return Vector3(knees, _over * 0.7 * back, _over * 0.45 * back)


## How far he bends to have his hands on it where it lies when he stands `off` further from it than now (m): down in the
## knees (m) and over from the hips (degrees), no more of either than it takes, and his breast and his head not in it.
## `nearer`: by so much than he thought.
func _bends_to(off: float, nearer: float) -> Vector2:
	var at := global_transform.orthonormalized().affine_inverse() * pick_from
	at.origin.z += off
	var a := at * prop.grip_a(main_left).origin
	var b := at * prop.grip_b(main_left).origin
	var grip := (a + b) * 0.5
	var wide := maxf(absf(a.x - b.x) * 0.5 - 0.18, 0.0)
	var box := at * prop.bounds()
	box.size.y += maxf(box.size.y - LOW_ENOUGH_M, 0.0)       # he does not lean out over what comes up past his face
	var best := Vector2.ZERO
	var least := INF
	var sits := STANDS_M - lerpf(SITS_M.y, SITS_M.x, clampf(grip.y / 0.7, 0.0, 1.0))
	for i in 12:
		var down := i / 11.0 * (STANDS_M - SITS_M.y)
		var hips := Vector3(0.0, STANDS_M - down, -0.03 - down * HIPS_BACK)
		for k in 35:
			var over := deg_to_rad(k * 2.5)
			var up := Vector3(0.0, cos(over), sin(over))
			var shoulder := hips + up * TORSO_M
			var miss := absf(Vector3(wide, grip.y - shoulder.y, grip.z - shoulder.z).length() - REACHES_M + nearer)
			var inside := 0.0
			for part: Vector2 in [Vector2(0.36, 0.17), Vector2(0.78, 0.17)]:       # so far up from his hips, and as big as that
				var p := hips + up * part.x
				inside += maxf(minf(p.z + part.y - box.position.z, box.end.y + part.y - p.y), 0.0)
			var cost := maxf(miss - 0.02, 0.0) * 20.0 + inside * 12.0 + absf(down - sits) * 4.0 + over
			if cost < least:
				least = cost
				best = Vector2(down, rad_to_deg(over))
	return best


## Where the main or the other hand takes hold (thing space). Of something on the floor the fingers point down along the
## arm, not ahead as when it is carried: the wrist stays over the thing, and turns as it comes up.
func _grip(left: bool, main: bool) -> Transform3D:
	var g := prop.grip_a(left) if main else prop.grip_b(left)
	if pick >= 1.0 or prop.is_anchored() or prop.def.grip == Defs.Grip.LONG:
		return g
	var hand_left := left if main else not left
	var arm := skeleton.find_bone("LeftUpperArm" if hand_left else "RightUpperArm")
	var shoulder := prop_world.affine_inverse() * global_transform * skeleton.get_bone_global_pose(arm).origin
	var palm := g.basis.z.normalized()
	var fingers := (g.origin - shoulder).slide(palm)
	if fingers.length_squared() < 1e-4:
		return g
	var thumb := fingers.normalized().cross(palm) * (-1.0 if hand_left else 1.0)
	var along := Basis(thumb.cross(palm), thumb, palm)
	return Transform3D(g.basis.orthonormalized().slerp(along, 1.0 - smoothstep(0.2, 1.0, pick)), g.origin)


func _hand(left: bool) -> int:
	return skeleton.find_bone("LeftHand" if left else "RightHand")


var _fingers := {}               ## left? -> which way its fingers pointed round a handle last tick (character space)
var _fingers_now := {}
const ROUND_HANDLE := 0.9         ## a hand turns round it no faster than this, radians a tick

## From one direction to another round `axis`, no further than `most`.
static func _round(was: Vector3, now: Vector3, axis: Vector3, most: float) -> Vector3:
	var a := was.slide(axis)
	var b := now.slide(axis)
	if a.length_squared() < 1e-6 or b.length_squared() < 1e-6:
		return now
	return a.normalized().rotated(axis, clampf(a.signed_angle_to(b, axis), -most, most))


## A grip frame round a handle through `at` along `tip` (character space) with the wrist in line with the arm.
func _free_grip(at: Vector3, tip: Vector3, left: bool) -> Transform3D:
	var side := "Left" if left else "Right"
	var shoulder := skeleton.get_bone_global_pose(skeleton.find_bone(side + "UpperArm")).origin
	var elbow_hint := shoulder + Vector3(0.1 if left else -0.1, -0.22, -0.02)
	var fingers := (at - elbow_hint).slide(tip.normalized())
	if fingers.length_squared() < 1e-5:
		fingers = Vector3.BACK.slide(tip.normalized()) + Vector3(0.001, 0.0, 0.0)
	fingers = fingers.normalized()
	# when the arm comes to point along the handle that way is any way, and the hand would spin round it
	if _fingers.has(left):
		fingers = _round(_fingers[left], fingers, tip.normalized(), ROUND_HANDLE)
	_fingers_now[left] = fingers
	var x := -tip.normalized() if left else tip.normalized()
	var palm := x.cross(fingers)
	return Transform3D(Basis(tip.normalized().cross(palm), tip.normalized(), palm), at)


func _hand_to(left: bool, grip_world: Transform3D, round_handle: bool, weight := 1.0) -> void:
	var side := "Left" if left else "Right"
	var local := global_transform.affine_inverse() * grip_world
	if round_handle:
		local = _free_grip(local.origin, local.basis.y, left)
	var wrist := LimbIK.wrist_from_grip(local.orthonormalized(), left)
	var out := 1.0 if left else -1.0
	var chest := skeleton.get_bone_global_pose(_chest).basis
	var pole := chest * Vector3(0.7 * out, -1.0, -0.35)
	LimbIK.solve(skeleton, skeleton.find_bone(side + "UpperArm"), skeleton.find_bone(side + "LowerArm"), _hand(left), wrist.origin,
		pole, wrist.basis, reach * weight)

