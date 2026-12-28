class_name PropAnchor
extends RefCounted
## What holds a thing to the building: how long it takes to pull free, and how it shows on the way.

const RETURN_TICKS := 10
const JOLT_TICKS := 16
const JOLT_M := Vector2(0.024, 0.05)
const JOLT_NS := 3000.0            ## N·s to a metre of it
const GIVE_M := 0.03
const WALL_M := 0.3                ## no further than this from the bracket there is a wall for it to stay on
## What stands on the floor rocks: a little way over at the first heave, back again at HEAVE of the pull, then over its
## edge, ever faster, until it goes by itself. Degrees.
const HEAVE := 0.42
const ROCK := 1.8
const TIP := 4.5

var prop: Prop
var hold_ticks := 0
var ticks := 0.0
var pulling := false
var rest := Transform3D.IDENTITY
var pull_dir := Vector3.ZERO
var out := Vector3.ZERO           ## the way out of what it sits in; zero: along its own Z
var mount: Node3D
var _jolt := Vector3.ZERO        ## a blow it held against: how far out it comes at first, m,
var _jolts := 0                  ## and for how many ticks yet
var _mount_rest := Transform3D.IDENTITY
var _torn: Node3D                ## what is left on the wall, instead of the mount bent as a whole


func _init(p: Prop) -> void:
	prop = p
	rest = p.global_transform
	hold_ticks = roundi(p.def.anchor_hold_s * 60.0)            # ticks are always that long, also in slow motion
	mount = p.get_node_or_null("Mount") as Node3D
	if mount:
		_mount_rest = mount.transform
	_torn = p.get_node_or_null("Torn") as Node3D


func progress() -> float:
	return clampf(ticks / maxf(hold_ticks, 1.0), 0.0, 1.0)


## One tick of pulling. True when it lets go.
func pull(dir: Vector3) -> bool:
	pulling = true
	pull_dir = dir
	ticks += 1.0
	return ticks >= hold_ticks


## Struck, and it holds: it starts out from there and shivers.
func jolt(way: Vector3, ns: float) -> void:
	_jolt = way.slide(Vector3.UP).normalized() * -clampf(ns / JOLT_NS, JOLT_M.x, JOLT_M.y)
	_jolts = JOLT_TICKS


## Every tick: show the strain, or fall back when nobody pulls.
func tick() -> void:
	var off := ticks > 0.0
	if not pulling and ticks > 0.0:
		ticks = maxf(ticks - hold_ticks / float(RETURN_TICKS), 0.0)
	var k := progress()
	if off or prop.state == Defs.PropState.STRAINING:
		var shake := sin(ticks * 2.4) * 0.004 * k
		var out := pull_dir * (GIVE_M * k * k) + pull_dir.cross(Vector3.UP) * shake
		if prop.def.grip == Defs.Grip.PUSH:
			out = pull_dir.cross(Vector3.UP) * shake
		prop.global_transform = Transform3D(rest.basis * Basis(Vector3.FORWARD, sin(ticks * 1.7) * 0.02 * k), rest.origin + out)
		if prop.def.grip == Defs.Grip.PUSH:
			var over := ROCK * sin(minf(k / HEAVE, 1.0) * PI) + TIP * pow(maxf(k - HEAVE, 0.0) / (1.0 - HEAVE), 2.0)
			var foot := rest.origin - rest.basis.y * prop.height * 0.5 + pull_dir * prop.bounds().size.z * 0.5
			var tip := Basis(Vector3.UP.cross(pull_dir).normalized(), deg_to_rad(over)) if pull_dir != Vector3.ZERO else Basis.IDENTITY
			prop.global_transform = Transform3D(tip * prop.global_basis, foot + tip * (prop.global_position - foot))
		if mount and _torn:
			# screwed fast: only the clips give, outwards with the thing
			var wall := (mount as MeshInstance3D).mesh.get_aabb().position.z
			var give := 1.0 - GIVE_M * k * k / wall
			mount.global_transform = rest * _mount_rest * Transform3D(Basis.from_scale(Vector3(1.0, 1.0, give)), Vector3(0.0, 0.0, wall * (1.0 - give)))
		elif mount:
			mount.transform = _mount_rest * Transform3D(Basis(Vector3.RIGHT, 0.25 * k * k), Vector3.ZERO)
	if _jolts > 0:
		_jolts -= 1
		var x := _jolts / float(JOLT_TICKS)
		var on := _jolt * x * x * cos((1.0 - x) * 14.0)
		var at := prop.global_transform if off else rest
		prop.global_transform = Transform3D(Basis(Vector3.UP.cross(on).normalized(), on.length() * 1.2) * at.basis if on.length() > 0.0001 else at.basis, at.origin + on)
	pulling = false


## The bracket stays on the wall, bent, or what is left of it with the holes it was torn out of.
func leave_mount(parent: Node3D) -> void:
	if mount == null:
		return
	var at := Transform3D(rest.basis, rest.origin) * _mount_rest
	var ray := PhysicsRayQueryParameters3D.create(at.origin + rest.basis.z * WALL_M, at.origin - rest.basis.z * WALL_M, Layers.WORLD)
	if prop.get_world_3d().direct_space_state.intersect_ray(ray).is_empty():
		mount.queue_free()              # it was on no wall: it would hang in the air
		mount = null
		return
	if _torn:
		mount.free()
		mount = null
		_torn.reparent(parent)
		_torn.global_transform = rest
		_torn.visible = true
		_torn.add_to_group("torn")
		_torn.reset_physics_interpolation()
		return
	mount.get_parent().remove_child(mount)
	parent.add_child(mount)
	mount.global_transform = at * Transform3D(Basis(Vector3.RIGHT, 0.45), Vector3.ZERO)
	mount.reset_physics_interpolation()
	mount = null
