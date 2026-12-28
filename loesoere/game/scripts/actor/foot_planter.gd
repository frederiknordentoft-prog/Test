class_name FootPlanter
extends RefCounted
## Keeps feet where they stand. The pose says where a foot wants to be; while it is on the floor it stays on the spot in
## the world, and when the wish has moved too far away the foot takes a real step.

const LOW := 0.075          ## ball of the foot this close to the floor counts as standing, m
const HEEL_MAX := 0.9
const HEEL_SPEED := 0.3
const ON_FLOOR := 0.015     ## ball of a foot that stands, m; a body bent low must not push it under the floor
const TRAIL := 0.3          ## how far the back foot may be left behind in a blow before it follows, m
const STRIDE := 0.48        ## a foot is not put down further ahead of the hips than the leg reaches without them sinking, m
const WIDE := 0.6           ## nor further from them than this, when it is out to the side too, m
const RUN := 0.5            ## a foot left this far behind does not wait for the other one when he storms up, or holds a blow back, m
const FAR_BEHIND := 0.7     ## and here no foot stays behind in a blow, whatever the other one does, m
const LAST_STEP := 6        ## ticks before a blow lands after which both feet stay down and carry it
const HOLDS := 2 * LAST_STEP      ## `until_contact` while he holds it back: he may set his feet right
const LAST_M := 0.15        ## he who storms up takes his last step with this far to go, and it lands with the blow, m

const FIRST := 0.08         ## in footwork the foot on the side he goes to steps first, already this far off, m
const SHUFFLE_TICKS := 10

const CATCHES_UP := 6       ## ticks
const ANKLE := 0.7          ## so far a foot that stands is turned from the pose, radians,
const PIVOTS := 0.3         ## and no faster than this it comes round, radians a tick
const SOFT := 0.04          ## and this far from straight a knee gives, m
const RISES := 0.05         ## one that was under the floor comes up on it so fast, m a tick
const LEANS := Vector2(0.05, 0.01)    ## winding up he goes over the foot that has him while the other one is in the air: so far, and so far a tick, m
const EVENLY := 0.03        ## but in a blow on its way the hips are pulled down, and let up again, no faster than this, m a tick
const LEAPS := 0.08         ## a step whose end is moved further than this at once begins again from where the foot is, m

const STAND := 0.55         ## a kicker stands on the foot he has, unless the kick carries him further past it than this, m
const STAND_TICKS := 4      ## then that foot is put down first, and the other waits on the floor
const SOLE := 0.04          ## ball of the kicking foot to what the sole is up against, m
const CLOSING := 0.08       ## it gets there on the tick of the contact: at least this much a tick just before, m

class Foot:
	var side := ""
	var upper := -1
	var lower := -1
	var ankle := -1
	var ball := -1
	var planted := false
	var lock := Vector3.ZERO      ## ball of the foot, world
	var yaw := Basis.IDENTITY     ## foot basis while planted, world
	var step := -1                ## ticks into a step, -1 when not stepping
	var ticks := 8                ## and so many the step takes
	var from := Vector3.ZERO
	var sent := false             ## the step it is in is one he was told to take, and he takes it however fast he goes
	var on := Vector3.ZERO        ## how far ahead of where the pose has it the step it is in ends
	var offset := Vector3.ZERO    ## how far from the pose, and how turned, it was when it left the floor,
	var twist := Quaternion.IDENTITY
	var catches_up := 0           ## and in how many ticks that is gone
	var under := 0.0              ## how far down in the floor a roll left it, m
	var last_want := Vector3.INF
	var world_basis := Basis.IDENTITY
	var ball_world := Vector3.ZERO
	var actual := Vector3.ZERO    ## where the ball of the foot ended up after the leg was solved, world
	var heel := 0.0               ## how far the heel is lifted over the ball, radians

