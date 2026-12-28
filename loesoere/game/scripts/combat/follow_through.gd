class_name FollowThrough
extends RefCounted
## Where in its clip a blow is after it has landed. The clips say which way the thing goes but not how fast: they come to rest in
## every key pose. Here it is told by how far the thing itself goes, tick by tick. What it struck takes a part of its speed at
## once, never all of it; with the rest it runs out, evenly slower, to where it turns, and from there he brings it back in one go.

const KEEPS := Vector2(0.45, 0.85) ## of the speed of the swing so much is left the tick after: from what weighs like a man, and from what weighs nothing
const BOUNCE := 0.3                ## where it has no way to run out it comes back this fast
const TURNS := 0.55                ## it turns no later than after so much of the time there is
const PRESSES := 0.3               ## up against him it still goes on as fast as this
const CREEPS := 0.12               ## and slower than this it is not before it turns
const PICKS_UP := 0.1              ## held back meanwhile it gets no more than this of it back in a tick
const AFTER := 1.25                ## he has himself again before it is all the way back: it goes the last bit while he does the next thing
const PACE := 0.6                  ## the pose moves on too where the thing hardly does: a second of the clip counts for so many metres
const STEP_S := 1.0 / 240.0
const NO_WAY_M := 0.05             ## shorter than this it does not run out at all

var at := 0.0                      ## s in the clip
var _from := 0.0
var _way := PackedFloat32Array()   ## how far the thing has gone since it landed, m, STEP_S apart
var _out := 0.0                    ## and how much of that it is until it turns
var _first := 0.0                  ## its speed the tick after it landed, m a tick,
var _fast := 0.0                   ## its speed when it landed, m a tick, and what that is for a second of the clip
var _fast_s := 0.0
var _springs := false
var _v := 0.0                      ## and now
var _gets := 0.0                   ## how much of it he gives it a tick on the way back
var _gone := 0.0
var _runs := 0.0                   ## ticks until it turns,
var _left := 0.0                   ## and until it is back


## `swung`: how far it went in the last tick of the swing, m, as he sees it. `gives`: 0 for what stops it like a man does, 1 for
## what does not stop it at all. `ticks`: from the contact to the end.
func _init(clip: ClipLibrary.Clip, thing: Prop, left: bool, d: AttackDef, swung: Vector3, gives: float, ticks: int) -> void:
	_from = d.clip_contact_s
	at = _from
	_left = ticks * AFTER
	var mid := thing.grip_a(left).affine_inverse() * thing.center_of_mass
	var is_at := clip.prop(_from) * mid
	_fast = swung.length()
	_fast_s = _fast / ((d.clip_contact_s - d.clip_swing_s) / d.swing)
	var far := 0.0
	var turned := false
	_way.append(0.0)
	for i in ceili((d.clip_end_s - _from) / STEP_S):
		var next := clip.prop(minf(_from + (i + 1) * STEP_S, d.clip_end_s)) * mid
		var step := next - is_at
		if step.length() > 0.0005:
			turned = turned or step.dot(swung) < 0.0
			swung = step               # round in an arc it goes on; there and back again it does not
		far += step.length() + PACE * STEP_S
		_way.append(far)
		if not turned:
			_out = far
		is_at = next
	_first = _fast * lerpf(KEEPS.x, KEEPS.y, gives)
	_v = _first
	_runs = minf(2.0 * _out / _first, ticks * TURNS)
	if _out < NO_WAY_M:
		_out = 0.0
		_v = _fast * BOUNCE


## A tick on.
func step() -> void:
	_left = maxf(_left - 1.0, 1.0)
	if _springs:
		at -= _v
		_v *= 1.0 - 1.0 / _left
		return
	if _gone < _out:
		_runs = maxf(_runs - 1.0, 1.0)
		_v = maxf(minf(minf(_v + _first * PICKS_UP, _first), 2.0 * (_out - _gone) / (_runs + 1.0)), _first * CREEPS)
	else:
		var back := _way[-1] - _gone
		if _gets == 0.0:
			_v = _v if _out == 0.0 else _first * CREEPS
			_gets = 8.0 * back / (_left * _left)
		_v = minf(minf(_v + _gets, 2.0 * back / _left), maxf(_first, _v))
	_go_to(_gone + _v)


## Somebody is in its way, `share` of the way on it was to go in this tick. It presses him on before it: held up, never stopped.
func presses(share: float) -> void:
	var was := _gone - _v
	_v = clampf(_v * share, minf(_v, _fast * PRESSES), _v)
	_go_to(was + _v)


## It comes no further, and springs back off him the way it came.
func springs_off() -> void:
	_springs = true
	_go_to(_gone - _v)
	_v = _fast * BOUNCE / _fast_s
	at -= _v


func _go_to(m: float) -> void:
	_gone = minf(m, _way[-1])
	var i := clampi(_way.bsearch(_gone), 1, _way.size() - 1)
	at = _from + (i - 1 + clampf(inverse_lerp(_way[i - 1], _way[i], _gone), 0.0, 1.0)) * STEP_S
