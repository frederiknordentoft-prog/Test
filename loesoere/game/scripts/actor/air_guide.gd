class_name AirGuide
extends RefCounted
## Thrown through the air he is no plank: from the moment he is heaved off the floor his legs kick and his arms grab at nothing, by
## his own muscles ("thrown" in PoseLib), until he meets something or comes near the floor. Then he falls as anybody does.

const TONE := {"legs": 1.0, "arms": 1.0, "spine": 0.5, "head": 0.4}
const APART := 0.55             ## while the hands still have his trunk, how far ahead and behind his thighs get, radians
const APART_S := 0.13           ## and in how long
var _doll: ActiveRagdoll
var _clip: ClipLibrary.Clip
var _left := false              ## his right leg leads
var _t := 0.0
var _bones := PackedInt32Array()
var _pose: Array[Quaternion] = []
var _own := {}                  ## what his muscles went for before


## No two throws need look alike: which leg he leads with comes from where he is when it begins.
func _init(doll: ActiveRagdoll, at: Vector3) -> void:
	_doll = doll
	_left = hash(at.snappedf(0.01)) % 2 == 0
	_clip = ClipLibrary.get_clip("thrown", _left)
	_own = doll._snapshot.duplicate()
	_bones = PackedInt32Array(range(doll.skeleton.get_bone_count()))
	for i in _bones:
		_pose.append(doll.skeleton.get_bone_rest(i).basis.get_rotation_quaternion())


func step(delta: float) -> void:
	_t += delta
	_clip.sample(fposmod(_t, _clip.length), _pose, _bones)
	for i in _bones:                 # a bone comes after the one it sits on
		var on := _doll.skeleton.get_bone_parent(i)
		_doll._snapshot[i] = (_doll._snapshot[on] as Transform3D if on >= 0 else Transform3D.IDENTITY) * Transform3D(Basis(_pose[i]), Vector3.ZERO)
	for n: String in _doll.bones:
		_doll.tone[n] = TONE.get(_doll._group[n], 0.0)


## How far that thigh is ahead of him, radians.
func ahead(thigh: String) -> float:
	return smoothstep(0.0, APART_S, _t) * APART * (1.0 if thigh.begins_with("Left") != _left else -1.0)


## Limp again.
func done() -> void:
	_doll._snapshot = _own
	for n: String in _doll.bones:
		_doll.tone[n] = 0.0