var feet: Array[Foot] = []
var enabled := true
## How far the wish may be from the standing foot before it steps, m.
var slack := 0.2
var sinks := 0.22           ## a leg that cannot reach its foot pulls the hips down this far at most, m; past that the foot comes along
var kicker := -1            ## which foot kicks (index), or -1
var right_first := false    ## a blow whose front foot is the right one
var storms := false         ## the blow is mostly a run-up
var wall := INF             ## how far ahead of the body the kick meets something, m
var _targets: Array[Transform3D] = [Transform3D.IDENTITY, Transform3D.IDENTITY]
var _hips := -1
var _until_was := 0
var _drop := 0.0            ## how far a leg pulled the hips down last tick, m
var _strikes := false       ## a blow of his was still on its way last tick
var over := Vector3.ZERO   ## how far his hips are over to the foot that has him, now, m


func _init(sk: Skeleton3D) -> void:
	_hips = sk.find_bone("Hips")
	for side: String in ["Left", "Right"]:
		var f := Foot.new()
		f.side = side
		f.upper = sk.find_bone(side + "UpperLeg")
		f.lower = sk.find_bone(side + "LowerLeg")
		f.ankle = sk.find_bone(side + "Foot")
		f.ball = sk.find_bone(side + "Toes")
		feet.append(f)


func reset() -> void:
	for f in feet:
		f.planted = false
		f.step = -1
		f.catches_up = 0
		f.last_want = Vector3.INF
	over = Vector3.ZERO


## That foot goes to where the pose has it in one step, wherever it is now.
func step_out(left: bool, ticks: int) -> void:
	var f := feet[0 if left else 1]
	f.ticks = ticks
	f.step = 0
	f.planted = false
	f.from = f.ball_world
	f.sent = true


