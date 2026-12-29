class_name PropKit
extends RefCounted
## Builds a thing out of simple shapes and bakes it: one mesh per layer, one surface per material. Used by the
## props/<id>/build.gd files. Metres, +Y up, the thing standing as it stands in the room; the origin is its middle.
##
##   k.box(size, at, color, {rot, metal, rough, bevel})     k.cyl(radius, height, at, color, {rot, top, metal, rough})
##   k.ball(radius, at, color, {squash})                     k.solid_box(size, at, rot)  k.solid_cyl(radius, height, at, rot)
##   k.grip_a(at, thumb, palm)  k.grip_b(at, thumb, palm)    thumb: along the handle, palm: from the palm into the thing
##   k.part(1, at, rot)                                       where breaks_into[0] appears
##   k.wear() / k.mount() / k.torn() / k.main()               what follows is only shown worn / stays on the wall / is left there instead of the mount when it is torn off / normal
##   k.stack(3)                                              what follows is the third piece from the bottom: gone when fewer are left (STACK)
##   k.chain(from, to, r)                                    what follows is a ball `r` big, hanging in a chain from there
##   k.motor(sound, at, way)  k.blade(at, way, long)  k.disc(at, axis)  k.teeth(1)     what runs, what bites, what goes round
##   k.piece(size, at, color, {...})                          in build_broken: a small loose piece

var root: Node3D
var _layers := {}
var _layer := "Mesh"
var _n := 0


func _init(prop_root: Node3D) -> void:
	root = prop_root


func main() -> void: _layer = "Mesh"
func wear() -> void: _layer = "Wear"
func mount() -> void: _layer = "Mount"
func torn() -> void: _layer = "Torn"
func stack(n: int) -> void: _layer = "Stack%d" % n


## A chain from the top of a shaft to a ball `r` big, stretched out as it lies; what is built after this is the ball. See ChainBall.
func chain(from: Vector3, to: Vector3, r: float) -> void:
	_grip("Chain", from, to - from, Vector3.BACK)
	var ends := root.get_node("Chain")
	ends.set_meta(&"long", from.distance_to(to))
	ends.set_meta(&"r", r)
	_layer = "Ball"


## It has a motor (see Motor): `sound`: motor or whine; one that `smokes` does so from `at`, along `way`.
func motor(sound: String, at: Vector3, way: Vector3, smokes := true) -> void:
	_grip("Motor", at, way, Vector3.BACK if absf(way.normalized().z) < 0.9 else Vector3.UP)
	root.get_node("Motor").set_meta(&"sound", sound)
	root.get_node("Motor").set_meta(&"smokes", smokes)


## What follows is a disc that goes round `axis` through `at` while the motor runs.
func disc(at: Vector3, axis: Vector3) -> void:
	_grip("Axle", at, axis, Vector3.BACK if absf(axis.normalized().z) < 0.9 else Vector3.UP)
	_layer = "Disc"


## What follows is every other tooth of a chain (1 or 2): they are seen by turns while the motor runs.
func teeth(n: int) -> void: _layer = "Teeth%d" % n


## What follows goes back along the barrel at every shot: a slide, a pump. See GUN.
func slide() -> void: _layer = "Slide"


## Where it bites (SAW): from `at`, `long` m on along `way`.
func blade(at: Vector3, way: Vector3, long: float) -> void:
	nozzle(at, way)
	root.get_node("Nozzle").set_meta(&"long", long)


func box(size: Vector3, at: Vector3, color: Color, o := {}) -> void:
	_add(_bevel_box(size, float(o.get("bevel", minf(minf(size.x, size.y), size.z) * 0.18))), at, color, o)


func cyl(radius: float, height: float, at: Vector3, color: Color, o := {}) -> void:
	var m := CylinderMesh.new()
	m.bottom_radius = radius
	m.top_radius = float(o.get("top", radius))
	m.height = height
	m.radial_segments = int(o.get("sides", 20 if radius > 0.03 else 10))
	m.rings = 1
	_add(m, at, color, o)


