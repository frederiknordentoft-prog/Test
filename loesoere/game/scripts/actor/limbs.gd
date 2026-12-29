class_name Limbs
extends RefCounted
## What the blows have done to each arm and leg of an opponent. One that has had enough breaks: an arm hangs from its joint and swings,
## a leg gives under him at every step. What is far beyond that, or strikes one that is broken already, takes it right off, and so it is
## with his head. What he can still do with the rest is asked for here; the player's own never break.

const ARM_L := &"LeftArm"
const ARM_R := &"RightArm"
const LEG_L := &"LeftLeg"
const LEG_R := &"RightLeg"
const HEAD := &"Head"
const BODY := &"Body"            ## all the rest of him but the head
const TRUNK: Array[String] = ["UpperChest", "Chest", "Spine", "Hips"]
const ALL: Array[StringName] = [ARM_L, ARM_R, LEG_L, LEG_R]
const TAKES := {ARM_L: 110.0, ARM_R: 110.0, LEG_L: 130.0, LEG_R: 130.0}   ## N·s: one hard blow with the iron bar or two light ones
const TAKES_OFF := {ARM_L: 270.0, ARM_R: 270.0, LEG_L: 320.0, LEG_R: 320.0}      ## and so much, with what `tears` in it, takes it right off: twice and a half as much,
const ONCE_BROKEN := 100.0       ## or only a hard blow when it is broken already,
const SAWN_OFF := 160.0          ## or a few bites more
const HEAD_OFF := 400.0          ## his head goes for this much,
const HEAD_OUT := 180.0          ## or for a hard blow when that is the one that puts him out
const BLAST_OFF := 400.0         ## what goes off so near him takes the limb next to it
const FLIES_KG := 9.0            ## a blow is the weight behind it, but what flies does it by its speed: N·s alone say that a hammer is nothing. Lighter than this it counts for more, by the root of it,
const BRUISES := 62.0            ## and what is no worse than this then only bruises: a tin, a stapler
const BARE := 0.5                ## how hard a fist or a foot is on it, against something hard
const COSTS := 0.5               ## and so much of a blow on one that is whole he feels himself: it is to break before he is out
const SLACK := {"UpperArm": 0.03, "LowerArm": 0.12}      ## what is left of the muscles in a broken arm
const HEAVY := 6.0               ## it hangs so much heavier than the rest of him falls,
const DAMPED := 6.0              ## and swings out no faster than this lets it: he does not fling it over his head when he strikes with the other
const BACKWARDS := 80.0         ## so far a broken joint turns the wrong way, degrees
const PACE := 0.55
const LIMP_M := 0.17             ## his hips go down so far on the broken leg,
const LIMP_DEG := 24.0           ## and he tips over to that side
const DRAGS_M := 0.2             ## and has the foot of it out to the side, where it is seen from above
const BLINKS := Vector2i(30, 40) ## ticks the lamp in the joint is lit, and until it is again
const HOP_M := 0.1               ## on one leg he goes up so far while that one is on its way,
const HOP_DEG := 9.0             ## and hangs over it
const SPARKS := Vector3i(28, 300, 130) ## ticks between two showers of sparks out of a stump, for so long, and then
const NECK := 9                  ## and so many while he goes on without his head
const DRIPS := Vector3i(40, 420, 90) ## a drop out of the joint every so many ticks, for so long, and then every so many: also behind his back one sees which

var broken := {}                 ## part -> ticks since it broke
var gone := {}                   ## part -> the bone it came off at; it is one of the broken ones too
var hurt := {}                   ## part -> what it has taken, N·s
var o: Opponent
var _lamps := {}                 ## part -> what shows that it is broken, see Clothes.broken
var _none := {}                  ## the bones he has no longer
var _sawn := {}                  ## part -> what small bites have taken of it since it broke
var _down := 0.0                 ## how far down on the broken leg, 0..1


func _init(of: Opponent) -> void:
	o = of


## The arm or the leg a bone is of; "" for the head and the trunk.
static func part_of(bone: StringName) -> StringName:
	var n := String(bone)
	var side := "Left" if n.begins_with("Left") else "Right" if n.begins_with("Right") else ""
	if side == "" or n.ends_with("Shoulder"):
		return &""
	return StringName(side + ("Leg" if n.contains("Leg") or n.contains("Foot") or n.contains("Toe") else "Arm"))