## `root`: the actor's world transform this tick. `ahead`: how far a blow will still carry the body (world); a step is
## taken to where the foot must stand when it lands, the front foot first.
func apply(sk: Skeleton3D, root: Transform3D, moving: bool, attacking := false, until_contact := 0, ahead := Vector3.ZERO) -> void:
	var want_ticks := 8
	var footwork := not attacking and ahead.length() > 0.04
	if footwork:
		want_ticks = SHUFFLE_TICKS
	if attacking:
		want_ticks = clampi(until_contact - 2, 3, 6) if until_contact > 0 else 6
	for n in feet.size():
		var i := 1 - n if right_first else n
		var f := feet[i]
		var other := feet[1 - i]
		var back := until_contact > 0 and (sk.get_bone_global_pose(f.ankle).origin - sk.get_bone_global_pose(other.ankle).origin).z < 0.0
		if right_first and until_contact > 0:
			back = i == 0       # from the first tick, while the pose still has the left one in front
		slack = (TRAIL if back else 0.13) if attacking else 0.2
		var first := footwork and other.planted and (f.lock - other.lock).dot(ahead) > 0.0
		if first:
			slack = FIRST
		var ankle := sk.get_bone_global_pose(f.ankle)
		var on := _on(sk, root, f, ahead)
		var ball := sk.get_bone_global_pose(f.ball)
		var want := root * ball.origin
		var want_basis := (root.basis * ankle.basis).orthonormalized()
		if not enabled:
			f.planted = false
			f.step = -1
			f.last_want = want
			f.ball_world = want
			f.world_basis = want_basis
			f.under = maxf(root.origin.y + ON_FLOOR - want.y, 0.0)
			continue
		f.under = maxf(f.under - RISES, 0.0)
		var speed := 0.0 if f.last_want == Vector3.INF else (want - f.last_want).slide(Vector3.UP).length() * 60.0
		f.last_want = want
		var low := want.y - root.origin.y < LOW
		var at := want
		var basis := want_basis
		var stands := kicker == 1 - i and (until_contact > 0 or not other.planted)
		if stands:
			slack = STAND
			low = true
			if not f.planted and f.step < 0:
				# caught in mid-stride: down with it
				f.ticks = STAND_TICKS
				f.step = 0
				f.from = f.ball_world
		elif kicker == i and until_contact > 0 and f.planted:
			# pushes off from where it is, and not before the other one stands
			slack = INF
			low = low or not other.planted
		if moving and not attacking and f.step >= 0 and not f.sent:
			_let_go(f, root, want, want_basis)      # he walks off in the middle of it
		if f.step >= 0:
			f.step += 1
			var goal := want + on
			if stands:
				goal.y = minf(goal.y, root.origin.y + LOW * 0.5)
			if f.step > 1 and (on.distance_to(f.on) > LEAPS and not (attacking and until_contact in range(1, LAST_STEP)) or attacking and until_contact > _until_was + LAST_STEP):
				# another blow begins and will carry him on, or there is more time after all: from where the foot is, on to there
				f.ticks = want_ticks
				f.step = 1
				f.from = f.ball_world
			f.on = on
			var x := clampf(f.step / float(f.ticks), 0.0, 1.0)
			var s := x * x * (3.0 - 2.0 * x)
			var was := clampf((f.step - 1) / float(f.ticks), 0.0, 1.0)
			was = was * was * (3.0 - 2.0 * was)
			at = f.from.lerp(goal, s)
			at.y = maxf(at.y, root.origin.y + ON_FLOOR) + sin(x * PI) * maxf(clampf(f.from.distance_to(goal) * 0.3, 0.03, 0.1) - maxf(f.from.y - root.origin.y - LOW, 0.0), 0.0) * (0.5 if footwork else 1.0)
			# on from how it is now: from how it was, the short way round may be the other one by the time he has turned
			basis = f.world_basis.orthonormalized().slerp(want_basis, (s - was) / maxf(1.0 - was, 0.001))
			if f.step >= f.ticks:
				f.step = -1
				f.planted = low
				f.lock = goal
				f.sent = false
				f.offset = root.basis.inverse() * on
				f.twist = Quaternion.IDENTITY
				f.catches_up = CATCHES_UP + 1
				f.yaw = want_basis
		elif f.planted:
			var off := (want + on - f.lock).slide(Vector3.UP).length()
			var turned := f.yaw.y.angle_to(want_basis.y)
			_pivot(f, want_basis)
			if not low:
				_let_go(f, root, want, want_basis)
				at = f.ball_world
				basis = f.world_basis
			elif moving and off > slack:
				# walking on: the foot leaves the floor instead of holding the body back
				_let_go(f, root, want, want_basis)
				at = f.ball_world
				basis = f.world_basis
			elif off > slack or (not moving and turned > 0.7):
				# or the feet would cross
				var waits := footwork and not first and other.planted \
					and (root * sk.get_bone_global_pose(other.ball).origin + _on(sk, root, other, ahead) - other.lock).slide(Vector3.UP).length() > FIRST
				if n == 0 and other.planted and until_contact == HOLDS:
					# he waits with it drawn: the one left far behind goes first
					waits = (root * sk.get_bone_global_pose(other.ball).origin - other.lock).slide(Vector3.UP).length() > maxf(RUN, off)
				if other.step < 0 and not waits and not (stands and not other.planted) and not (attacking and until_contact in range(1, LAST_STEP) and not (storms and ahead.length() > LAST_M)):
					f.ticks = STAND_TICKS if stands else want_ticks
					f.step = 0
					f.from = f.lock
					f.planted = false
				at = Vector3(f.lock.x, want.y, f.lock.z)
				basis = _with_heading(want_basis, f.yaw)
				var pull := (want - f.lock).slide(Vector3.UP)
				if pull.length() > (RUN if storms else FAR_BEHIND) and attacking and until_contact >= LAST_STEP and f.planted:
					# a run, or carried far in on the blow: it leaves the floor before the other one lands
					f.ticks = want_ticks
					f.step = 0
					f.from = f.lock
					f.planted = false
				elif pull.length() > (FAR_BEHIND if attacking else 0.45):
					# out of reach: let the foot be dragged instead of stretching the leg
					f.lock += pull.normalized() * (pull.length() - (FAR_BEHIND if attacking else 0.45))
			else:
				at = Vector3(f.lock.x, want.y, f.lock.z)
				# heel lift and toe roll come from the clip, direction from where the foot was put down
				basis = _with_heading(want_basis, f.yaw)
		else:
			f.catches_up = maxi(f.catches_up - 1, 0)
			var left := smoothstep(0.0, 1.0, f.catches_up / float(CATCHES_UP + 1))
			at = want + root.basis * f.offset * left
			basis = root.basis * Basis(Quaternion.IDENTITY.slerp(f.twist, left)) * root.basis.inverse() * want_basis
			if low and (speed < 1.6 or not moving):
				f.planted = true
				f.lock = at
				f.yaw = basis
		if (stands or kicker == i) and f.planted:
			at.y = minf(at.y, root.origin.y + LOW * 0.5)
		if kicker == i and not f.planted:
			# the sole stops on what it meets
			at -= root.basis.z * maxf((at - root.origin).dot(root.basis.z) - wall + SOLE + CLOSING * until_contact, 0.0)
		at.y = maxf(at.y, root.origin.y + ON_FLOOR - f.under)
		f.ball_world = at
		f.world_basis = basis
		var inv := root.affine_inverse()
		var new_basis := (inv.basis * basis).orthonormalized()
		var ball_offset := ankle.basis.inverse() * (ball.origin - ankle.origin)
		_targets[i] = Transform3D(new_basis, inv * at - new_basis * ball_offset)
	_until_was = until_contact
	over = over.move_toward(_leans(sk, moving) if until_contact > LAST_STEP else Vector3.ZERO, LEANS.y)
	if not enabled:
		return
	sk.set_bone_pose_position(_hips, sk.get_bone_pose_position(_hips) + over)
	# a leg that cannot reach its foot first lifts the heel over the ball, then pulls the hips down
	for i in feet.size():
		_lift_heel(sk, feet[i], i)
	var drop := 0.0
	for i in feet.size():
		var f := feet[i]
		var hip := sk.get_bone_global_pose(f.upper).origin
		var knee := sk.get_bone_global_pose(f.lower).origin
		var leg := (hip.distance_to(knee) + knee.distance_to(sk.get_bone_global_pose(f.ankle).origin)) * 0.995
		var to := _targets[i].origin - hip
		var flat := to.slide(Vector3.UP).length()
		if to.length() > leg and flat < leg:
			drop = maxf(drop, -to.y - sqrt(leg * leg - flat * flat))
	if not _strikes:
		drop = move_toward(_drop, drop, EVENLY)      # his head and what he has in his hands go with every jerk of the hips
	_strikes = attacking and until_contact > 0
	_drop = minf(drop, sinks)
	if drop > 0.0:
		sk.set_bone_pose_position(_hips, sk.get_bone_pose_position(_hips) + Vector3.DOWN * minf(drop, 0.03 if moving else sinks))
	for i in feet.size():
		var f := feet[i]
		var hip := sk.get_bone_global_pose(f.upper).origin
		var knee := sk.get_bone_global_pose(f.lower).origin
		var straight := (hip + sk.get_bone_global_pose(f.ankle).origin) * 0.5
		var pole := (knee - straight) + Vector3(0.0, 0.02, 0.06) + _targets[i].basis.y * 0.08
		LimbIK.solve(sk, f.upper, f.lower, f.ankle, _targets[i].origin if f.planted else _short_of_straight(sk, f, _targets[i].origin), pole, _targets[i].basis)
		f.actual = root * sk.get_bone_global_pose(f.ball).origin


