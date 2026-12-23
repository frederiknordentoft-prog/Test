class_name HitEvent
extends RefCounted
var attacker: Node3D
var victim: Node3D
var prop: Node3D          ## null ved næver og spark
var bone: StringName      ## ramt knogle i SkeletonProfileHumanoid
var point := Vector3.ZERO
var direction := Vector3.ZERO
var impulse_ns := 0.0
var hitstop := 0
var jet := false          ## what came out of the thing hit him, not the thing itself