## The physical bones of it, from the trunk out.
static func bones_of(part: StringName) -> Array[String]:
	if part == BODY:
		return TRUNK
	if part == HEAD:
		return ["Head"]
	var side := String(part).trim_suffix("Arm").trim_suffix("Leg")
	return [side + "UpperArm", side + "LowerArm"] if part in [ARM_L, ARM_R] else [side + "UpperLeg", side + "LowerLeg", side + "Foot"]


## The bone that hangs from the joint it breaks in.
static func below(part: StringName) -> String:
	return "Head" if part == HEAD else bones_of(part)[1]


## What a blow is to a limb, N·s: not how it startles him, and nothing at all from something soft.
static func worth(e: HitEvent) -> float:
	if e.jet or PixelBlood.is_soft(e):
		return 0.0
	var ns := (e.harm_ns() - e.startles) * (1.0 if e.prop or e.tears > 1.0 else BARE)
	if not e.flew:
		return ns
	ns *= maxf(sqrt(FLIES_KG / maxf(e.kg, 0.1)), 1.0)
	return ns if ns >= BRUISES else 0.0


func whole(part: StringName) -> bool:
	return not broken.has(part)


## A bone he has no longer. Its body still hangs there, for the rest of him is worked out with it, but nothing meets it or sees it.
func lacks(bone: StringName) -> bool:
	return _none.has(String(bone))


func arms() -> int:
	return int(whole(ARM_L)) + int(whole(ARM_R))


func legs() -> int:
	return int(whole(LEG_L)) + int(whole(LEG_R))


func can_hold(grip: Defs.Grip) -> bool:
	return arms() == 2 or arms() == 1 and grip == Defs.Grip.ONE_HAND


## With no leg to stand on, or neither an arm to strike with nor two legs to kick with, there is nothing left that he can do.
func done_for() -> bool:
	return legs() == 0 or arms() == 0 and legs() < 2


## The one a blow is on: a whole man through the air is on all of him, and so is what went off beside him.
static func struck_by(e: HitEvent) -> StringName:
	return &"" if e.kg == HeldBody.KG or e.blast else part_of(e.bone)


## So much of a blow he feels himself. When it was meant for his body and an arm was only in the way, that keeps no more from him than
## it can take before it breaks.
func share(e: HitEvent) -> float:
	var part := struck_by(e)
	if part == &"" or not whole(part):
		return 1.0
	var ns := e.harm_ns()
	var stops := ns if e.meant else minf(ns, float(TAKES[part]) - float(hurt.get(part, 0.0)))
	return 1.0 - (1.0 - COSTS) * stops / maxf(ns, 0.001)


## A blow has landed. The part that broke of it, else "".
func takes(e: HitEvent) -> StringName:
	var part := struck_by(e)
	if part == &"" or not whole(part):
		return &""
	hurt[part] = float(hurt.get(part, 0.0)) + worth(e)
	return part if hurt[part] >= float(TAKES[part]) else &""


## What a blow takes right off him. `out`: he is out by it. Asked before it is known what it breaks.
func torn_by(e: HitEvent, out: bool) -> Array[StringName]:
	var off: Array[StringName] = []
	var ns := worth(e) * e.tears
	if ns <= 0.0 or e.kg == HeldBody.KG or e.prop == null and e.tears <= 1.0:
		return off                      # nobody pulls the arm off a robot with his hands
	if e.blast:
		return _blown_off(e.point, out) if ns >= BLAST_OFF else off
	var part := HEAD if e.bone == HEAD else struck_by(e)
	if part == &"" or gone.has(part):
		return off
	var least: float = (HEAD_OUT if out else HEAD_OFF) if part == HEAD else TAKES_OFF[part] if whole(part) else ONCE_BROKEN
	if e.grinds and e.tears > 1.0 and (part == HEAD or not whole(part)):      # teeth go on where they were; a nail sits there
		ns += _sawn.get(part, 0.0)
		_sawn[part] = ns
		least = maxf(least, SAWN_OFF)
	if ns >= least:
		off.append(part)
	return off


## The arm or the leg next to where it went off, and his head too when that was the end of him.
func _blown_off(at: Vector3, out: bool) -> Array[StringName]:
	var left := ALL.filter(func(part: StringName) -> bool: return not gone.has(part))
	left.sort_custom(func(a: StringName, b: StringName) -> bool: return joint(a).distance_squared_to(at) < joint(b).distance_squared_to(at))
	var off: Array[StringName] = []
	off.assign(left.slice(0, 1))
	if out and not gone.has(HEAD):
		off.append(HEAD)
	return off


