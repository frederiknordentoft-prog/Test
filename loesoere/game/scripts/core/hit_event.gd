class_name HitEvent
extends RefCounted
var attacker: Node3D
var victim: Node3D
var prop: Node3D:         ## null ved næver og spark
	set(p):
		prop = p
		kg = (p as RigidBody3D).mass if p else 0.0
		tears = (p as Prop).def.tears if p is Prop else 1.0
var kg := 0.0             ## what it weighs: a pot is in pieces before he falls from it
var met: Node3D           ## what he held up before him that it landed on; null: on himself
var bone: StringName      ## ramt knogle i SkeletonProfileHumanoid
var point := Vector3.ZERO
var touch := Vector3.INF  ## where a thing in the hands lies against him, for what is seen; INF: at `point`
var aimed_high := false   ## it went for his head and got there
var meant := false        ## and that was what whoever did it pointed at
var across := false        ## swung at him by hands that are still on it, and not down from above
var direction := Vector3.ZERO
var swing := Vector3.ZERO  ## how the thing in the hands went through that point, m/s; zero without one
var impulse_ns := 0.0     ## what moves him
var hurt := 1.0           ## and how much worse than that it is for him: what it was and where it landed
var moves := 0.0          ## how much it moves him when that is more than it hurts
var into_him := 1.0       ## of that so much stayed in him; the rest sent the thing back and over, and hurts nobody
var flew := false         ## it was let go of and came by itself
var burns := false        ## fire: nothing is knocked out of him or it
var startles := 0.0       ## and this on top, N·s, when it is a thing he has not been struck with before
var power := 1.0          ## how much harder it was for having been held back; already in impulse_ns
var hitstop := 0          ## so many ticks the one who struck and his thing are slowed down by it. The one who is hit never is held
var delay := 0            ## ticks until it gets to him (a wave through the floor); until then he goes on with what he was doing
var jet := false          ## what came out of the thing hit him, not the thing itself
var grinds := false       ## one of many small bites of something that runs: he shakes, and nobody is held or thrown by it
var blast := false        ## it went off beside him: neither a thing nor a fist
var tears := 1.0          ## how much more easily than its weight it takes a limb off
var shot := false         ## a bullet out of the thing and not the thing itself: `hurt` says how hard it is, also on what is no robot
var hurls := 0.0          ## when he goes down from it he leaves the floor this fast, m/s
var stopped := false      ## he turned it aside, or what he held up took it: nothing that the thing does to people gets to him


## What it takes out of him, N·s.
func harm_ns() -> float:
	return impulse_ns * hurt * into_him + startles


## And what it is worth by itself: that says whether he goes down and lets go of what he has.
func blow_ns() -> float:
	return impulse_ns * (maxf(moves, 1.0) if shot else maxf(hurt, moves)) * into_him      # a bullet is quick: it hurts far more than it moves him


## Which way it drives him (world, level, of length 1): a thing takes him along with it, a fist sends him where the arm does.
func way() -> Vector3:
	var fist := Actor.fist_of(self)
	return fist.drives(direction) if fist else (swing.slide(Vector3.UP).normalized() + direction * 0.4).slide(Vector3.UP).normalized()


## Where what is beaten out of him comes from.
func seen_at() -> Vector3:
	return touch if touch.is_finite() else point
