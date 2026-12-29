class_name Limbs
extends RefCounted
## What the blows have done to each arm and leg of an opponent. One that has had enough breaks: an arm hangs from its joint and swings,
## a leg gives under him at every step. What he can still do with the rest is asked for here; the player's own never break.

const ARM_L := &"LeftArm"
const ARM_R := &"RightArm"
const LEG_L := &"LeftLeg"
const LEG_R := &"RightLeg"
const BODY := &"Body"            ## all the rest of him but the head
const TRUNK: Array[String] = ["UpperChest", "Chest", "Spine", "Hips"]
const ALL: Array[StringName] = [ARM_L, ARM_R, LEG_L, LEG_R]
const TAKES := {ARM_L: 110.0, ARM_R: 110.0, LEG_L: 130.0, LEG_R: 130.0}   ## N·s: one hard blow with the iron bar or two light ones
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
const DRIPS := Vector3i(40, 420, 90) ## a drop out of the joint every so many ticks, for so long, and then every so many: also behind his back one sees which

var broken := {}                 ## part -> ticks since it broke
var hurt := {}                   ## part -> what it has taken, N·s
var o: Opponent
var _lamps := {}                 ## part -> what shows that it is broken, see Clothes.broken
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
	var side := String(part).trim_suffix("Arm").trim_suffix("Leg")
	return [side + "UpperArm", side + "LowerArm"] if part in [ARM_L, ARM_R] else [side + "UpperLeg", side + "LowerLeg", side + "Foot"]


## The bone that hangs from the joint it breaks in.
static func below(part: StringName) -> String:
	return bones_of(part)[1]


## What a blow is to a limb, N·s: not how it startles him, and nothing at all from something soft.
static func worth(e: HitEvent) -> float:
	if e.jet or PixelBlood.is_soft(e):
		return 0.0
	return (e.harm_ns() - e.startles) * (1.0 if e.prop else BARE)


func whole(part: StringName) -> bool:
	return not broken.has(part)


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


func breaks(part: StringName, way: Vector3) -> void:
	broken[part] = 0
	_loosen(part)
	_other_way(part, BACKWARDS)
	_lamps[part] = Clothes.broken(o, below(part))
	Events.limb_broken.emit(o, part, joint(part), way)


## A hinge that turns so many degrees the way it should not.
func _other_way(part: StringName, deg: float) -> void:
	var pb := o.ragdoll.bones[below(part)] as PhysicalBone3D
	var up := float(pb.get("joint_constraints/angular_limit_upper")) > -float(pb.get("joint_constraints/angular_limit_lower"))
	pb.set("joint_constraints/angular_limit_lower" if up else "joint_constraints/angular_limit_upper", -deg if up else deg)


## Where it breaks: the elbow or the knee.
func joint(part: StringName) -> Vector3:
	return o.bone_now(StringName(below(part))).origin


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
	var doll := o.ragdoll
	for part: StringName in broken:
		_other_way(part, 0.0)
		if part in [ARM_L, ARM_R]:
			for n in bones_of(part):
				doll._group[n] = "arms"
				doll._hold.erase(n)
				(doll.bones[n] as PhysicalBone3D).angular_damp = (doll.bones["Hips"] as PhysicalBone3D).angular_damp
				(doll.bones[n] as PhysicalBone3D).gravity_scale = 1.0
		Clothes.mended(o, below(part))
	broken.clear()
	_lamps.clear()


## The lamp in the joint blinks, and at first it drips.
func tick() -> void:
	for part: StringName in broken:
		var t: int = broken[part] + 1
		broken[part] = t
		if part in [ARM_L, ARM_R]:
			for n in bones_of(part):
				(o.ragdoll.bones[n] as PhysicalBone3D).gravity_scale = HEAVY if o.ragdoll.is_puppet() and not o.is_down() else 1.0       # the body sets its own again now and then
		(_lamps[part] as Node3D).visible = o.dead or t % BLINKS.y < BLINKS.x
		if t % (DRIPS.x if t < DRIPS.y else DRIPS.z) == 0 and not o.dead:
			PixelBlood.burst(o.get_parent(), joint(part), Vector3.ZERO, 1)


## How far he goes down on it this tick, m, for one who walks `v`: every time it is the one he stands on.
func dips(v: Vector3) -> float:
	if legs() == 2:
		return 0.0
	var part := LEG_R if whole(LEG_L) else LEG_L
	var other := LEG_L if part == LEG_R else LEG_R
	var on_it := _foot(part).y < _foot(other).y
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
		if part in [ARM_L, ARM_R]:
			var chest := StruckPose._pose(sk, &"UpperChest").basis.orthonormalized()
			var x := chest.x.slide(Vector3.UP).normalized() * out
			var at := StruckPose._pose(sk, side + "UpperArm").origin
			LimbIK.solve(sk, sk.find_bone(side + "UpperArm"), sk.find_bone(side + "LowerArm"), sk.find_bone(side + "Hand"),
				at + Vector3.DOWN * 0.33 + x * 0.24 - chest.z * 0.1, Vector3.DOWN - x)
		else:
			_over(sk, out)
			var foot := StruckPose._pose(sk, side + "Foot")
			var hips := StruckPose._pose(sk, &"Hips").basis.orthonormalized()
			LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), sk.find_bone(side + "Foot"), foot.origin + hips.x.slide(Vector3.UP).normalized() * out * DRAGS_M,
				-hips.x * out * 1.5 + hips.z * 0.4, (Basis(Vector3.UP, 0.9 * out) * foot.basis).orthonormalized(), up)


func _over(sk: Skeleton3D, out: float) -> void:
	var tip := Basis(Vector3.BACK, -deg_to_rad(LIMP_DEG) * out * _down)
	StruckPose._turn_to(sk, "Spine", tip * StruckPose._pose(sk, &"Spine").basis)


## "venstre arm brækket", one for each.
func says() -> PackedStringArray:
	return PackedStringArray(ALL.filter(func(part: StringName) -> bool: return not whole(part)).map(func(part: StringName) -> String:
		return TestLayer.part(part) + " brækket"))