## Off he comes: from the shoulder or the hip when that is where he was struck, else from the elbow or the knee. It is a thing from
## here on, and flies the way of the blow.
func comes_off(part: StringName, e: HitEvent) -> LooseLimb:
	if whole(part):
		_gives(part)
	var all: Array = bones_of(part)
	var bone: String = all[0] if part == HEAD or e.blast or String(e.bone) == all[0] else all[1]
	var at := o.bone_now(StringName(bone)).origin
	gone[part] = bone
	var it := LooseLimb.off(o, bone, e)
	for n: String in all.slice(all.find(bone)):
		_none[n] = true
	_put_away()
	RobotParts.shows(o, _none.keys())
	_lamps[part] = Clothes.stump(o, bone)
	Events.limb_torn.emit(o, part, at, e.way())
	return it


## What is gone meets nothing and weighs nothing. Now and then the rest of him is told to be solid again.
func _put_away() -> void:
	for n: String in _none:
		var pb := o.ragdoll.bones[n] as PhysicalBone3D
		if pb.collision_layer | pb.collision_mask:
			pb.collision_layer = 0
			pb.collision_mask = 0
		if pb.gravity_scale != 0.0:
			pb.gravity_scale = 0.0


func _gives(part: StringName) -> void:
	broken[part] = 0
	if part != HEAD:
		_loosen(part)
		_other_way(part, BACKWARDS)


func breaks(part: StringName, way: Vector3) -> void:
	_gives(part)
	_lamps[part] = Clothes.broken(o, below(part))
	Events.limb_broken.emit(o, part, joint(part), way)


## A hinge that turns so many degrees the way it should not.
func _other_way(part: StringName, deg: float) -> void:
	var pb := o.ragdoll.bones[below(part)] as PhysicalBone3D
	var up := float(pb.get("joint_constraints/angular_limit_upper")) > -float(pb.get("joint_constraints/angular_limit_lower"))
	pb.set("joint_constraints/angular_limit_lower" if up else "joint_constraints/angular_limit_upper", -deg if up else deg)


## Where it breaks: the elbow or the knee. Or where it came off.
func joint(part: StringName) -> Vector3:
	return o.bone_now(StringName(gone.get(part, below(part)))).origin


## Nothing holds a broken arm up, whatever the rest of him does with his: it is no longer one of the arms the body steers.
## Also when he has been pulled together again to get up.
func hang() -> void:
	for part: StringName in broken:
		_loosen(part)


func _loosen(part: StringName) -> void:
	if not part in [ARM_L, ARM_R]:
		return
	var doll := o.ragdoll
	for n in bones_of(part):
		var slack: float = SLACK["UpperArm" if n.ends_with("UpperArm") else "LowerArm"]
		doll._group[n] = "limp"
		doll._hold[n] = INF
		doll._pin_mul[n] = 0.0
		doll._tone_mul[n] = slack
		doll.tone[n] = slack
		doll.kinematic.erase(n)
		(doll.bones[n] as PhysicalBone3D).angular_damp = DAMPED


## He is drawn as his pose has him, all but what hangs.
func let_hang() -> void:
	for part: StringName in broken:
		if part in [ARM_L, ARM_R]:
			for n in bones_of(part):
				o.ragdoll.kinematic.erase(n)


## As good as new.
func mend() -> void:
	hurt.clear()
	_sawn.clear()
	var doll := o.ragdoll
	if not gone.is_empty():
		var hips := doll.bones["Hips"] as PhysicalBone3D
		for n: String in _none:
			var pb := doll.bones[n] as PhysicalBone3D
			pb.collision_layer = hips.collision_layer
			pb.collision_mask = hips.collision_mask
			pb.gravity_scale = hips.gravity_scale
		for part: StringName in gone:
			Clothes.unstump(o, gone[part])
		_none.clear()
		RobotParts.shows(o, [])
	for part: StringName in broken:
		if part == HEAD:
			continue
		_other_way(part, 0.0)
		if part in [ARM_L, ARM_R]:
			for n in bones_of(part):
				doll._group[n] = "arms"
				doll._hold.erase(n)
				(doll.bones[n] as PhysicalBone3D).angular_damp = (doll.bones["Hips"] as PhysicalBone3D).angular_damp
				(doll.bones[n] as PhysicalBone3D).gravity_scale = 1.0
		Clothes.mended(o, below(part))
	broken.clear()
	gone.clear()
	_lamps.clear()


