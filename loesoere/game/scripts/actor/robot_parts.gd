class_name RobotParts
## The mannequin taken apart at the joints: ten meshes that together are him, and the nine that can come off him once more, each in the
## space of its own bone, for it to lie about by itself. Everyone has the same body, so it is done once; who is whole is still the one mesh.

const TRUNK := ""
const OUT := {"LeftUpperArm": "LeftLowerArm", "RightUpperArm": "RightLowerArm", "LeftUpperLeg": "LeftLowerLeg", "RightUpperLeg": "RightLowerLeg"}
static var worn := {}            ## the bone it hangs from ("" the trunk) -> it as a skin on his bones
static var loose := {}           ## and by itself


static func clear() -> void:
	worn.clear()
	loose.clear()


## Which of them a bone is in: a hand goes with the arm under it.
static func of(bone: String) -> String:
	if bone in ["Head", "Jaw", "LeftEye", "RightEye"]:
		return "Head"
	var side := "Left" if bone.begins_with("Left") else "Right" if bone.begins_with("Right") else ""
	if side == "" or bone.ends_with("Shoulder"):
		return TRUNK
	for n: String in ["UpperArm", "UpperLeg", "LowerLeg"]:
		if bone.ends_with(n):
			return side + n
	return side + ("LowerLeg" if bone.ends_with("Foot") or bone.ends_with("Toes") else "LowerArm")


## `bone` and what hangs from it.
static func from(bone: String) -> Array[String]:
	var all: Array[String] = [bone]
	if OUT.has(bone):
		all.append(OUT[bone])
	return all


## Told before the fight, for it takes a moment.
static func ready(o: Opponent) -> void:
	if worn.is_empty():
		_take_apart(_whole(o), o.body.skeleton)


static func _whole(o: Opponent) -> MeshInstance3D:
	for n in o.body.skeleton.get_children():
		if n is MeshInstance3D and not n.has_meta(&"part"):
			return n
	return null


## He is seen without what hangs from the bones in `gone`, and all of him when there are none.
static func shows(o: Opponent, gone: Array) -> void:
	var all := _whole(o)
	var sk := o.body.skeleton
	var parts := sk.get_children().filter(func(n: Node) -> bool: return n.has_meta(&"part"))
	all.visible = gone.is_empty()
	if gone.is_empty():
		for n: Node in parts:
			n.free()
	elif parts.is_empty():
		for bone: String in worn:
			var mi := MeshInstance3D.new()
			mi.mesh = worn[bone]
			mi.skin = all.skin
			mi.set_meta(&"part", bone)
			sk.add_child(mi)
			mi.skeleton = ^".."
			mi.owner = all.owner          # his own body and not something he wears, see ActorBody.tint
			mi.material_overlay = all.material_overlay
			dyed(mi, all)
			parts.append(mi)
	for n: MeshInstance3D in parts if gone else []:
		n.visible = not n.get_meta(&"part") in gone
	for n in sk.get_children():
		if n is BoneAttachment3D:
			(n as BoneAttachment3D).visible = not of((n as BoneAttachment3D).bone_name) in gone


## As he is dyed.
static func dyed(mi: MeshInstance3D, as_him: MeshInstance3D) -> void:
	for i in mi.mesh.get_surface_count():
		mi.set_surface_override_material(i, as_him.get_surface_override_material(i))


static func _take_apart(whole: MeshInstance3D, sk: Skeleton3D) -> void:
	var skin := whole.skin
	var names: Array[String] = []
	var rests: Array[Transform3D] = []            # from the mesh to where each bone has it when he stands as he was made
	for i in skin.get_bind_count():
		var b := skin.get_bind_bone(i) if skin.get_bind_bone(i) >= 0 else sk.find_bone(skin.get_bind_name(i))
		names.append(of(sk.get_bone_name(b)))
		rests.append(sk.get_bone_global_rest(b) * skin.get_bind_pose(i))
	for bone: String in [TRUNK, "Head"] + OUT.keys() + OUT.values():
		worn[bone] = ArrayMesh.new()
		if bone:
			loose[bone] = ArrayMesh.new()
	for s in whole.mesh.get_surface_count():
		var a := whole.mesh.surface_get_arrays(s)
		var at: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV] if a[Mesh.ARRAY_TEX_UV] else PackedVector2Array()
		var bones: PackedInt32Array = a[Mesh.ARRAY_BONES]
		var weights: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
		var index: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var most := PackedInt32Array()            # the bone that has the most of each corner
		for v in at.size():
			var best := v * 4
			for k in range(v * 4 + 1, v * 4 + 4):
				best = k if weights[k] > weights[best] else best
			most.append(bones[best])
		var owns: Array[String] = []              # and so the part of each triangle
		for t in range(0, index.size(), 3):
			var b := names[most[index[t + 1]]]
			owns.append(b if b == names[most[index[t + 2]]] else names[most[index[t]]])
		for p: String in worn:
			var new := {}
			var skinned: Array = []
			skinned.resize(Mesh.ARRAY_MAX)
			var lies := PackedVector3Array()
			var turned := PackedVector3Array()
			var v_at := PackedVector3Array()
			var v_normal := PackedVector3Array()
			var v_uv := PackedVector2Array()
			var v_bones := PackedInt32Array()
			var v_weights := PackedFloat32Array()
			var corners := PackedInt32Array()
			var home := sk.get_bone_global_rest(sk.find_bone(p)).affine_inverse() if p else Transform3D.IDENTITY
			for t in owns.size():
				if owns[t] != p:
					continue
				for c in 3:
					var v := index[t * 3 + c]
					if not new.has(v):
						new[v] = new.size()
						v_at.append(at[v])
						v_normal.append(normals[v])
						if uv:
							v_uv.append(uv[v])
						v_bones.append_array(bones.slice(v * 4, v * 4 + 4))
						v_weights.append_array(weights.slice(v * 4, v * 4 + 4))
						var to := home * rests[most[v]]
						lies.append(to * at[v])
						turned.append((to.basis * normals[v]).normalized())
					corners.append(new[v])
			if corners.is_empty():
				continue
			skinned[Mesh.ARRAY_VERTEX] = v_at
			skinned[Mesh.ARRAY_NORMAL] = v_normal
			skinned[Mesh.ARRAY_TEX_UV] = v_uv if uv else null
			skinned[Mesh.ARRAY_BONES] = v_bones
			skinned[Mesh.ARRAY_WEIGHTS] = v_weights
			skinned[Mesh.ARRAY_INDEX] = corners
			_add(worn[p], skinned, whole.mesh.surface_get_material(s))
			if p:
				skinned[Mesh.ARRAY_VERTEX] = lies
				skinned[Mesh.ARRAY_NORMAL] = turned
				skinned[Mesh.ARRAY_BONES] = null
				skinned[Mesh.ARRAY_WEIGHTS] = null
				_add(loose[p], skinned, whole.mesh.surface_get_material(s))


static func _add(to: ArrayMesh, arrays: Array, m: Material) -> void:
	to.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	to.surface_set_material(to.get_surface_count() - 1, m)