func ball(radius: float, at: Vector3, color: Color, o := {}) -> void:
	var m := SphereMesh.new()
	m.radius = radius
	m.height = radius * 2.0
	m.radial_segments = 18
	m.rings = 10
	var scale: Vector3 = o.get("squash", Vector3.ONE)
	_add(m, at, color, o, scale)


## A ring lying flat, like a rim or a tyre.
func ring(outer: float, thick: float, at: Vector3, color: Color, o := {}) -> void:
	var m := TorusMesh.new()
	m.outer_radius = outer
	m.inner_radius = outer - thick
	m.rings = 24
	m.ring_segments = 10
	_add(m, at, color, o)


## A rod between two points.
func rod(a: Vector3, b: Vector3, radius: float, color: Color, o := {}) -> void:
	var d := b - a
	var q := Basis(Quaternion(Vector3.UP, d.normalized())) if absf(d.normalized().y) < 0.9999 else Basis.IDENTITY
	var m := CylinderMesh.new()
	m.bottom_radius = radius
	m.top_radius = float(o.get("top", radius))
	m.height = d.length()
	m.radial_segments = 10
	m.rings = 1
	_put(m, Transform3D(q, (a + b) * 0.5), color, o)


func leaf(from: Vector3, to: Vector3, width: float, color: Color) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var along := to - from
	var side := along.cross(Vector3.UP)
	side = (side.normalized() if side.length() > 0.01 else Vector3.RIGHT) * width * 0.5
	var mid := from.lerp(to, 0.5) + Vector3.UP * width * 0.35
	for s: float in [1.0, -1.0]:
		var v := [from, mid + side * s, to, from, to, mid - side * s] if s > 0.0 else [from, to, mid + side * -s, from, mid - side * -s, to]
		var nn := along.cross(side).normalized() * s
		for p: Vector3 in v:
			st.set_normal(nn if nn.y * s > 0.0 else -nn)
			st.add_vertex(p + nn * 0.001)
	_put(st.commit(), Transform3D.IDENTITY, color, {"rough": 0.7})


## A hole in the plaster, seen from +Z: a ragged edge of bare plaster round what is behind it, and cracks out from it.
func hole(radius: float, at: Vector3, seed_no: int) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_no
	for layer: Array in [[1.0, 0.0, Color(0.82, 0.79, 0.73)], [0.66, 0.002, Color(0.2, 0.17, 0.15)]]:
		var edge: Array[Vector3] = []
		for i in 13:
			edge.append(Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 13.0) * radius * float(layer[0]) * rng.randf_range(0.7, 1.25))
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		for i in 13:
			_tri(st, Vector3.ZERO, edge[i], edge[(i + 1) % 13], Vector3.BACK)
		_put(st.commit(), Transform3D(Basis.IDENTITY, at + Vector3.BACK * float(layer[1])), layer[2], {"rough": 1.0})
	for i in 4:
		var way := Vector3.RIGHT.rotated(Vector3.BACK, TAU * (i + rng.randf_range(0.1, 0.9)) / 4.0)
		var side := way.cross(Vector3.BACK) * 0.006
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var bend := way * radius * 1.5 + side * rng.randf_range(-5.0, 5.0)
		_tri(st, way * radius * 0.5 - side, way * radius * 0.5 + side, bend, Vector3.BACK)
		_tri(st, bend - side * 0.6, bend + side * 0.6, bend + way.rotated(Vector3.BACK, rng.randf_range(-0.7, 0.7)) * radius * 0.7, Vector3.BACK)
		_put(st.commit(), Transform3D(Basis.IDENTITY, at + Vector3.BACK * 0.001), Color(0.3, 0.29, 0.28), {"rough": 1.0})


func solid_box(size: Vector3, at := Vector3.ZERO, rot := Vector3.ZERO) -> void:
	var s := BoxShape3D.new()
	s.size = size
	_solid(s, at, rot)


func solid_cyl(radius: float, height: float, at := Vector3.ZERO, rot := Vector3.ZERO) -> void:
	var s := CylinderShape3D.new()
	s.radius = radius
	s.height = height
	_solid(s, at, rot)