## Taking a step into a blow: over to the foot that stays. Walking, the clip has him over it already.
func _leans(sk: Skeleton3D, moving: bool) -> Vector3:
	if moving or not enabled or feet[0].planted == feet[1].planted or feet[0].sent or feet[1].sent:
		return Vector3.ZERO
	var stays := _targets[0 if feet[0].planted else 1].origin
	return (stays - sk.get_bone_global_pose(_hips).origin).slide(Vector3.UP).limit_length(LEANS.x)


## A knee snaps in the last bit before it is straight: a leg in the air gets there gradually and never all the way.
func _short_of_straight(sk: Skeleton3D, f: Foot, to: Vector3) -> Vector3:
	var hip := sk.get_bone_global_pose(f.upper).origin
	var knee := sk.get_bone_global_pose(f.lower).origin
	var leg := hip.distance_to(knee) + knee.distance_to(sk.get_bone_global_pose(f.ankle).origin)
	var past := hip.distance_to(to) - (leg - SOFT)
	if past <= 0.0:
		return to
	return hip + (to - hip).normalized() * (leg - SOFT * exp(-past / SOFT))


## Turned further than an ankle goes, a foot that stands comes round on its ball.
func _pivot(f: Foot, want: Basis) -> void:
	var turns := f.yaw.y.slide(Vector3.UP)
	var to := want.y.slide(Vector3.UP)
	if turns.length_squared() < 0.1 or to.length_squared() < 0.1:
		return
	var a := turns.signed_angle_to(to, Vector3.UP)
	f.yaw = Basis(Vector3.UP, signf(a) * clampf(absf(a) - ANKLE, 0.0, PIVOTS)) * f.yaw


