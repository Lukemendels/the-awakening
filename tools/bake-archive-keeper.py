"""Bake the archive costume photographs onto one stationary mesh (Pillow, NumPy, SciPy)."""
from pathlib import Path
import json

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, map_coordinates

root = Path(__file__).resolve().parents[1] / 'dist'
assets = root / 'assets/generated/season'
# Register the crown, eyes, nose, chin, shoulders, hands and hem across the photographs.
height_marks = [0, .045, .101, .127, .167, .216, .395, .478, .885, .945, 1]
registrations = {
    'archive-keeper': height_marks,
    'keeper-profile': [0, .040, .086, .108, .153, .202, .389, .470, .880, .945, 1],
    'keeper-back': [0, .045, .101, .127, .155, .213, .40, .475, .879, .943, 1],
    'keeper-threequarter': [0,.045,.089,.115,.153,.206,.392,.480,.888,.945,1],
    'keeper-rear-quarter': [0,.045,.101,.127,.155,.209,.398,.475,.882,.945,1],
}


class Photo:
    def __init__(self, name):
        rgba = np.asarray(Image.open(assets / (name + '.webp')).convert('RGBA'))
        self.height, self.width = rgba.shape[:2]
        self.marks = registrations[name]
        mask = rgba[:, :, 3] > 125
        # Extend edge colors a few pixels outside the cutout for filtered UV sampling.
        nearest = distance_transform_edt(~mask, return_distances=False, return_indices=True)
        self.rgb = rgba[nearest[0], nearest[1], :3]
        bounds = []
        for line in mask:
            points = np.flatnonzero(line)
            if name=='archive-keeper' and .139 < len(bounds)/self.height < .166 and len(points):
                # The dangling earrings are separate from the jaw's silhouette.
                runs = np.split(points, np.flatnonzero(np.diff(points)>1)+1)
                points = max(runs,key=len)
            bounds.append([points[0], points[-1]] if len(points) else [np.nan, np.nan])
        bounds = np.asarray(bounds)
        valid = np.isfinite(bounds[:, 0])
        self.edges = [gaussian_filter1d(np.interp(np.arange(self.height),
                      np.flatnonzero(valid), column[valid]), 1.0) for column in bounds.T]

    def scanline(self, y):
        return np.interp(y, height_marks, self.marks) * (self.height - 1)

    def bounds(self, y):
        return [np.interp(self.scanline(y), np.arange(self.height), edge)
                for edge in self.edges]

    def sample(self, x, y):
        coords = np.broadcast_arrays(self.scanline(y), x)
        return np.stack([map_coordinates(self.rgb[:, :, channel], coords,
                         order=1, mode='nearest') for channel in range(3)], axis=-1)


front, side, back, quarter, rear_quarter = [Photo(name) for name in registrations]
angles = 80
atlas_w, atlas_h = 1408, 1408
atlas = np.zeros((atlas_h, atlas_w, 3), dtype=np.uint8)
parts = []


def smooth(low, high, value):
    n = np.clip((value-low)/(high-low), 0, 1)
    return n*n*(3-2*n)


def section(y, angle, boot):
    # X and Z are in units of standing height. Side-photo left is world forward.
    fl, fr = front.bounds(y)
    sl, sr = side.bounds(y)
    bl, br = back.bounds(y)
    rx = np.maximum((fr-fl) / (2*front.height), .001)
    center = (fl+fr)/2
    zfront = (side.width/2 - sl)/side.height
    zback = (side.width/2 - sr)/side.height
    center_z = (zfront+zback)/2
    sin, cos = np.sin(angle), np.cos(angle)
    if boot:
        rx = np.interp(y, [.895, .945, .975, .99, 1], [.032,.037,.042,.038,.009])
        x = boot*.050 + rx*sin
        z = center_z+(zfront-zback)/2*cos
    else:
        x = rx*sin
        # Separate the bridge and tip of the nose from the broader cheek plane.
        nose = np.interp(y,[0,.055,.08,.098,.119,.127,.135,.151,.17,1],
                        [0,0,.001,.008,.014,.020,.006,.003,0,0])
        # The hands meet in front of the belt. The sleeves fall behind them.
        hands = .032*smooth(.36,.412,y)*(1-smooth(.46,.50,y))
        relief = nose*(1-np.exp(-(sin/.24)**2))+hands*(1-np.exp(-(sin/.53)**2))
        z = center_z+((zfront-zback)/2-np.where(cos>0,relief,0))*cos
    # Register the nose ridge as the facial midline in the nearly frontal still.
    face_shift = .009*smooth(.04,.081,y)*(1-smooth(.143,.177,y))
    fx = center + (x+face_shift*np.maximum(cos,0)**2)*front.height
    bx = (bl+br)/2 - x*(br-bl)/(2*np.maximum((fr-fl)/(2*front.height), .001))
    sx = side.width/2-z*side.height
    if boot:
        fx = front.width/2+x*front.height
        bx = back.width/2-x*back.height
    return x, z, fx, sx, bx


