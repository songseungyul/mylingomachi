"""Offline landmark extraction for the dialogue geometry. No images leave this machine.
Python 3.12, mediapipe 0.10.21, numpy 1.26, opencv, triangle.
"""
from pathlib import Path
import cv2
import numpy as np
import mediapipe as mp
from triangle import triangulate
import json
import sys

folder = Path("public/cast")
# Inner vermilion, ordered from the viewer's left. Split the gum line so
# that the upper jaw stays fixed while the lower one rotates open.
upper = [78,191,80,81,82,13,312,311,310,415,308]
lower = [78,95,88,178,87,14,317,402,318,324,308]
rim = set(upper + lower)

def build(p, w, h):
    eyes = (p[33]+p[263])/2
    span = p[263,0]-p[33,0]
    eye = eyes[1]
    p[:,2] = eyes[2] - p[:,2]
    # Surround the scanned face with a convex scalp, neck and shoulders.
    # Keep the triangles next to the jaw dense so the collar stays still.
    pts = list(p)
    for y in np.linspace(0, h, 33):
        for x in np.linspace(0, w, 25):
            u, v = (x-eyes[0])/span, (y-eye)/span
            if np.min(np.linalg.norm(p[:,:2]-[x,y],axis=1)) < span*.121:
                continue
            skull = np.sqrt(max(0,.86**2-u*u-(v+.12)**2*.54)) - .78
            chest = -.43 - .17*min(u*u,3)
            t = min(1,max(0,(v-.80)*2.6))
            z = (skull*(1-t) + chest*t) * span
            pts.append([x,y,z])
    pts = np.array(pts)
    tri = pts[:,:2].copy()
    # Faces with lips fully closed still require two independent edges.
    for i,j in zip(upper[1:-1],lower[1:-1]):
        mid = (tri[i,1]+tri[j,1])/2
        tri[i,1] = min(mid-span*.009,tri[i,1])
        tri[j,1] = max(mid+span*.009,tri[j,1])
    segments = [(i,j) for ring in [upper,lower] for i,j in zip(ring,ring[1:])]
    mesh=triangulate(dict(vertices=tri,segments=segments,holes=[(tri[13]+tri[14])/2]), 'pcQ')
    assert len(mesh['vertices'])==len(pts)
    triangles=[list(map(int,t)) for t in mesh['triangles'] if not set(t).issubset(rim)]
    edges = {tuple(sorted((a,b))) for t in triangles for a,b in zip(t,t[1:]+t[:1])}
    missing = [i for ring in [upper,lower] for i,j in zip(ring,ring[1:]) if tuple(sorted((i,j))) not in edges]
    if missing: raise ValueError(missing)
    return dict(w=w,h=h,vertices=pts.round(2).flatten().tolist(),indices=sum(triangles,[]))

with mp.solutions.face_mesh.FaceMesh(static_image_mode=True, max_num_faces=1, min_detection_confidence=.35) as detector:
    for f in sorted(folder.glob('*.webp')):
        if len(sys.argv)>1 and not f.stem.startswith(sys.argv[1]): continue
        im=cv2.imread(str(f))
        h,w=im.shape[:2]
        found=None
        for cutoff in [.64,.85,1]:
            result=detector.process(cv2.cvtColor(im[:int(h*cutoff)],cv2.COLOR_BGR2RGB))
            if result.multi_face_landmarks:
                found=result.multi_face_landmarks[0]
                break
        if found is None: raise RuntimeError('No face in '+str(f))
        points=np.array([[v.x*w,v.y*int(h*cutoff),v.z*w] for v in found.landmark])
        print(f.stem,round(points[1,0]),round(points[1,1]),round(points[263,0]-points[33,0]))
        f.with_suffix('.json').write_text(json.dumps(build(points,w,h),separators=(',',':')))
