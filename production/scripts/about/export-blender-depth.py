"""Export the evaluated, neutral review surface without saving the source .blend."""

import gzip
import struct
import sys
from pathlib import Path

import bpy
import numpy as np


OBJECTS = (
    "Head_Face_Neck", "Ears", "Eye_Left", "Eye_Right",
    "Hair_Cap_Fade", "Hair_Curl_Ribbons", "Torso_Shirt",
)


def export(destination):
    scene = bpy.context.scene
    scene.frame_set(1)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    vertices = []
    indices = []
    offset = 0

    for name in OBJECTS:
        obj = scene.objects[name].evaluated_get(depsgraph)
        mesh = obj.to_mesh()
        try:
            source = np.empty((len(mesh.vertices), 3), np.float32)
            mesh.vertices.foreach_get("co", source.ravel())
            mesh.calc_loop_triangles()
            triangles = np.empty((len(mesh.loop_triangles), 3), np.int32)
            mesh.loop_triangles.foreach_get("vertices", triangles.ravel())
            a, b, c = source[triangles].transpose(1, 0, 2)
            cross = np.cross(b - a, c - a)
            valid = np.einsum("ij,ij->i", cross, cross) > 4e-28
            indices.append((triangles[valid] + offset).astype("<u4"))

            # Same basis as the point export. Quantization step is ten micrometres.
            web = source[:, [0, 2, 1]]
            web[:, 2] *= -1
            quantized = np.rint(web * 100_000)
            if np.max(np.abs(quantized)) > 32767:
                raise ValueError(f"{name} exceeds the surface encoding bounds")
            vertices.append(quantized.astype("<i2"))
            offset += len(web)
        finally:
            obj.to_mesh_clear()

    vertex_data = np.concatenate(vertices).tobytes()
    triangle_indices = np.concatenate(indices)
    with destination.open("wb") as archive:
        with gzip.GzipFile(fileobj=archive, filename="", mode="wb", mtime=0) as output:
            output.write(struct.pack("<4sII", b"ABS1", offset, triangle_indices.size))
            output.write(vertex_data)
            output.write(bytes((-len(vertex_data)) % 4))
            output.write(triangle_indices.tobytes())
    print(f"{offset:,} vertices, {len(triangle_indices):,} triangles, {destination.stat().st_size:,} bytes")


export(Path(sys.argv[sys.argv.index("--") + 1]))