func solid_ball(radius: float, at := Vector3.ZERO) -> void:
	var s := SphereShape3D.new()
	s.radius = radius
	_solid(s, at, Vector3.ZERO)


func grip_a(at: Vector3, thumb: Vector3, palm: Vector3) -> void: _grip("GripA", at, thumb, palm)
func grip_b(at: Vector3, thumb: Vector3, palm: Vector3) -> void: _grip("GripB", at, thumb, palm)


## A hose from `valve` (leaving along +X) to a horn that hangs with its mouth the way `mouth` points, and the lever the
## thing hangs from while it is used. See Hose.
func hose(valve: Vector3, horn: Vector3, mouth: Vector3, lever: Vector3) -> void:
	_grip("Valve", valve, Vector3.UP, Vector3.BACK)
	_grip("Horn", horn, mouth, Vector3.BACK)
	_grip("Lever", lever, Vector3.BACK, Vector3.RIGHT)


## Where the jet of a thing without a hose comes out (SPRAY), and which way: the way the hand points it, so +Z of the palm's grip or along the pole.
func nozzle(at: Vector3, way: Vector3) -> void:
	_grip("Nozzle", at, way, Vector3.BACK if absf(way.normalized().z) < 0.9 else Vector3.UP)


## The opening of what goes over a head (HOOD), `out` of it. Not needed when it is up, or when the thing is flat.
func opening(at: Vector3, out: Vector3) -> void:
	_grip("Hole", at, out, Vector3.BACK if absf(out.normalized().z) < 0.9 else Vector3.UP)


## What goes in first (STICK), `way` in. Not needed when it is the far end of the handle.
func point(at: Vector3, way: Vector3) -> void:
	_grip("Point", at, way, Vector3.BACK if absf(way.normalized().z) < 0.9 else Vector3.UP)


## It is a cord itself, and has none hanging after it (TETHER).
func no_tail() -> void:
	root.set_meta(&"no_tail", true)


func part(n: int, at: Vector3, rot := Vector3.ZERO) -> void:
	var m := Marker3D.new()
	m.name = "Part%d" % n
	m.transform = Transform3D(_e(rot), at)
	_own(m, root)


func center_of_mass(at: Vector3) -> void:
	var b := root as RigidBody3D
	b.center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	b.center_of_mass = at


## For build_broken: one loose piece with its own body.
func piece(size: Vector3, at: Vector3, color: Color, o := {}) -> void:
	_n += 1
	var b := RigidBody3D.new()
	b.name = "Piece%d" % _n
	b.mass = maxf(size.x * size.y * size.z * 700.0, 0.03)
	b.transform = Transform3D(_e(o.get("rot", Vector3.ZERO)), at)
	b.can_sleep = true
	_own(b, root)
	var mi := MeshInstance3D.new()
	var m := _bevel_box(size, minf(minf(size.x, size.y), size.z) * 0.15)
	m.surface_set_material(0, _material(color, o))
	mi.mesh = m
	mi.name = "Mesh"
	_own(mi, b)
	var c := CollisionShape3D.new()
	var s := BoxShape3D.new()
	s.size = size.max(Vector3.ONE * 0.02)
	c.shape = s
	c.name = "Shape"
	_own(c, b)


## Call once at the end: turns the collected shapes into meshes.
func bake() -> void:
	for l: String in _layers:
		var mesh := ArrayMesh.new()
		for key: String in _layers[l]:
			var e: Dictionary = _layers[l][key]
			(e["st"] as SurfaceTool).commit(mesh)
			mesh.surface_set_material(mesh.get_surface_count() - 1, e["mat"])
		var mi := MeshInstance3D.new()
		mi.mesh = mesh
		mi.name = l
		mi.visible = not l in ["Wear", "Torn"]
		_own(mi, root)


func _grip(n: String, at: Vector3, thumb: Vector3, palm: Vector3) -> void:
	var y := thumb.normalized()
	var z := palm.slide(y).normalized()
	var m := Marker3D.new()
	m.name = n
	m.transform = Transform3D(Basis(y.cross(z), y, z), at)
	_own(m, root)


