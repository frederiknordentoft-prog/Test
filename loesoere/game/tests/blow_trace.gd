class_name BlowTrace
extends RefCounted
## Follows one blow tick by tick: how fast what was hit, the head and the hips of the one it landed on go, and how fast the
## hand and the thing that struck him. For t04, and for anybody who wants the numbers (`line()`).

const HEAD_M := 0.1                   ## the middle of the player's head above the joint of it
const STATUE_MS := Vector2(1.0, 2.0)  ## hips and head
const STILL_MS := 0.12                ## less than 2 mm in a tick is standing still

var e: HitEvent                       ## the first blow that landed; null: none did
var bone := &""                       ## what it hit
var hit := -1                         ## the row of the tick it landed on
var rows: Array[Dictionary] = []      ## name -> where it is, one row a tick
var _from: Actor
var _to: Actor
var _thing := 0                       ## instance id: it may go to pieces meanwhile


func _init(from: Actor, to: Actor) -> void:
	_from = from
	_to = to
	if from.held:
		_thing = from.held.get_instance_id()
	Events.hit_landed.connect(_land)


func _land(what: HitEvent) -> void:
	if what.victim == _to and e == null:
		e = what
		bone = what.bone


func done() -> void:
	Events.hit_landed.disconnect(_land)


## Called at the end of every tick (TestCase.watch).
func look() -> void:
	var row := {"head": _at(_to, &"Head"), "hips": _at(_to, &"Hips")}
	for n: StringName in [&"LeftUpperArm", &"LeftLowerArm", &"RightUpperArm", &"RightLowerArm", &"LeftUpperLeg", &"RightUpperLeg", &"LeftLowerLeg", &"RightLowerLeg", &"UpperChest", &"Chest", &"Spine"]:
		row[n] = _at(_to, n)
	for n: StringName in [&"Hips", &"Head"]:
		row["his " + n] = _at(_from, n)
	row["hand"] = _at(_from, _from._striking_bone() if _from.runner.active() else &"RightHand")
	var p := instance_from_id(_thing) as Prop if _thing else null
	if p and p.state != Defs.PropState.BROKEN:
		# the middle of it, and its far end when it is in the hands
		var at := _from.body.prop_world if _from.held == p else p.global_transform
		row["thing"] = at * p.center_of_mass
	if e and hit < 0:
		hit = rows.size()
	rows.append(row)


## Where the middle of that part of him is now, as it is drawn: from the pose, or where his physics has it.
static func _at(a: Actor, n: StringName) -> Vector3:
	var o := a as Opponent
	var pb := o.ragdoll.bones.get(String(n)) as PhysicalBone3D if o else null
	if pb == null:
		return a.body.bone_world(n) * (Vector3.UP * HEAD_M if n == &"Head" else Vector3.ZERO)
	return (a.body.bone_world(n) * pb.body_offset).origin if o.ragdoll.kinematic.has(String(n)) else pb.global_position


func key() -> Variant:
	return "head" if bone in [&"Head", &""] else "hips" if bone == &"Hips" else bone


## m/s from the tick before to tick `t` after the one it landed on; -1: gone.
func speed(what: Variant, t: int) -> float:
	var i := hit + t
	if i < 1 or i >= rows.size() or not rows[i].has(what) or not rows[i - 1].has(what):
		return -1.0
	return (rows[i][what] as Vector3).distance_to(rows[i - 1][what]) * 60.0


## Of those ticks, how many it stands still in.
func still(what: Variant, from: int, to: int) -> int:
	var n := 0
	for t in range(from, to + 1):
		var v := speed(what, t)
		n += int(v >= 0.0 and v < STILL_MS)
	return n


## Of those ticks, how many in a row the one who struck stands there like a statue, hips and head, and the thing in his hands goes slower than `under`.
func statue(from: int, to: int, under := INF) -> int:
	var n := 0
	var most := 0
	for t in range(from, to + 1):
		n = n + 1 if speed("his Hips", t) < STATUE_MS.x and speed("his Head", t) < STATUE_MS.y and speed("thing", t) < under else 0
		most = maxi(most, n)
	return most


## How often what goes at these speeds all but stops and gets going again: to under a fifth of what it did before, and over three times that.
static func halts(v: PackedFloat32Array) -> int:
	var n := 0
	var high := v[0]
	var low := INF
	for x in v:
		if low == INF:
			high = maxf(high, x)
			if x < high * 0.2:
				low = x
		else:
			low = minf(low, x)
			if x > maxf(low, 0.5) * 3.0:
				n += 1
				high = x
				low = INF
	return n


## m along `way` from the tick before the blow to `t` ticks after it.
func gone(what: Variant, t: int, way: Vector3) -> float:
	return ((rows[mini(hit + t, rows.size() - 1)][what] as Vector3) - (rows[hit - 1][what] as Vector3)).dot(way)


func line(what: Variant, from := -2, to := 14) -> String:
	var s := PackedStringArray()
	for t in range(from, to + 1):
		s.append("%.1f" % speed(what, t))
	s[-from] = "[" + s[-from] + "]"
	return " ".join(s)
