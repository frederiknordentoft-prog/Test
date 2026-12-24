class_name HitEvent
extends RefCounted
var attacker: Node3D
var victim: Node3D
var prop: Node3D:         ## null ved næver og spark
	set(p):
		prop = p
		kg = (p as RigidBody3D).mass if p else 0.0
var kg := 0.0             ## what it weighs: a pot is in pieces before he falls from it
var bone: StringName      ## ramt knogle i SkeletonProfileHumanoid
var point := Vector3.ZERO
var touch := Vector3.INF  ## where a thing in the hands lies against him, for what is seen; INF: at `point`
var direction := Vector3.ZERO
var swing := Vector3.ZERO  ## how the thing in the hands went through that point, m/s; zero without one
var impulse_ns := 0.0
var hitstop := 0
var jet := false          ## what came out of the thing hit him, not the thing itself


## Where what is beaten out of him comes from.
func seen_at() -> Vector3:
	return touch if touch.is_finite() else point