## The foot leaves the floor, or the step it was in, and is where the pose has it a few ticks from now.
func _let_go(f: Foot, root: Transform3D, want: Vector3, want_basis: Basis) -> void:
	f.planted = false
	f.step = -1
	f.offset = root.basis.inverse() * (f.ball_world - want)       # a leg in the air goes round with him
	f.twist = (root.basis.inverse() * f.world_basis * want_basis.inverse() * root.basis).orthonormalized().get_rotation_quaternion()
	f.catches_up = CATCHES_UP + 1


## How far ahead of where the pose has it a foot is put down.
func _on(sk: Skeleton3D, root: Transform3D, f: Foot, ahead: Vector3) -> Vector3:
	var out := root.basis * (sk.get_bone_global_pose(f.ankle).origin - sk.get_bone_global_pose(_hips).origin)
	if ahead == Vector3.ZERO:
		return ahead
	var way := ahead.normalized()
	var aside := out.slide(Vector3.UP).slide(way).length()
	return ahead.limit_length(maxf(minf(STRIDE, sqrt(maxf(WIDE * WIDE - aside * aside, 0.0))) - out.dot(way), 0.0))


func _lift_heel(sk: Skeleton3D, f: Foot, i: int) -> void:
	var hip := sk.get_bone_global_pose(f.upper).origin
	var knee := sk.get_bone_global_pose(f.lower).origin
	var ankle := sk.get_bone_global_pose(f.ankle).origin
	var leg := (hip.distance_to(knee) + knee.distance_to(ankle)) * 0.985
	var t := _targets[i]
	var ahead := t.basis.y.slide(Vector3.UP)
	var ball := t.origin + t.basis * sk.get_bone_pose_position(f.ball)
	var want := 0.0
	if ahead.length() > 0.2 and (f.planted or f.step >= 0):
		var axis := Vector3.UP.cross(ahead.normalized())
		var most := HEEL_MAX - maxf(asin(clampf(-t.basis.y.normalized().y, -1.0, 1.0)) - 0.6, 0.0)
		while want < most and (ball + Basis(axis, want) * (t.origin - ball)).distance_to(hip) > leg:
			want += 0.05
	f.heel = move_toward(f.heel, want, HEEL_SPEED)
	if f.heel < 0.01 or ahead.length() <= 0.2:
		return
	var turn := Basis(Vector3.UP.cross(ahead.normalized()), f.heel)
	_targets[i] = Transform3D(turn * t.basis, ball + turn * (t.origin - ball))
	# the toes stay flat on the floor
	var flat := t.basis * sk.get_bone_pose(f.ball).basis
	sk.set_bone_pose_rotation(f.ball, ((turn * t.basis).inverse() * flat).get_rotation_quaternion())


static func _with_heading(want: Basis, planted: Basis) -> Basis:
	var a := want.y.slide(Vector3.UP)
	var b := planted.y.slide(Vector3.UP)
	if a.length_squared() < 0.1 or b.length_squared() < 0.1:
		# up on its toes a foot points at the floor and not ahead: which way it is turned shows from side to side
		a = want.x.slide(Vector3.UP)
		b = planted.x.slide(Vector3.UP)
	return Basis(Quaternion(a.normalized(), b.normalized())) * want