## The lamp in the joint blinks, and at first it drips. What is torn open sparks too, and goes on for a while when he is out.
func tick() -> void:
	if not gone.is_empty():
		_put_away()
	for part: StringName in broken:
		var t: int = broken[part] + 1
		broken[part] = t
		if part in [ARM_L, ARM_R]:
			for n in bones_of(part):
				if not _none.has(n):
					(o.ragdoll.bones[n] as PhysicalBone3D).gravity_scale = HEAVY if o.ragdoll.is_puppet() and not o.is_down() else 1.0       # the body sets its own again now and then
		(_lamps[part] as Node3D).visible = o.dead or t % BLINKS.y < BLINKS.x
		var off := gone.has(part)
		if t % (DRIPS.x if t < DRIPS.y else DRIPS.z) == 0 and (not o.dead or off and t < DRIPS.y):
			PixelBlood.burst(o.get_parent(), joint(part), Vector3.ZERO, 3 if off else 1)
		if off and t % (NECK if o.dead and t < NECK * 8 else SPARKS.x if t < SPARKS.y else SPARKS.z) == 0 and (not o.dead or t < SPARKS.y):
			ImpactFx.sparks(o.get_parent(), joint(part), 0.24, false, 0.14)


## How far he goes down on it this tick, m, for one who walks `v`: every time it is the one he stands on.
func dips(v: Vector3) -> float:
	if legs() == 2:
		return 0.0
	var part := LEG_R if whole(LEG_L) else LEG_L
	var other := LEG_L if part == LEG_R else LEG_R
	var on_it := _foot(part).y < _foot(other).y
	if gone.has(part):
		_down = move_toward(_down, 1.0 if on_it and v.slide(Vector3.UP).length() > 0.2 else 0.0, 0.15)
		return -HOP_M * _down
	_down = move_toward(_down, 0.35 if v.slide(Vector3.UP).length() < 0.2 else 1.0 if on_it else 0.0, 0.12)
	return LIMP_M * _down


func _foot(part: StringName) -> Vector3:
	return StruckPose._pose(o.body.skeleton, bones_of(part)[2]).origin


## What the pose has to do with it, once it is worked out: a broken arm hangs with the lower part out the wrong way, and a broken
## leg stands with the knee in and the foot turned out, and the rest of him over it. `up`: how far he has got to his feet, 0..1.
func bend(sk: Skeleton3D, up := 1.0) -> void:
	for part: StringName in broken:
		var side := "Left" if part in [ARM_L, LEG_L] else "Right"
		var out := 1.0 if side == "Left" else -1.0
		if gone.has(part):
			if part in [LEG_L, LEG_R] and legs() == 1:
				_over(sk, -out, HOP_DEG * up)
			continue
		if part in [ARM_L, ARM_R]:
			var chest := StruckPose._pose(sk, &"UpperChest").basis.orthonormalized()
			var x := chest.x.slide(Vector3.UP).normalized() * out
			var at := StruckPose._pose(sk, side + "UpperArm").origin
			LimbIK.solve(sk, sk.find_bone(side + "UpperArm"), sk.find_bone(side + "LowerArm"), sk.find_bone(side + "Hand"),
				at + Vector3.DOWN * 0.33 + x * 0.24 - chest.z * 0.1, Vector3.DOWN - x)
		else:
			_over(sk, out, LIMP_DEG * _down)
			var foot := StruckPose._pose(sk, side + "Foot")
			var hips := StruckPose._pose(sk, &"Hips").basis.orthonormalized()
			LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), sk.find_bone(side + "Foot"), foot.origin + hips.x.slide(Vector3.UP).normalized() * out * DRAGS_M,
				-hips.x * out * 1.5 + hips.z * 0.4, (Basis(Vector3.UP, 0.9 * out) * foot.basis).orthonormalized(), up)


func _over(sk: Skeleton3D, out: float, deg: float) -> void:
	var tip := Basis(Vector3.BACK, -deg_to_rad(deg) * out)
	StruckPose._turn_to(sk, "Spine", tip * StruckPose._pose(sk, &"Spine").basis)


## "venstre arm brækket", or "røget af", one for each.
func says() -> PackedStringArray:
	return PackedStringArray((ALL + [HEAD]).filter(func(part: StringName) -> bool: return not whole(part)).map(func(part: StringName) -> String:
		return TestLayer.part(part) + (" røget af" if gone.has(part) else " brækket")))