def bake_part(ys, boot, top, bottom):
    # Continuous azimuthal UVs with the wrap seam down the back.
    theta = np.linspace(-np.pi, np.pi, angles+1)
    y0, y1 = ys[0], ys[-1]
    rings = []
    for y in ys:
        x,z,*_ = section(y,theta,boot)
        rings.append([round(float(y)*10000), *np.rint(np.stack((x,z),axis=1).ravel()*10000).astype(int).tolist()])
    parts.append(dict(top=top/atlas_h,bottom=bottom/atlas_h,rings=rings))
    theta = (2*(np.arange(atlas_w)+.5)/atlas_w-1)*np.pi
    for row in range(top,bottom):
        y = y0+(y1-y0)*(row+.5-top)/(bottom-top)
        x,z,fx,sx,bx = section(y,theta,boot)
        f,s,b = front.sample(fx,y),side.sample(sx,y),back.sample(bx,y)
        # Transitions lie on the temple and side seams, away from the eyes and mouth.
        bearing = np.abs(np.degrees(theta))
        # Use the side photograph across the cheeks, where the front view
        # includes the silhouette of a hanging earring against the neck.
        head = 1-smooth(.18,.23,y)
        jaw = smooth(.11,.14,y)
        ws = smooth(47-head*(2+23*jaw),65-head*(4+24*jaw),bearing)
        wb = smooth(118,140,bearing)
        color = (1-ws[:,None])*f + ws[:,None]*((1-wb[:,None])*s + wb[:,None]*b)
        # Project the oblique stills onto the shoulders and sleeves in their
        # own coordinates. They carry folds obscured in front and side views.
        if not boot and y > .174:
            for photo, bearing_deg in [(quarter,45),(rear_quarter,135)]:
                a = np.radians(bearing_deg)
                projected = np.abs(x)*np.cos(a)-z*np.sin(a)
                silhouette = x*np.cos(a)-z*np.sin(a)
                left,right = photo.bounds(y)
                u = np.interp(projected,[silhouette.min(),silhouette.max()],[left,right])
                weight = (1-smooth(14,30,np.abs(bearing-bearing_deg)))*smooth(.174,.21,y)
                weight *= 1-smooth(.31,.385,y)*(1-smooth(.49,.57,y))
                rgb = photo.sample(u,y)
                color += weight[:,None]*(rgb-color)
        atlas[row] = np.clip(color,0,255)
    atlas[max(0,top-3):top] = atlas[top]
    atlas[bottom:bottom+3] = atlas[bottom-1]


body = np.r_[np.linspace(.002,.211,64,endpoint=False), np.linspace(.211,.942,81)]
bake_part(body,0,3,1179)
for foot,top,bottom in [(-1,1186,1290),(1,1298,1404)]:
    bake_part(np.linspace(.901,.997,16),foot,top,bottom)
Image.fromarray(atlas).save(assets/'keeper-costume.webp',quality=94,method=6)
path = root/'immersive/season/keeper-shape.mjs'
with path.open('w') as out:
    out.write('// Generated by tools/bake-archive-keeper.py. Coordinates in 1/10000 standing height.\n')
    out.write('export const sections = [\n')
    for part in parts:
        out.write(f"  {{top:{part['top']:.7f},bottom:{part['bottom']:.7f},rings:[\n")
        for ring in part['rings']:
            out.write('    '+json.dumps(ring,separators=(',',':'))+',\n')
        out.write('  ]},\n')
    out.write('];\n')