func _solid(s: Shape3D, at: Vector3, rot: Vector3) -> void:
	var c := CollisionShape3D.new()
	c.shape = s
	c.transform = Transform3D(_e(rot), at)
	_n += 1
	c.name = "Shape%d" % _n
	_own(c, root)


func _own(n: Node, parent: Node) -> void:
	parent.add_child(n)
	n.owner = root


func _e(deg: Vector3) -> Basis:
	return Basis.from_euler(deg * PI / 180.0)


func _add(m: Mesh, at: Vector3, color: Color, o: Dictionary, scale := Vector3.ONE) -> void:
	_put(m, Transform3D(_e(o.get("rot", Vector3.ZERO)).scaled_local(scale), at), color, o)


func _put(m: Mesh, xf: Transform3D, color: Color, o: Dictionary) -> void:
	var key := "%s|%s|%s|%s|%s" % [color.to_html(), o.get("metal", 0.0), o.get("rough", 0.75), o.get("alpha", 1.0), o.get("glow", 0.0)]
	if not _layers.has(_layer):
		_layers[_layer] = {}
	if not _layers[_layer].has(key):
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		_layers[_layer][key] = {"st": st, "mat": _material(color, o)}
	var whole := SurfaceTool.new()          # shapes with and without an index do not mix in one surface: the ones without are never drawn
	whole.create_from(m, 0)
	whole.index()
	(_layers[_layer][key]["st"] as SurfaceTool).append_from(whole.commit(), 0, xf)


func _material(color: Color, o: Dictionary) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.metallic = float(o.get("metal", 0.0))
	m.roughness = float(o.get("rough", 0.75))
	if o.has("alpha"):
		m.albedo_color.a = float(o["alpha"])
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if o.has("glow"):
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = float(o["glow"])
	return m


## A box with chamfered edges, so it catches the light like a made thing.
static func _bevel_box(size: Vector3, bevel: float) -> ArrayMesh:
	var h := size * 0.5
	var b := minf(bevel, minf(minf(h.x, h.y), h.z) * 0.9)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var axes := [Vector3.RIGHT, Vector3.UP, Vector3.BACK]
	for i in 3:
		var n: Vector3 = axes[i]
		var u: Vector3 = axes[(i + 1) % 3]
		var v: Vector3 = axes[(i + 2) % 3]
		for s: float in [1.0, -1.0]:
			var c := n * h[i] * s
			var eu := u * (h[(i + 1) % 3] - b)
			var ev := v * (h[(i + 2) % 3] - b)
			_quad(st, [c - eu - ev, c + eu - ev, c + eu + ev, c - eu + ev], n * s)
			for t: float in [1.0, -1.0]:
				# the chamfer between this face and the next axis' face
				var c2 := u * h[(i + 1) % 3] * t
				var en := n * (h[i] - b) * s
				var a1 := c + eu * t - ev
				var a2 := c + eu * t + ev
				var b1 := c2 + en - ev
				var b2 := c2 + en + ev
				_quad(st, [a1, a2, b2, b1], (n * s + u * t).normalized())
	for sx: float in [1.0, -1.0]:
		for sy: float in [1.0, -1.0]:
			for sz: float in [1.0, -1.0]:
				var i1 := Vector3(h.x * sx, (h.y - b) * sy, (h.z - b) * sz)
				var i2 := Vector3((h.x - b) * sx, h.y * sy, (h.z - b) * sz)
				var i3 := Vector3((h.x - b) * sx, (h.y - b) * sy, h.z * sz)
				_tri(st, i1, i2, i3, Vector3(sx, sy, sz).normalized())
	return st.commit()


static func _quad(st: SurfaceTool, p: Array, n: Vector3) -> void:
	_tri(st, p[0], p[1], p[2], n)
	_tri(st, p[0], p[2], p[3], n)


static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, n: Vector3) -> void:
	# Godot's front faces are clockwise
	var flip := (b - a).cross(c - a).dot(n) > 0.0
	for p: Vector3 in ([a, c, b] if flip else [a, b, c]):
		st.set_normal(n)
		st.add_vertex(p)
